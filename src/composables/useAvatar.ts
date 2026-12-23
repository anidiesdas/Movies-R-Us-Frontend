import type { AvatarParts, Cosmetic, CosmeticCategory } from '@/api/types'
import { t } from '@/i18n'

/** Teile, die `AvatarFigure` zeichnen kann; unbekannte Schlüssel zeichnet sie wie das Standardteil */
export const DRAWN_PARTS: Record<CosmeticCategory, string[]> = {
  BASE: ['base_round', 'base_oval', 'base_square'],
  SKIN_TONE: ['skin_1', 'skin_2', 'skin_3', 'skin_4', 'skin_5', 'skin_6'],
  HAIR: [
    'hair_short',
    'hair_long',
    'hair_curly',
    'hair_bun',
    'hair_buzz',
    'hair_ponytail',
    'hair_popcorn_bun',
  ],
  OUTFIT: ['outfit_hoodie', 'outfit_tshirt', 'outfit_cardigan', 'outfit_usher'],
  ACCESSORY: [],
  BACKGROUND: ['background_cinema', 'background_night_sky', 'background_drive_in'],
  FRAME: ['frame_simple', 'frame_gold_reel'],
}

/** Vorschlag für den ersten Avatar, nur aus dem Starter-Set */
export const DEFAULT_PARTS: Required<Omit<AvatarParts, 'ACCESSORY'>> = {
  BASE: 'base_round',
  SKIN_TONE: 'skin_3',
  HAIR: 'hair_short',
  OUTFIT: 'outfit_hoodie',
  BACKGROUND: 'background_cinema',
  FRAME: 'frame_simple',
}

/** Teil, das gezeichnet wird: das gewählte, wenn bekannt, sonst das Standardteil der Kategorie */
export function drawnPart(parts: AvatarParts, category: Exclude<CosmeticCategory, 'ACCESSORY'>) {
  const key = parts[category]
  return key !== undefined && DRAWN_PARTS[category].includes(key) ? key : DEFAULT_PARTS[category]
}

/** Anzeigename eines Teils in der aktuellen Sprache; unbekannte Teile zeigen ihren Schlüssel */
export function cosmeticName(key: string): string {
  return t.avatar.parts[key] ?? key
}

/** Zufälliger Avatar aus den freigeschalteten Teilen; Zubehör bleibt wie es ist */
export function randomParts(
  cosmetics: Cosmetic[],
  current: AvatarParts,
  random: () => number = Math.random,
): AvatarParts {
  const next: AvatarParts = { ...current }
  for (const category of Object.keys(DEFAULT_PARTS) as (keyof typeof DEFAULT_PARTS)[]) {
    const options = cosmetics.filter((item) => item.category === category && item.unlocked)
    const pick = options[Math.floor(random() * options.length)]
    if (pick) {
      next[category] = pick.key
    }
  }
  return next
}

/** Gleiche Auswahl, auch wenn die Reihenfolge der Kategorien abweicht */
export function sameParts(a: AvatarParts, b: AvatarParts): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<CosmeticCategory>
  return [...keys].every((key) => a[key] === b[key])
}
