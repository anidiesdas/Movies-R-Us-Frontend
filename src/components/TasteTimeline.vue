<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'

import type { TasteItem } from '@/api/types'
import { decadeFrames, tierOf } from '@/composables/useTaste'
import { t } from '@/i18n'

/**
 * Zeitreise als Filmstreifen: ein Bild je Jahrzehnt vom ältesten bis zum jüngsten, hell, wenn man
 * es mag. Ein Regler darunter reist durch die Jahrzehnte; Pfeiltasten gehen auch.
 */
const props = defineProps<{ decades: readonly TasteItem[] }>()

const id = useId()
const frames = computed(() => decadeFrames(props.decades))

/** Lieblingsjahrzehnt zuerst; das Backend sortiert von „mag“ bis „mag nicht“ */
const favouriteIndex = computed(() => {
  const best = props.decades[0]
  const index = frames.value.findIndex((frame) => frame.item?.key === best?.key)
  return Math.max(0, index)
})

const position = ref(favouriteIndex.value)
watch(favouriteIndex, (index) => {
  position.value = index
})

const current = computed(() => frames.value[position.value] ?? null)

function brightness(affinity: number): number {
  // 0 = ganz dunkel (mag ich nicht), 1 = ganz hell (liebst du)
  return (Math.max(-1, Math.min(1, affinity)) + 1) / 2
}
</script>

<template>
  <div v-if="frames.length > 0" class="taste-timeline">
    <div class="taste-timeline__strip">
      <ol class="taste-timeline__frames" :style="{ '--count': frames.length }">
        <li v-for="(frame, index) in frames" :key="frame.decade">
          <button
            type="button"
            class="taste-timeline__frame"
            :class="{
              'taste-timeline__frame--current': index === position,
              'taste-timeline__frame--empty': !frame.item,
            }"
            :style="{ '--light': brightness(frame.affinity) }"
            :aria-pressed="index === position"
            @click="position = index"
          >
            <span class="taste-timeline__decade">{{ t.taste.decade(frame.decade) }}</span>
            <span class="visually-hidden">
              {{ frame.item ? t.taste.tiers[tierOf(frame.affinity)] : t.taste.decades.none }}
            </span>
          </button>
        </li>
      </ol>
    </div>

    <label class="taste-timeline__travel" :for="`${id}-travel`">
      <span class="visually-hidden">{{ t.taste.decades.travel }}</span>
      <input
        :id="`${id}-travel`"
        v-model.number="position"
        class="taste-timeline__slider"
        type="range"
        min="0"
        :max="frames.length - 1"
        step="1"
        :aria-valuetext="current ? t.taste.decade(current.decade) : ''"
      />
    </label>

    <!-- Die Live-Region bleibt stehen, nur ihr Inhalt wechselt; sonst sagen Screenreader nichts an -->
    <div aria-live="polite">
      <Transition name="taste-timeline-flip" mode="out-in">
        <div v-if="current" :key="current.decade" class="taste-timeline__detail">
          <p class="taste-timeline__year">{{ t.taste.decade(current.decade) }}</p>
          <p v-if="current.item" class="taste-timeline__verdict">
            <span
              v-if="position === favouriteIndex && current.affinity > 0"
              class="chip chip--accent"
            >
              {{ t.taste.decades.yours }}
            </span>
            <strong>{{ t.taste.tiers[tierOf(current.affinity)] }}</strong>
            <span class="taste-timeline__weight">{{ t.taste.weight(current.item.weight) }}</span>
          </p>
          <p v-else class="taste-timeline__none">{{ t.taste.decades.none }}</p>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.taste-timeline {
  display: grid;
  gap: 1rem;
}

/* Filmstreifen mit Perforation oben und unten */
.taste-timeline__strip {
  padding-block: 1.125rem;
  overflow-x: auto;
  background:
    radial-gradient(circle, var(--color-surface) 0.2rem, transparent 0.25rem) 0 0.3rem / 1.25rem
      0.75rem repeat-x,
    radial-gradient(circle, var(--color-surface) 0.2rem, transparent 0.25rem) 0
      calc(100% - 0.3rem) / 1.25rem 0.75rem repeat-x,
    var(--color-stage);
  border-radius: var(--radius-field);
}

.taste-timeline__frames {
  display: grid;
  grid-template-columns: repeat(var(--count), minmax(4.5rem, 9rem));
  gap: 0.5rem;
  justify-content: center;
  min-inline-size: max-content;
  padding-inline: 0.75rem;
  list-style: none;
}

/* Positioniert, damit die versteckten Texte im Bild bleiben und die Seite nicht verbreitern */
.taste-timeline__frame {
  position: relative;
  display: grid;
  place-items: end start;
  inline-size: 100%;
  min-block-size: 5.5rem;
  padding: 0.5rem;
  font: inherit;
  color: var(--color-on-stage);
  cursor: pointer;

  /* Je mehr man das Jahrzehnt mag, desto heller leuchtet das Bild */
  background-color: color-mix(
    in sRGB,
    var(--color-accent) calc(var(--light) * 100%),
    var(--color-neutral-900)
  );
  border: 3px solid transparent;
  border-radius: 0.375rem;
  transition:
    transform var(--duration-base) var(--ease-out),
    border-color var(--duration-fast) ease;
}

.taste-timeline__frame:hover {
  transform: translateY(-2px);
}

.taste-timeline__frame:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.taste-timeline__frame--current {
  border-color: var(--color-on-stage);
  transform: scale(1.06);
}

.taste-timeline__frame--empty {
  background-color: var(--color-neutral-900);
  background-image: repeating-linear-gradient(45deg, transparent 0 6px, var(--color-glass) 6px 8px);
}

.taste-timeline__decade {
  padding: 0.125rem 0.375rem;
  font-size: 0.8125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  background-color: var(--color-scrim);
  border-radius: 0.25rem;
}

.taste-timeline__travel {
  position: relative;
  display: block;
}

.taste-timeline__slider {
  inline-size: 100%;
  min-block-size: 2.75rem;
  accent-color: var(--color-primary);
  cursor: pointer;
}

.taste-timeline__detail {
  display: grid;
  gap: 0.25rem;
  justify-items: start;
}

.taste-timeline__year {
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 8vw, 3.5rem);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.taste-timeline__verdict {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  align-items: center;
}

.taste-timeline__weight,
.taste-timeline__none {
  font-variant-numeric: tabular-nums;
  color: var(--color-text-muted);
}

.taste-timeline-flip-enter-active,
.taste-timeline-flip-leave-active {
  transition:
    opacity var(--duration-base) var(--ease-out),
    transform var(--duration-base) var(--ease-out);
}

.taste-timeline-flip-enter-from {
  opacity: 0%;
  transform: translateY(0.5rem);
}

.taste-timeline-flip-leave-to {
  opacity: 0%;
  transform: translateY(-0.5rem);
}

/* Weniger Bewegung: Jahrzehnte wechseln ohne Gleiten, Bilder heben sich nicht */
@media (prefers-reduced-motion: reduce) {
  .taste-timeline__frame,
  .taste-timeline-flip-enter-active,
  .taste-timeline-flip-leave-active {
    transition: none;
  }

  .taste-timeline__frame:hover {
    transform: none;
  }
}
</style>
