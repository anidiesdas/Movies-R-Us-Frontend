<script setup lang="ts">
import { computed, toRef } from 'vue'

import FormField from '@/components/FormField.vue'
import { useUsernameCheck } from '@/composables/useUsername'
import { de } from '@/i18n/de'

/**
 * Eingabe für den Nutzernamen mit Prüfung beim Tippen: Regeln im Browser, dann „frei“ oder
 * „vergeben“ vom Backend. Fehler vom Speichern (`error`) haben Vorrang.
 */
const props = withDefaults(
  defineProps<{ error?: string | null; own?: string | null; label?: string }>(),
  { error: null, own: null, label: de.username.label },
)

const model = defineModel<string>({ required: true })
const { status, problem } = useUsernameCheck(model, toRef(props, 'own'))

const shownError = computed(
  () =>
    props.error ??
    (status.value === 'invalid' ? problem.value : null) ??
    (status.value === 'taken' ? de.username.taken : null),
)
const hint = computed(() =>
  status.value === 'available'
    ? de.username.available
    : status.value === 'checking'
      ? de.username.checking
      : de.username.hint,
)
/** Kurzer Text für Screenreader, sobald das Ergebnis da ist */
const announcement = computed(() =>
  status.value === 'available'
    ? de.username.available
    : status.value === 'taken'
      ? de.username.taken
      : '',
)

defineExpose({ status })
</script>

<template>
  <div class="username-field">
    <FormField
      v-model="model"
      :label="props.label"
      autocomplete="username"
      prefix="@"
      :hint="hint"
      :hint-success="status === 'available'"
      :maxlength="30"
      required
      :error="shownError"
    />
    <p class="visually-hidden" aria-live="polite">{{ announcement }}</p>
  </div>
</template>
