import type { Badge } from '@/api/types'

/** So viele Abzeichen lassen sich im Profil anpinnen (wie im Backend) */
export const MAX_PINS = 3

/** Angepinnte Abzeichen in der Reihenfolge ihrer Plätze */
export function pinnedBadges(badges: readonly Badge[]): Badge[] {
  return badges
    .filter((badge) => badge.pinPosition !== null)
    .sort((a, b) => (a.pinPosition ?? 0) - (b.pinPosition ?? 0))
}

/**
 * Erreichte Abzeichen für das Profil: angepinnte zuerst, danach in der Reihenfolge, in der man sie
 * freigeschaltet hat. Gleichzeitig erreichte behalten die Reihenfolge des Backends.
 */
export function profileBadges(badges: readonly Badge[]): Badge[] {
  const unpinned = badges
    .filter((badge) => badge.earned && badge.pinPosition === null)
    .sort((a, b) => Date.parse(a.earnedAt ?? '') - Date.parse(b.earnedAt ?? ''))
  return [...pinnedBadges(badges), ...unpinned]
}
