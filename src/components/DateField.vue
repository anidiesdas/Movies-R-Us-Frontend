<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'

import { dayToInput, inputToDay, toDay } from '@/composables/useFormat'
import { t } from '@/i18n'

/**
 * Datumseingabe im Format der Sprache: deutsch `TT.MM.JJJJ`, englisch `DD/MM/YYYY`. Das native
 * `<input type="date">` zeigt das Format des Browsers, nicht das der App; darum ein Textfeld.
 * Das Modell ist immer der Kalendertag wie im Backend (`2026-12-17`) oder leer, solange die
 * Eingabe ungültig ist.
 */
const props = withDefaults(
  defineProps<{
    label: string
    max?: string | null
    hint?: string | null
    /** Meldung, wenn das Datum nach `max` liegt; ohne Angabe „nicht in der Zukunft“ */
    maxError?: string | null
    /** Feldfehler vom Server, solange die eigene Prüfung nichts meldet */
    error?: string | null
    /** Knöpfe „Heute“ und „Gestern“; beim Geburtsdatum aus */
    quickPicks?: boolean
    autocomplete?: string
  }>(),
  {
    max: null,
    hint: null,
    maxError: null,
    error: null,
    quickPicks: true,
    autocomplete: 'off',
  },
)

const model = defineModel<string>({ required: true })

const id = useId()
const text = ref(dayToInput(model.value))
const touched = ref(false)

/** Zuletzt aus dem Feld gemeldeter Wert; nur andere Werte kommen von außen */
let emitted = model.value

/** Von außen gesetztes Datum (z. B. ein anderer Eintrag) in das Feld übernehmen */
watch(model, (day) => {
  if (day !== emitted) {
    emitted = day
    touched.value = false
    text.value = dayToInput(day)
  }
})

const parsed = computed(() => inputToDay(text.value))
const ownError = computed(() => {
  if (!touched.value && parsed.value === null) {
    return null
  }
  if (parsed.value === null) {
    return t.dateField.invalid
  }
  return props.max !== null && parsed.value > props.max
    ? (props.maxError ?? t.dateField.future)
    : null
})
const error = computed(() => ownError.value ?? props.error)

function onInput(): void {
  const day = parsed.value
  emitted = day !== null && (props.max === null || day <= props.max) ? day : ''
  model.value = emitted
}

function pick(offsetDays: number): void {
  const date = new Date()
  date.setDate(date.getDate() - offsetDays)
  touched.value = false
  emitted = toDay(date)
  model.value = emitted
  text.value = dayToInput(emitted)
}
</script>

<template>
  <div class="date-field" :class="{ 'date-field--invalid': error }">
    <div class="date-field__row">
      <label class="date-field__label" :for="id">
        <span class="date-field__caption">{{ props.label }}</span>
        <input
          :id="id"
          v-model="text"
          class="date-field__input"
          type="text"
          inputmode="numeric"
          :autocomplete="props.autocomplete"
          :placeholder="t.dateField.placeholder"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="`${id}-hint`"
          @input="onInput"
          @blur="touched = true"
        />
      </label>
      <template v-if="props.quickPicks">
        <button type="button" class="button button--small" @click="pick(0)">
          {{ t.dateField.today }}
        </button>
        <button type="button" class="button button--small button--ghost" @click="pick(1)">
          {{ t.dateField.yesterday }}
        </button>
      </template>
    </div>
    <p
      :id="`${id}-hint`"
      class="date-field__hint"
      :class="{ 'date-field__hint--error': error }"
      :role="error ? 'alert' : undefined"
    >
      {{ error ?? props.hint ?? t.dateField.hint }}
    </p>
  </div>
</template>

<style scoped>
.date-field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.date-field__row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: flex-end;
}

.date-field__label {
  display: flex;
  flex: 1 1 9rem;
  flex-direction: column;
  gap: 0.375rem;
}

.date-field__caption {
  font-weight: 600;
}

.date-field__input {
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-field);
}

.date-field__input:focus-visible {
  outline: 3px solid var(--color-focus-glow);
  border-color: var(--color-focus);
}

.date-field--invalid .date-field__input {
  border-color: var(--color-danger-text);
}

.date-field__hint {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.date-field__hint--error {
  font-weight: 500;
  color: var(--color-danger-text);
}
</style>
