<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import { t } from '@/i18n'

const props = withDefaults(
  defineProps<{
    label: string
    type?: 'text' | 'email' | 'password'
    autocomplete?: string
    placeholder?: string
    hint?: string
    error?: string | null
    required?: boolean
    maxlength?: number
    /** Fest vor der Eingabe angezeigtes Zeichen, z. B. „@“ beim Nutzernamen */
    prefix?: string
    /** Hinweis als Bestätigung hervorheben, z. B. „Nutzername ist frei“ */
    hintSuccess?: boolean
    /** Mehrzeiliges Feld (`textarea`), z. B. für die Bio */
    multiline?: boolean
  }>(),
  {
    type: 'text',
    autocomplete: 'off',
    placeholder: undefined,
    hint: undefined,
    error: null,
    required: false,
    maxlength: undefined,
    prefix: undefined,
    hintSuccess: false,
    multiline: false,
  },
)

const model = defineModel<string>({ required: true })

const id = useId()
const revealed = ref(false)
const inputType = computed(() =>
  props.type === 'password' && revealed.value ? 'text' : props.type,
)
const describedBy = computed(() =>
  [props.error ? `${id}-error` : null, props.hint ? `${id}-hint` : null].filter(Boolean).join(' '),
)
</script>

<template>
  <div class="form-field" :class="{ 'form-field--invalid': props.error }">
    <!-- Der Knopf liegt außerhalb des Labels, damit er nicht zum Namen des Feldes gehört -->
    <label class="form-field__wrap" :for="id">
      <span class="form-field__label">{{ props.label }}</span>
      <textarea
        v-if="props.multiline"
        :id="id"
        v-model="model"
        class="form-field__input form-field__input--multiline"
        rows="3"
        :placeholder="props.placeholder"
        :required="props.required"
        :maxlength="props.maxlength"
        :aria-invalid="props.error ? 'true' : undefined"
        :aria-describedby="describedBy || undefined"
      />
      <input
        v-else
        :id="id"
        v-model="model"
        class="form-field__input"
        :class="{
          'form-field__input--toggle': props.type === 'password',
          'form-field__input--prefixed': props.prefix !== undefined,
        }"
        :type="inputType"
        :autocomplete="props.autocomplete"
        :placeholder="props.placeholder"
        :required="props.required"
        :maxlength="props.maxlength"
        :aria-invalid="props.error ? 'true' : undefined"
        :aria-describedby="describedBy || undefined"
      />
      <span v-if="props.prefix" class="form-field__prefix" aria-hidden="true">
        {{ props.prefix }}
      </span>
    </label>
    <button
      v-if="props.type === 'password'"
      type="button"
      class="form-field__toggle"
      :aria-label="revealed ? t.auth.hidePassword : t.auth.showPassword"
      :aria-pressed="revealed"
      @click="revealed = !revealed"
    >
      <AppIcon :name="revealed ? 'eye-off' : 'eye'" />
    </button>
    <p v-if="props.error" :id="`${id}-error`" class="form-field__error">{{ props.error }}</p>
    <p
      v-else-if="props.hint"
      :id="`${id}-hint`"
      class="form-field__hint"
      :class="{ 'form-field__hint--success': props.hintSuccess }"
    >
      {{ props.hint }}
    </p>
  </div>
</template>

<style scoped>
/* Raster: Label oben, darunter Eingabe; der Passwort-Knopf liegt in derselben Zelle wie die Eingabe */
.form-field {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.375rem 0;
}

.form-field > *,
.form-field__wrap > * {
  grid-column: 1 / -1;
}

.form-field__wrap {
  display: contents;
}

.form-field__label {
  font-weight: 600;
}

/* Feste Zeile, sonst schiebt die automatische Platzierung die Eingabe unter den Passwort-Knopf */
.form-field__input {
  grid-row: 2;
  width: 100%;
  min-height: 3rem;
  padding: 0.75rem 1rem;
  font: inherit;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-field);
  transition: border-color 150ms ease;
}

.form-field__input--multiline {
  min-height: 6rem;
  line-height: 1.5;
  resize: vertical;
}

.form-field__input--prefixed {
  padding-left: 2.125rem;
}

.form-field > .form-field__wrap > .form-field__prefix {
  grid-row: 2;
  grid-column: 1;
  place-self: center start;
  padding-left: 1rem;
  font-weight: 600;
  color: var(--color-text-muted);
  pointer-events: none;
}

.form-field__input--toggle {
  padding-right: 3.25rem;
}

.form-field__input:focus {
  outline: none;
  border-color: var(--color-focus);
  box-shadow: 0 0 0 4px var(--color-focus-ring);
}

.form-field--invalid .form-field__input {
  border-color: var(--color-danger-text);
}

.form-field > .form-field__toggle {
  display: inline-flex;
  grid-row: 2;
  grid-column: 2;
  align-items: center;
  align-self: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-right: 0.25rem;
  color: var(--color-text-muted);
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: 50%;
}

.form-field__error {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-danger-text);
}

.form-field__hint {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.form-field__hint--success {
  font-weight: 600;
  color: var(--color-success);
}
</style>
