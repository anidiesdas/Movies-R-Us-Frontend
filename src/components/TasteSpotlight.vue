<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'

import type { TasteItem } from '@/api/types'
import { polar, tierOf } from '@/composables/useTaste'
import { t } from '@/i18n'

/**
 * Genre-Scheinwerfer: ein Strahl je Genre, rund um eine Lampe. Je länger der Strahl, desto mehr
 * mag man das Genre; gestrichelte Strahlen mag man eher nicht. Die Liste daneben wählt ein Genre
 * aus, die Lampe nennt es dann.
 */
const props = defineProps<{
  genres: readonly TasteItem[]
  selected: string | null
}>()

const emit = defineEmits<{ select: [key: string] }>()

/** Innerer Radius (Lampe) und größte Länge eines Strahls in Einheiten der Zeichenfläche */
const LAMP = 46
const BEAM = 104
const MIN_BEAM = 10

/** So viele Zeichen passen in einer Zeile in die Lampe; längere Namen brechen um */
const LAMP_LINE = 11
/** Breite der Lampenschrift in Einheiten; eine Zeile wird höchstens so breit */
const LAMP_TEXT_WIDTH = 72

const glowId = `${useId()}-glow`
const hovered = ref<string | null>(null)
const lit = ref(false)

onMounted(() => {
  // Erst nach dem ersten Zeichnen anschalten, damit die Strahlen aus der Lampe wachsen
  requestAnimationFrame(() => {
    lit.value = true
  })
})

const beams = computed(() =>
  props.genres.map((genre, index) => {
    const length = MIN_BEAM + Math.abs(genre.affinity) * BEAM
    return {
      genre,
      index,
      from: polar(index, props.genres.length, LAMP),
      to: polar(index, props.genres.length, LAMP + length),
      liked: genre.affinity >= 0,
    }
  }),
)

const focusKey = computed(() => hovered.value ?? props.selected)
const focused = computed(() => props.genres.find((genre) => genre.key === focusKey.value) ?? null)

/**
 * Teilt lange Genre-Namen wie „Science-Fiction“ oder „Dokumentarfilm“ auf zwei Zeilen: am
 * Bindestrich, sonst am Leerzeichen nahe der Mitte. Was dann noch zu lang ist, staucht `textLength`.
 */
function lampLines(name: string): string[] {
  if (name.length <= LAMP_LINE) {
    return [name]
  }
  const hyphen = name.indexOf('-')
  if (hyphen > 0) {
    return [name.slice(0, hyphen + 1), name.slice(hyphen + 1)]
  }
  const spaces = [...name.matchAll(/ /g)].map((match) => match.index)
  if (spaces.length > 0) {
    const middle = name.length / 2
    const split = spaces.reduce((best, index) =>
      Math.abs(index - middle) < Math.abs(best - middle) ? index : best,
    )
    return [name.slice(0, split), name.slice(split + 1)]
  }
  return [name]
}

const lampText = computed(() =>
  focused.value ? lampLines(focused.value.name) : [t.taste.spotlight.center(props.genres.length)],
)

/** Die erste Zeile rückt so weit nach oben, dass Name und Stufe zusammen mittig stehen */
const lampOffset = computed(() => {
  const lines = lampText.value.length + (focused.value ? 1 : 0)
  return `${String(-0.6 * (lines - 1))}em`
})

const label = computed(() =>
  t.taste.spotlight.label(
    props.genres
      .map((genre) => `${genre.name} (${t.taste.tiers[tierOf(genre.affinity)]})`)
      .join(', '),
  ),
)
</script>

<template>
  <div class="taste-spotlight" :class="{ 'taste-spotlight--lit': lit }">
    <svg class="taste-spotlight__stage" viewBox="-170 -170 340 340" role="img" :aria-label="label">
      <defs>
        <radialGradient :id="glowId">
          <stop offset="0%" class="taste-spotlight__glow-core" />
          <stop offset="100%" class="taste-spotlight__glow-edge" />
        </radialGradient>
      </defs>
      <circle class="taste-spotlight__halo" r="168" :fill="`url(#${glowId})`" />
      <circle class="taste-spotlight__ring" :r="LAMP + BEAM / 2" />
      <circle class="taste-spotlight__ring" :r="LAMP + BEAM + MIN_BEAM" />
      <line
        v-for="beam in beams"
        :key="beam.genre.key"
        class="taste-spotlight__beam"
        :class="{
          'taste-spotlight__beam--disliked': !beam.liked,
          'taste-spotlight__beam--focused': beam.genre.key === focusKey,
        }"
        :style="{ '--index': beam.index }"
        :x1="beam.from.x"
        :y1="beam.from.y"
        :x2="beam.to.x"
        :y2="beam.to.y"
      />
      <circle class="taste-spotlight__lamp" :r="LAMP - 6" />
      <text class="taste-spotlight__lamp-text" text-anchor="middle" dominant-baseline="middle">
        <tspan
          v-for="(line, index) in lampText"
          :key="index"
          x="0"
          :dy="index === 0 ? lampOffset : '1.15em'"
          :textLength="line.length > LAMP_LINE ? LAMP_TEXT_WIDTH : undefined"
          :lengthAdjust="line.length > LAMP_LINE ? 'spacingAndGlyphs' : undefined"
        >
          {{ line }}
        </tspan>
        <tspan v-if="focused" x="0" dy="1.4em" class="taste-spotlight__lamp-tier">
          {{ t.taste.tiers[tierOf(focused.affinity)] }}
        </tspan>
      </text>
    </svg>

    <ul class="taste-spotlight__legend">
      <li v-for="beam in beams" :key="beam.genre.key">
        <button
          type="button"
          class="taste-spotlight__genre"
          :class="{ 'taste-spotlight__genre--disliked': !beam.liked }"
          :aria-pressed="beam.genre.key === props.selected"
          @click="emit('select', beam.genre.key)"
          @mouseenter="hovered = beam.genre.key"
          @mouseleave="hovered = null"
          @focus="hovered = beam.genre.key"
          @blur="hovered = null"
        >
          <span class="taste-spotlight__swatch" aria-hidden="true" />
          {{ beam.genre.name }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.taste-spotlight {
  display: grid;
  gap: 1.25rem;
  align-items: center;
}

@media (width >= 48rem) {
  .taste-spotlight {
    grid-template-columns: minmax(16rem, 22rem) 1fr;
  }
}

.taste-spotlight__stage {
  inline-size: 100%;
  max-inline-size: 22rem;
  margin-inline: auto;
  overflow: visible;
}

.taste-spotlight__glow-core {
  stop-color: var(--color-accent);
  stop-opacity: 28%;
}

.taste-spotlight__glow-edge {
  stop-color: var(--color-accent);
  stop-opacity: 0%;
}

.taste-spotlight__halo {
  opacity: 0%;
  transition: opacity var(--duration-slow) var(--ease-out);
}

.taste-spotlight--lit .taste-spotlight__halo {
  opacity: 100%;
}

.taste-spotlight__ring {
  fill: none;
  stroke: var(--color-border);
  stroke-width: 1.5;
  stroke-dasharray: 2 6;
}

/* Jeder Strahl wächst aus der Lampe, einer nach dem anderen */
.taste-spotlight__beam {
  stroke: var(--color-primary);
  stroke-width: 13;
  stroke-linecap: round;
  transform: scale(0.35);
  transform-origin: 0 0;
  transform-box: view-box;
  transition:
    transform var(--duration-slow) var(--ease-out) calc(var(--index) * var(--duration-stagger)),
    stroke var(--duration-fast) ease;
}

.taste-spotlight--lit .taste-spotlight__beam {
  transform: scale(1);
}

.taste-spotlight__beam--disliked {
  stroke: var(--color-neutral);
  stroke-width: 7;
  stroke-dasharray: 2 9;
}

.taste-spotlight__beam--focused {
  stroke: var(--color-accent);
  stroke-width: 17;
}

.taste-spotlight__beam--disliked.taste-spotlight__beam--focused {
  stroke: var(--color-accent-700);
  stroke-width: 9;
}

.taste-spotlight__lamp {
  fill: var(--color-stage);
  stroke: var(--color-accent);
  stroke-width: 3;
}

.taste-spotlight__lamp-text {
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 700;
  fill: var(--color-on-stage);
}

.taste-spotlight__lamp-tier {
  font-size: 9px;
  font-weight: 500;
  fill: var(--color-accent);
}

.taste-spotlight__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}

.taste-spotlight__genre {
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  min-block-size: 2.75rem;
  padding: 0.375rem 0.875rem;
  font: inherit;
  font-weight: 600;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface-raised);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
  transition:
    border-color var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-out);
}

.taste-spotlight__genre:hover {
  border-color: var(--color-primary);
  transform: translateY(-1px);
}

.taste-spotlight__genre:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.taste-spotlight__genre[aria-pressed='true'] {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-color: var(--color-accent);
}

.taste-spotlight__swatch {
  inline-size: 0.75rem;
  block-size: 0.75rem;
  background-color: var(--color-primary);
  border-radius: 50%;
}

.taste-spotlight__genre--disliked .taste-spotlight__swatch {
  background-color: transparent;
  border: 2px dashed var(--color-neutral);
}

/* Weniger Bewegung: Strahlen und Schein stehen sofort, ohne zu wachsen */
@media (prefers-reduced-motion: reduce) {
  .taste-spotlight__halo,
  .taste-spotlight__beam,
  .taste-spotlight__genre {
    transition: none;
  }

  .taste-spotlight__beam {
    transform: scale(1);
  }

  .taste-spotlight__halo {
    opacity: 100%;
  }

  .taste-spotlight__genre:hover {
    transform: none;
  }
}
</style>
