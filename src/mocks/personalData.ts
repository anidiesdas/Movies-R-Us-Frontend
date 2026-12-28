import { latestBirthDate, MIN_AGE } from '@/composables/useBirthDate'
import { toDay } from '@/composables/useFormat'

/** Wie `@PersonName` und `@BirthDate` im Backend (`AccountRules`) */
const NAME_MAX = 50
const NAME_PATTERN = /^\s*\p{L}[\p{L}\p{M} .'-]*$/u
const EARLIEST_BIRTH_DATE = '1900-01-01'
const REQUIRED = 'Bitte ausfüllen.'
const NAME_MESSAGE =
  'Der Name darf nur Buchstaben, Leerzeichen, Bindestriche, Punkte und Apostrophe enthalten und ' +
  'muss mit einem Buchstaben beginnen (höchstens 50 Zeichen).'

export interface PersonalData {
  firstName?: string | null
  lastName?: string | null
  birthDate?: string | null
}

interface FieldError {
  field: string
  message: string
}

function nameProblem(field: string, value: string | null | undefined): FieldError | null {
  if (!value || value.trim() === '') {
    return { field, message: REQUIRED }
  }
  return value.length > NAME_MAX || !NAME_PATTERN.test(value)
    ? { field, message: NAME_MESSAGE }
    : null
}

function birthDateProblem(value: string | null | undefined, today: Date): FieldError | null {
  const field = 'birthDate'
  if (!value) {
    return { field, message: REQUIRED }
  }
  if (value > toDay(today)) {
    return { field, message: 'Das Geburtsdatum darf nicht in der Zukunft liegen.' }
  }
  if (value < EARLIEST_BIRTH_DATE) {
    return { field, message: 'Bitte gib ein gültiges Geburtsdatum an.' }
  }
  return value > latestBirthDate(today)
    ? { field, message: `Du musst mindestens ${String(MIN_AGE)} Jahre alt sein.` }
    : null
}

/** Feldfehler für Vor- und Nachname und Geburtsdatum, in der Reihenfolge des Formulars */
export function personalDataProblems(input: PersonalData, today: Date = new Date()): FieldError[] {
  return [
    nameProblem('firstName', input.firstName),
    nameProblem('lastName', input.lastName),
    birthDateProblem(input.birthDate, today),
  ].filter((problem): problem is FieldError => problem !== null)
}

/** Namen werden wie im Backend getrimmt gespeichert */
export function personalData(input: PersonalData): {
  firstName: string
  lastName: string
  birthDate: string
} {
  return {
    firstName: (input.firstName ?? '').trim(),
    lastName: (input.lastName ?? '').trim(),
    birthDate: input.birthDate ?? '',
  }
}
