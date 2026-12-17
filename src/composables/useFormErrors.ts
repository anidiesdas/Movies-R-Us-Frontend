import { ref } from 'vue'

import { ApiError } from '@/api/errors'
import { de } from '@/i18n/de'

/**
 * Fehler eines Formulars: eine allgemeine Meldung und Meldungen je Feld aus dem `fields`-Teil des
 * Fehlerformats (KONVENTIONEN.md, Abschnitt 4).
 */
export function useFormErrors() {
  const message = ref<string | null>(null)
  const fields = ref<Record<string, string>>({})

  function reset(): void {
    message.value = null
    fields.value = {}
  }

  function capture(error: unknown): void {
    reset()
    if (error instanceof ApiError) {
      fields.value = Object.fromEntries(error.fields.map((field) => [field.field, field.message]))
      message.value = error.fields.length > 0 ? null : error.message
    } else {
      message.value = de.common.unknownError
    }
  }

  function field(name: string): string | null {
    return fields.value[name] ?? null
  }

  return { message, fields, reset, capture, field }
}
