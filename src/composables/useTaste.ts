import type { TasteItem } from '@/api/types'

/** Bereiche der Seite „Dein Geschmack“ in der Reihenfolge zum Durchklicken */
export const TASTE_CHAPTERS = ['overview', 'genres', 'decades', 'keywords', 'people'] as const
export type TasteChapter = (typeof TASTE_CHAPTERS)[number]

export function isTasteChapter(value: unknown): value is TasteChapter {
  return typeof value === 'string' && (TASTE_CHAPTERS as readonly string[]).includes(value)
}

/** Wie stark man etwas mag, aus dem Anteil am stärksten Merkmal (−1 bis 1) */
export type TasteTier = 'love' | 'like' | 'neutral' | 'dislike' | 'hate'

/** Ab diesem Anteil heißt es „liebst du“ bzw. „gar nicht dein Ding“ */
const STRONG = 0.66
/** Darunter gilt ein Merkmal als neutral */
const WEAK = 0.2

export function tierOf(affinity: number): TasteTier {
  if (affinity >= STRONG) {
    return 'love'
  }
  if (affinity >= WEAK) {
    return 'like'
  }
  if (affinity > -WEAK) {
    return 'neutral'
  }
  return affinity > -STRONG ? 'dislike' : 'hate'
}

/** Erstes Merkmal, das man mag; das Backend sortiert von „mag“ bis „mag nicht“ */
export function favourite(items: readonly TasteItem[]): TasteItem | null {
  const first = items[0]
  return first && first.affinity > 0 ? first : null
}

/** Ein Bild im Filmstreifen der Jahrzehnte; Jahrzehnte ohne Signal haben kein Merkmal */
export interface DecadeFrame {
  decade: number
  item: TasteItem | null
  affinity: number
}

/** Alle Jahrzehnte vom ältesten bis zum jüngsten, Lücken als leere Bilder */
export function decadeFrames(items: readonly TasteItem[]): DecadeFrame[] {
  const decades = items.map((item) => Number(item.key)).filter((decade) => Number.isFinite(decade))
  if (decades.length === 0) {
    return []
  }
  const frames: DecadeFrame[] = []
  for (let decade = Math.min(...decades); decade <= Math.max(...decades); decade += 10) {
    const item = items.find((candidate) => Number(candidate.key) === decade) ?? null
    frames.push({ decade, item, affinity: item?.affinity ?? 0 })
  }
  return frames
}

export interface Point {
  x: number
  y: number
}

/** Punkt auf einem Kreis um den Ursprung; der erste liegt oben, dann im Uhrzeigersinn */
export function polar(index: number, count: number, radius: number): Point {
  const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(count, 1)
  return { x: round(radius * Math.cos(angle)), y: round(radius * Math.sin(angle)) }
}

/** Anteil −1 bis 1 auf 0 bis 1 für das Netz: Mitte „mag nicht“, halber Radius neutral */
export function radarScale(affinity: number): number {
  return (Math.max(-1, Math.min(1, affinity)) + 1) / 2
}

/** Stufe 1 bis `steps` nach dem Betrag des Anteils, z. B. für Schriftgrößen und Punkte */
export function strengthStep(affinity: number, steps = 5): number {
  return Math.max(1, Math.min(steps, Math.ceil(Math.abs(affinity) * steps)))
}

/** Die `limit` stärksten Merkmale nach Betrag, in der Reihenfolge des Backends */
export function strongest(items: readonly TasteItem[], limit: number): TasteItem[] {
  const keep = new Set(
    [...items]
      .sort((a, b) => Math.abs(b.affinity) - Math.abs(a.affinity))
      .slice(0, limit)
      .map((item) => item.key),
  )
  return items.filter((item) => keep.has(item.key))
}

/** Neu gemischte Kopie (Fisher-Yates); `random` lässt sich in Tests festlegen */
export function shuffled<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...list]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1))
    const swap = copy[index] as T
    copy[index] = copy[other] as T
    copy[other] = swap
  }
  return copy
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}
