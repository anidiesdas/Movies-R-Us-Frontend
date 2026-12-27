<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'

import type { TasteItem } from '@/api/types'
import { polar, radarScale, strongest, tierOf } from '@/composables/useTaste'
import { t } from '@/i18n'

/**
 * Genres als Waage (rechts mag ich, links mag ich nicht) oder als Netz. Ein Genre lässt sich
 * antippen; darunter stehen dann Einschätzung und Gewicht.
 */
const props = defineProps<{
  genres: readonly TasteItem[]
  selected: string | null
}>()

const emit = defineEmits<{ select: [key: string] }>()

type View = 'bars' | 'radar'
const VIEWS: View[] = ['bars', 'radar']
/** Im Netz bleiben es höchstens acht Achsen, sonst wird es unleserlich */
const RADAR_AXES = 8
const RADAR_RADIUS = 112
const LABEL_RADIUS = 136

const id = useId()
const view = ref<View>('bars')
const ready = ref(false)

onMounted(() => {
  requestAnimationFrame(() => {
    ready.value = true
  })
})

const focused = computed(() => props.genres.find((genre) => genre.key === props.selected) ?? null)

const axes = computed(() => {
  const items = strongest(props.genres, RADAR_AXES)
  return items.map((genre, index) => ({
    genre,
    end: polar(index, items.length, RADAR_RADIUS),
    point: polar(index, items.length, RADAR_RADIUS * radarScale(genre.affinity)),
    label: polar(index, items.length, LABEL_RADIUS),
  }))
})

const polygon = computed(() =>
  axes.value.map((axis) => `${String(axis.point.x)},${String(axis.point.y)}`).join(' '),
)

const radarLabel = computed(() =>
  t.taste.genres.radarLabel(
    axes.value
      .map((axis) => `${axis.genre.name} (${t.taste.tiers[tierOf(axis.genre.affinity)]})`)
      .join(', '),
  ),
)

function anchor(x: number): 'start' | 'middle' | 'end' {
  if (Math.abs(x) < 1) {
    return 'middle'
  }
  return x > 0 ? 'start' : 'end'
}
</script>

<template>
  <div class="taste-balance" :class="{ 'taste-balance--ready': ready }">
    <fieldset class="taste-balance__views">
      <legend class="visually-hidden">{{ t.taste.genres.viewLabel }}</legend>
      <label
        v-for="option in VIEWS"
        :key="option"
        class="taste-balance__view"
        :class="{ 'taste-balance__view--active': view === option }"
        :for="`${id}-${option}`"
      >
        <input
          :id="`${id}-${option}`"
          v-model="view"
          class="visually-hidden"
          type="radio"
          :name="`${id}-view`"
          :value="option"
        />
        {{ t.taste.genres.views[option] }}
      </label>
    </fieldset>

    <Transition name="taste-balance-swap" mode="out-in">
      <div v-if="view === 'bars'" key="bars" class="taste-balance__scale">
        <div class="taste-balance__poles" aria-hidden="true">
          <span>{{ t.taste.genres.dislikes }}</span>
          <span>{{ t.taste.genres.likes }}</span>
        </div>
        <ul class="taste-balance__rows">
          <li v-for="(genre, index) in props.genres" :key="genre.key">
            <button
              type="button"
              class="taste-balance__row"
              :aria-pressed="genre.key === props.selected"
              @click="emit('select', genre.key)"
            >
              <span class="taste-balance__name">{{ genre.name }}</span>
              <span class="taste-balance__track" aria-hidden="true">
                <span
                  class="taste-balance__fill"
                  :class="
                    genre.affinity >= 0
                      ? 'taste-balance__fill--liked'
                      : 'taste-balance__fill--disliked'
                  "
                  :style="{ '--amount': Math.abs(genre.affinity), '--index': index }"
                />
              </span>
              <span class="visually-hidden">{{ t.taste.tiers[tierOf(genre.affinity)] }}</span>
            </button>
          </li>
        </ul>
      </div>

      <div v-else key="radar" class="taste-balance__radar">
        <svg
          class="taste-balance__web"
          viewBox="-200 -170 400 340"
          role="img"
          :aria-label="radarLabel"
        >
          <circle class="taste-balance__ring" :r="RADAR_RADIUS" />
          <circle class="taste-balance__ring taste-balance__ring--neutral" :r="RADAR_RADIUS / 2" />
          <line
            v-for="axis in axes"
            :key="`axis-${axis.genre.key}`"
            class="taste-balance__axis"
            :class="{ 'taste-balance__axis--focused': axis.genre.key === props.selected }"
            x1="0"
            y1="0"
            :x2="axis.end.x"
            :y2="axis.end.y"
          />
          <polygon class="taste-balance__area" :points="polygon" />
          <circle
            v-for="axis in axes"
            :key="`point-${axis.genre.key}`"
            class="taste-balance__point"
            :class="{ 'taste-balance__point--focused': axis.genre.key === props.selected }"
            :cx="axis.point.x"
            :cy="axis.point.y"
            r="5"
          />
          <text
            v-for="axis in axes"
            :key="`label-${axis.genre.key}`"
            class="taste-balance__axis-label"
            :x="axis.label.x"
            :y="axis.label.y"
            :text-anchor="anchor(axis.label.x)"
            dominant-baseline="middle"
          >
            {{ axis.genre.name }}
          </text>
          <text class="taste-balance__neutral" x="4" :y="-RADAR_RADIUS / 2 - 6">
            {{ t.taste.genres.neutral }}
          </text>
        </svg>
        <ul class="taste-balance__chips">
          <li v-for="axis in axes" :key="axis.genre.key">
            <button
              type="button"
              class="taste-balance__chip"
              :aria-pressed="axis.genre.key === props.selected"
              @click="emit('select', axis.genre.key)"
            >
              {{ axis.genre.name }}
            </button>
          </li>
        </ul>
      </div>
    </Transition>

    <!-- Dauerhafte Live-Region: nur ihr Inhalt wechselt, damit Screenreader die Auswahl ansagen -->
    <div aria-live="polite">
      <p v-if="focused" class="taste-balance__detail">
        <strong>{{ focused.name }}</strong>
        <span
          class="taste-balance__tier"
          :class="`taste-balance__tier--${tierOf(focused.affinity)}`"
        >
          {{ t.taste.tiers[tierOf(focused.affinity)] }}
        </span>
        <span class="taste-balance__weight">{{ t.taste.weight(focused.weight) }}</span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.taste-balance {
  display: grid;
  gap: 1rem;
}

.taste-balance__views {
  display: inline-flex;
  gap: 0.25rem;
  justify-self: start;
  padding: 0.25rem;
  margin: 0;
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-button);
}

.taste-balance__view {
  position: relative;
  min-block-size: 2.5rem;
  padding: 0.5rem 1rem;
  font-weight: 700;
  cursor: pointer;
  border-radius: var(--radius-button);
  transition: background-color var(--duration-fast) ease;
}

.taste-balance__view:focus-within {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.taste-balance__view--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
}

.taste-balance__poles {
  display: flex;
  justify-content: space-between;
  padding-inline: calc(8rem + 0.75rem) 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.taste-balance__rows {
  display: grid;
  gap: 0.25rem;
  padding: 0;
  list-style: none;
}

.taste-balance__row {
  position: relative;
  display: grid;
  grid-template-columns: 8rem 1fr;
  gap: 0.75rem;
  align-items: center;
  inline-size: 100%;
  min-block-size: 2.75rem;
  padding: 0.25rem 0.5rem;
  font: inherit;
  color: var(--color-text);
  text-align: start;
  cursor: pointer;
  background: none;
  border: 2px solid transparent;
  border-radius: var(--radius-field);
  transition: background-color var(--duration-fast) ease;
}

.taste-balance__row:hover {
  background-color: var(--color-surface-muted);
}

.taste-balance__row:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 1px;
}

.taste-balance__row[aria-pressed='true'] {
  border-color: var(--color-accent);
}

@media (width < 36rem) {
  .taste-balance__row {
    grid-template-columns: 6rem 1fr;
  }

  .taste-balance__poles {
    padding-inline-start: calc(6rem + 0.75rem);
  }
}

.taste-balance__name {
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
  white-space: nowrap;
}

/* Die Mitte der Spur ist neutral; rechts wachsen Balken für „mag ich“, links für „mag ich nicht“ */
.taste-balance__track {
  position: relative;
  block-size: 0.875rem;
  background:
    linear-gradient(var(--color-border-field), var(--color-border-field)) center / 2px 100%
      no-repeat,
    var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.taste-balance__fill {
  position: absolute;
  inset-block: 0;
  inline-size: calc(var(--amount) * 50%);
  border-radius: var(--radius-button);
  transform: scaleX(0);
  transition: transform var(--duration-slow) var(--ease-out)
    calc(var(--index) * var(--duration-stagger));
}

/* Die Balken wachsen per `transform` aus der neutralen Mitte, die Breite steht von Anfang an fest */
.taste-balance--ready .taste-balance__fill {
  transform: scaleX(1);
}

.taste-balance__fill--liked {
  inset-inline-start: 50%;
  background-color: var(--color-primary);
  transform-origin: left center;
}

.taste-balance__fill--disliked {
  inset-inline-end: 50%;
  background: repeating-linear-gradient(
    -45deg,
    var(--color-neutral) 0 4px,
    var(--color-neutral-300) 4px 8px
  );
  transform-origin: right center;
}

.taste-balance__radar {
  display: grid;
  gap: 0.75rem;
}

.taste-balance__web {
  inline-size: 100%;
  max-inline-size: 30rem;
  margin-inline: auto;
  overflow: visible;
}

.taste-balance__ring {
  fill: var(--color-surface-muted);
  stroke: var(--color-border);
  stroke-width: 1.5;
}

.taste-balance__ring--neutral {
  fill: none;
  stroke: var(--color-neutral);
  stroke-dasharray: 4 5;
}

.taste-balance__axis {
  stroke: var(--color-border);
  stroke-width: 1.5;
}

.taste-balance__axis--focused {
  stroke: var(--color-accent-700);
  stroke-width: 3;
}

.taste-balance__area {
  fill: color-mix(in sRGB, var(--color-primary) 30%, transparent);
  stroke: var(--color-primary);
  stroke-width: 3;
  stroke-linejoin: round;
  transform-origin: 0 0;
  transform-box: view-box;
  animation: taste-balance-grow var(--duration-slow) var(--ease-out);
}

.taste-balance__point {
  fill: var(--color-primary);
  stroke: var(--color-surface-raised);
  stroke-width: 2;
  transform-origin: center;
  transform-box: fill-box;
  transition: transform var(--duration-fast) ease;
}

.taste-balance__point--focused {
  fill: var(--color-accent);
  stroke: var(--color-accent-700);
  transform: scale(1.6);
}

.taste-balance__axis-label {
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 600;
  fill: var(--color-text);
}

.taste-balance__neutral {
  font-family: var(--font-sans);
  font-size: 10px;
  fill: var(--color-text-muted);
}

.taste-balance__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  justify-content: center;
  padding: 0;
  list-style: none;
}

.taste-balance__chip {
  min-block-size: 2.75rem;
  padding: 0.375rem 0.875rem;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface-raised);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
}

.taste-balance__chip:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.taste-balance__chip[aria-pressed='true'] {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-color: var(--color-accent);
}

.taste-balance__detail {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  align-items: baseline;
  padding: 0.75rem 1rem;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-field);
}

.taste-balance__tier {
  font-weight: 700;
  color: var(--color-link);
}

.taste-balance__tier--neutral,
.taste-balance__tier--dislike,
.taste-balance__tier--hate {
  color: var(--color-text-muted);
}

.taste-balance__weight {
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-muted);
}

.taste-balance-swap-enter-active,
.taste-balance-swap-leave-active {
  transition:
    opacity var(--duration-base) var(--ease-out),
    transform var(--duration-base) var(--ease-out);
}

.taste-balance-swap-enter-from,
.taste-balance-swap-leave-to {
  opacity: 0%;
  transform: scale(0.97);
}

/* Weniger Bewegung: Balken und Netz stehen sofort in voller Größe, Wechsel ohne Übergang */
@media (prefers-reduced-motion: reduce) {
  .taste-balance__fill,
  .taste-balance__point,
  .taste-balance-swap-enter-active,
  .taste-balance-swap-leave-active {
    transition: none;
  }

  .taste-balance__fill {
    transform: scaleX(1);
  }

  .taste-balance__area {
    animation: none;
  }
}

@keyframes taste-balance-grow {
  from {
    transform: scale(0);
  }

  to {
    transform: scale(1);
  }
}
</style>
