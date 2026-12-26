<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'

import { t } from '@/i18n'

/**
 * Bewertung mit fünf Sternen in halben Schritten (0,5 bis 5) wie im Backend. Jeder Stern hat zwei
 * Hälften, jede Hälfte ist ein Knopf. Weil ein Tipp sofort speichert, wählen die Pfeiltasten nicht
 * gleich aus wie in einer Radiogruppe: Sie bewegen nur den Fokus und zeigen die Bewertung vorher,
 * erst Enter, Leertaste oder ein Tipp bewerten. Nur ein Knopf ist per Tab-Taste erreichbar.
 */
const props = defineProps<{
  /** Name der Gruppe für Screenreader, z. B. „Parasite bewerten“ */
  label: string
  disabled?: boolean
}>()

const emit = defineEmits<{ rate: [value: number] }>()
const model = defineModel<number | null>({ default: null })

const STARS = [1, 2, 3, 4, 5]
const id = useId()
const preview = ref<number | null>(null)
/** Wert des Knopfs, der per Tab-Taste erreichbar ist */
const focusValue = ref<number>(model.value ?? 3)
const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

const shown = computed(() => preview.value ?? model.value ?? 0)

/** Füllung eines Sterns: ganz, halb oder leer */
function fill(star: number): 'full' | 'half' | 'empty' {
  if (shown.value >= star) {
    return 'full'
  }
  return shown.value >= star - 0.5 ? 'half' : 'empty'
}

function choose(value: number): void {
  model.value = value
  focusValue.value = value
  emit('rate', value)
}

async function moveTo(value: number): Promise<void> {
  const next = Math.min(5, Math.max(0.5, value))
  focusValue.value = next
  preview.value = next
  await nextTick()
  buttons.value?.find((button) => button.dataset.value === String(next))?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  const steps: Record<string, number> = {
    ArrowRight: focusValue.value + 0.5,
    ArrowUp: focusValue.value + 0.5,
    ArrowLeft: focusValue.value - 0.5,
    ArrowDown: focusValue.value - 0.5,
    Home: 0.5,
    End: 5,
  }
  const target = steps[event.key]
  if (target !== undefined) {
    event.preventDefault()
    void moveTo(target)
  }
}
</script>

<template>
  <div
    class="star-rating"
    :class="{ 'star-rating--disabled': props.disabled }"
    role="group"
    :aria-label="props.label"
  >
    <span
      v-for="star in STARS"
      :key="star"
      class="star-rating__star"
      :class="`star-rating__star--${fill(star)}`"
    >
      <svg class="star-rating__shape" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <clipPath :id="`${id}-half-${star}`">
            <rect x="0" y="0" width="12" height="24" />
          </clipPath>
        </defs>
        <path
          class="star-rating__outline"
          d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z"
        />
        <path
          class="star-rating__fill"
          :clip-path="fill(star) === 'half' ? `url(#${id}-half-${star})` : undefined"
          d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z"
        />
      </svg>
      <button
        v-for="value in [star - 0.5, star]"
        :key="value"
        ref="buttons"
        type="button"
        class="star-rating__half"
        :class="value === star ? 'star-rating__half--right' : 'star-rating__half--left'"
        :data-value="value"
        :aria-label="t.tracker.stars(value)"
        :aria-pressed="model === value"
        :tabindex="value === focusValue ? 0 : -1"
        :disabled="props.disabled"
        @click="choose(value)"
        @keydown="onKeydown"
        @mouseenter="preview = value"
        @focus="preview = value"
        @mouseleave="preview = null"
        @blur="preview = null"
      />
    </span>
  </div>
</template>

<style scoped>
.star-rating {
  display: inline-flex;
  gap: 0.125rem;
}

.star-rating__star {
  position: relative;
  display: block;
  inline-size: 2.25rem;
  block-size: 2.75rem;
}

.star-rating__shape {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  pointer-events: none;
  transition: transform 150ms ease;
}

.star-rating__outline {
  fill: none;
  stroke: var(--color-border-field);
  stroke-width: 1.5;
  stroke-linejoin: round;
}

.star-rating__fill {
  opacity: 0%;
  fill: var(--color-accent);
  stroke: var(--color-accent-700);
  stroke-width: 1.5;
  stroke-linejoin: round;
}

.star-rating__star--full .star-rating__fill,
.star-rating__star--half .star-rating__fill {
  opacity: 100%;
}

.star-rating__star:hover .star-rating__shape {
  transform: scale(1.12);
}

.star-rating__half {
  position: absolute;
  inset-block: 0;
  inline-size: 50%;
  padding: 0;
  cursor: pointer;
  background: none;
  border: 0;
}

.star-rating__half--left {
  inset-inline-start: 0;
}

.star-rating__half--right {
  inset-inline-end: 0;
}

/* Fokus per Tastatur: der ganze Stern bekommt den Ring, nicht nur die Hälfte */
.star-rating__half:focus-visible {
  outline: none;
}

.star-rating__star:has(:focus-visible) {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 1px;
  border-radius: var(--radius-field);
}

.star-rating--disabled .star-rating__half {
  cursor: progress;
}
</style>
