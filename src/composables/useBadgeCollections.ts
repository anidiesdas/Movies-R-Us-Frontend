import type { Badge, BadgeCategory } from '@/api/types'

/** Eine Sammlung von Abzeichen; ohne `category` ist es die der versteckten */
export interface BadgeGroup {
  category: BadgeCategory | null
  badges: Badge[]
  /** Versteckte, die man noch nicht hat; das Backend verrät nur ihre Anzahl */
  secret: number
}

/**
 * Teilt Abzeichen in Sammlungen auf; die Reihenfolge darin bleibt die des Backends, leere
 * Sammlungen entfallen
 *
 * @param categories Kategorien in der Reihenfolge der Verwaltung
 * @param hiddenTotal Anzahl aller versteckten Abzeichen, auch der schon erreichten
 */
export function badgeCollections(
  badges: Badge[],
  categories: BadgeCategory[],
  hiddenTotal: number,
): BadgeGroup[] {
  const hidden = badges.filter((badge) => badge.hidden)
  const groups: BadgeGroup[] = categories.map((category) => ({
    category,
    badges: badges.filter((badge) => !badge.hidden && badge.category === category.key),
    secret: 0,
  }))
  groups.push({
    category: null,
    badges: hidden,
    secret: Math.max(0, hiddenTotal - hidden.length),
  })
  return groups.filter((group) => group.badges.length + group.secret > 0)
}
