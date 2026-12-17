import { describe, expect, it } from 'vitest'

import { ApiError } from '@/api/errors'
import { de } from '@/i18n/de'

import { useFormErrors } from '../useFormErrors'

describe('useFormErrors', () => {
  it('ordnet Feldfehler den Feldern zu', () => {
    const errors = useFormErrors()

    errors.capture(new ApiError(400, 'Ungültig', [{ field: 'email', message: 'Falsch' }]))

    expect(errors.field('email')).toBe('Falsch')
    expect(errors.field('password')).toBeNull()
    expect(errors.message.value).toBeNull()
  })

  it('zeigt die Meldung, wenn kein Feld betroffen ist', () => {
    const errors = useFormErrors()

    errors.capture(new ApiError(409, 'Gibt es schon'))

    expect(errors.message.value).toBe('Gibt es schon')
  })

  it('meldet unbekannte Fehler allgemein und lässt sich zurücksetzen', () => {
    const errors = useFormErrors()

    errors.capture(new Error('kaputt'))
    expect(errors.message.value).toBe(de.common.unknownError)

    errors.reset()
    expect(errors.message.value).toBeNull()
  })
})
