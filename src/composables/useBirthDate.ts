import { toDay } from '@/composables/useFormat'

/** Mindestalter wie im Backend (`moviesrus.auth.min-age`, Art. 8 DSGVO) */
export const MIN_AGE = 16

/** Spätestes Geburtsdatum, mit dem man heute mindestens `MIN_AGE` Jahre alt ist */
export function latestBirthDate(today: Date = new Date()): string {
  return toDay(new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate()))
}
