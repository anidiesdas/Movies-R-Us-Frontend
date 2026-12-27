<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'

import { t } from '@/i18n'

/**
 * Punkteleiste zum schnellen Bewerten: elf Knöpfe von 0 bis 10 Punkten. Weil ein Tipp sofort
 * speichert, wählen die Pfeiltasten nicht gleich aus wie in einer Radiogruppe: Sie bewegen nur den
 * Fokus und zeigen die Bewertung vorher, erst Enter, Leertaste oder ein Tipp bewerten. Nur ein Knopf
 * ist per Tab-Taste erreichbar. Halbe Punkte gibt es weiter über „Bearbeiten“ in den Filmdetails.
 */
const props = defineProps<{
  /** Name der Gruppe für Screenreader, z. B. „Parasite bewerten“ */
  label: string
  /** XP, die die Bewertung laut Regel bringt; erscheinen nach dem Tipp kurz über der Leiste */
  xp?: number
  disabled?: boolean
}>()

const emit = defineEmits<{ rate: [value: number] }>()

const VALUES = Array.from({ length: 11 }, (_, index) => index)
const MAX = 10
/** Startpunkt für die Tastatur: die Mitte der Leiste */
const START = 5

const id = useId()
const chosen = ref<number | null>(null)
const preview = ref<number | null>(null)
const focusValue = ref(START)
const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

const shown = computed(() => preview.value ?? chosen.value)

/** Gefüllt sind alle Stufen bis zum gezeigten Wert; 0 Punkte füllt nur die erste Stufe */
function isFilled(value: number): boolean {
  return shown.value !== null && value <= shown.value
}

function choose(value: number): void {
  if (props.disabled) {
    return
  }
  chosen.value = value
  focusValue.value = value
  emit('rate', value)
}

async function moveTo(value: number): Promise<void> {
  const next = Math.min(MAX, Math.max(0, value))
  focusValue.value = next
  preview.value = next
  await nextTick()
  buttons.value?.find((button) => button.dataset.value === String(next))?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  const steps: Record<string, number> = {
    ArrowRight: focusValue.value + 1,
    ArrowUp: focusValue.value + 1,
    ArrowLeft: focusValue.value - 1,
    ArrowDown: focusValue.value - 1,
    Home: 0,
    End: MAX,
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
    class="points-rating"
    :class="{ 'points-rating--disabled': props.disabled }"
    role="group"
    :aria-label="props.label"
    :aria-describedby="`${id}-value`"
  >
    <div class="points-rating__bar" @pointerleave="preview = null">
      <button
        v-for="value in VALUES"
        :key="value"
        ref="buttons"
        type="button"
        class="points-rating__step"
        :class="{
          'points-rating__step--filled': isFilled(value),
          'points-rating__step--current': value === shown,
          'points-rating__step--chosen': value === chosen,
        }"
        :data-value="value"
        :aria-label="t.tracker.points(value)"
        :tabindex="value === focusValue ? 0 : -1"
        :disabled="props.disabled"
        @click="choose(value)"
        @keydown="onKeydown"
        @pointerenter="preview = value"
        @focus="preview = value"
        @blur="preview = null"
      >
        {{ value }}
      </button>
    </div>
    <p :id="`${id}-value`" class="points-rating__value" aria-hidden="true">
      {{ shown === null ? t.tracker.pointsHint : t.tracker.points(shown) }}
    </p>
    <span
      v-if="chosen !== null && props.xp"
      :key="chosen"
      class="points-rating__burst"
      aria-hidden="true"
    >
      {{ t.xp.gained(props.xp) }}
    </span>
  </div>
</template>

<style scoped>
.points-rating {
  position: relative;
  display: grid;
  gap: 0.375rem;
}

/* Elf gleich breite Stufen; am Handy mindestens 1,5rem breit, damit jeder Tipp trifft */
.points-rating__bar {
  display: grid;
  grid-template-columns: repeat(11, minmax(1.5rem, 1fr));
  gap: 0.1875rem;
}

.points-rating__step {
  min-block-size: 2.75rem;
  padding: 0;
  font-size: 0.875rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-muted);
  cursor: pointer;
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-border-field);
  border-radius: 0.375rem;
  transition:
    transform var(--duration-fast, 150ms) var(--ease-out, ease),
    background-color var(--duration-fast, 150ms) ease,
    color var(--duration-fast, 150ms) ease;
}

.points-rating__step:first-child {
  border-start-start-radius: var(--radius-button);
  border-end-start-radius: var(--radius-button);
}

.points-rating__step:last-child {
  border-start-end-radius: var(--radius-button);
  border-end-end-radius: var(--radius-button);
}

.points-rating__step--filled {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

/* Die Stufe unter Finger oder Fokus hebt sich und leuchtet in der Akzentfarbe */
.points-rating__step--current {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-color: var(--color-accent-700);
  transform: translateY(-0.125rem) scale(1.08);
}

.points-rating__step:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.points-rating__step:disabled {
  cursor: default;
}

.points-rating--disabled .points-rating__step:not(.points-rating__step--chosen) {
  opacity: 60%;
}

.points-rating__step--chosen {
  animation: points-rating-pop var(--duration-base, 280ms) var(--ease-out, ease);
}

.points-rating__value {
  min-block-size: 1.25rem;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

/* „+4 XP“ steigt aus der Leiste auf und verblasst */
.points-rating__burst {
  position: absolute;
  inset-block-start: -0.5rem;
  inset-inline-end: 0;
  padding: 0.125rem 0.625rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-on-accent);
  pointer-events: none;
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
  animation: points-rating-burst var(--duration-slow, 700ms) var(--ease-out, ease) forwards;
}

@keyframes points-rating-pop {
  50% {
    transform: translateY(-0.25rem) scale(1.25);
  }
}

@keyframes points-rating-burst {
  0% {
    opacity: 0%;
    transform: translateY(0.75rem) scale(0.8);
  }

  30% {
    opacity: 100%;
    transform: translateY(0) scale(1.05);
  }

  100% {
    opacity: 0%;
    transform: translateY(-1.5rem);
  }
}

@keyframes points-rating-fade {
  0%,
  60% {
    opacity: 100%;
  }

  100% {
    opacity: 0%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .points-rating__step--chosen {
    animation: none;
  }

  /* Ohne Bewegung: die XP erscheinen an Ort und Stelle und verblassen nur */
  .points-rating__burst {
    animation-name: points-rating-fade;
    animation-duration: 1.2s;
  }
}
</style>
