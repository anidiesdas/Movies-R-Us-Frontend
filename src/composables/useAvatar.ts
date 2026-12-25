import type { AvatarParts, Cosmetic, CosmeticCategory } from '@/api/types'
import { t } from '@/i18n'

/** Ebenen von hinten nach vorne, wie `AvatarFigure` sie zeichnet (Backend: `CosmeticCategory`) */
export const LAYERS: CosmeticCategory[] = [
  'BACKGROUND',
  'AURA',
  'HAIR_BACK',
  'BODY',
  'FACE',
  'MOUTH',
  'OUTFIT',
  'HAND_ITEM',
  'HAIR_FRONT',
  'FACE_ACCESSORY',
  'HEADWEAR',
  'PET',
  'FRAME',
  'STATUS',
]

/** Kategorien, die jeder Avatar braucht; alle anderen sind freiwillig und haben „Ohne“ */
export const REQUIRED_CATEGORIES: CosmeticCategory[] = [
  'BACKGROUND',
  'BODY',
  'FACE',
  'MOUTH',
  'OUTFIT',
  'HAIR_FRONT',
]

/** Augenformen des Starter-Sets, je eine Datei `eyes-<form>.webp` */
export const EYE_SHAPES = [
  'dot',
  'happy',
  'wink',
  'sparkle',
  'sleepy',
  'hearts',
  'wide',
  'worried',
  'fierce',
  'skeptical',
] as const

/** Münder, ein Bild für alle Figuren, z. B. `mouth_smile` */
export const MOUTH_SHAPES = [
  'smile',
  'laugh',
  'neutral',
  'surprised',
  'smirk',
  'sad',
  'tongue',
  'cat',
] as const

/**
 * Augen und Mund wie bei Spielfiguren, jede Einstellung unabhängig in drei Stufen: 1 tiefer, enger oder
 * kleiner, 2 wie gezeichnet, 3 höher, weiter oder größer (Backend: `AvatarFace`)
 */
export interface FaceSettings {
  eyeHeight: number
  eyeSpacing: number
  eyeSize: number
  mouthHeight: number
  mouthSize: number
}

export type FaceSetting = keyof FaceSettings

/** Einstellungen der Augen und des Munds in der Reihenfolge des Editors */
export const EYE_SETTINGS = ['eyeHeight', 'eyeSpacing', 'eyeSize'] as const satisfies FaceSetting[]
export const MOUTH_SETTINGS = ['mouthHeight', 'mouthSize'] as const satisfies FaceSetting[]
export const FACE_SETTINGS: FaceSetting[] = [...EYE_SETTINGS, ...MOUTH_SETTINGS]

/** Niedrigste und höchste Stufe jeder Einstellung */
export const FACE_STEP_MIN = 1
export const FACE_STEP_MAX = 3

/** Stufen ohne Einstellung, so wie Augen und Mund gezeichnet sind */
export const DEFAULT_FACE: FaceSettings = {
  eyeHeight: 2,
  eyeSpacing: 2,
  eyeSize: 2,
  mouthHeight: 2,
  mouthSize: 2,
}

/** Vollständige Einstellungen; fehlende Angaben bekommen die Standardstufe */
export function faceOf(face: Partial<FaceSettings> | null | undefined): FaceSettings {
  return Object.fromEntries(
    FACE_SETTINGS.map((setting) => [setting, face?.[setting] ?? DEFAULT_FACE[setting]]),
  ) as unknown as FaceSettings
}

/**
 * Teile mit Grafik. Körper sind Bilder (eines je Hautfarbe), Hintergründe, Aura, Rahmen und
 * Status-Bubble zeichnet `AvatarFigure` als SVG. Augen und Münder sind je ein Bild für alle Figuren, Kleidung ein
 * Bild je Figur. Haare, weitere Kleidung und Gegenstände brauchen Bilder im Stil der 3D-Figuren und folgen später; bis
 * dahin lassen sie sich wählen und speichern, sind aber nicht zu sehen.
 */
export const DRAWN_PARTS: Partial<Record<CosmeticCategory, string[]>> = {
  BACKGROUND: [
    'background_cinema',
    'background_night_sky',
    'background_drive_in',
    'background_retro_cinema',
    'background_starry_night',
  ],
  AURA: ['aura_sparkle'],
  BODY: ['female', 'male'].flatMap((figure) =>
    [1, 2, 3, 4, 5].map((tone) => `body_${figure}_${String(tone)}`),
  ),
  FACE: EYE_SHAPES.map((shape) => `eyes_${shape}`),
  MOUTH: MOUTH_SHAPES.map((shape) => `mouth_${shape}`),
  OUTFIT: ['blue', 'black', 'grey'].map((color) => `outfit_sweater_${color}_jeans`),
  FRAME: [
    'frame_simple',
    'frame_gold_reel',
    'frame_film_strip',
    'frame_golden_star',
    'frame_quiz_laurel',
  ],
  STATUS: ['status_popcorn'],
}

/** Vorschlag für den ersten Avatar, nur aus dem Starter-Set */
export const DEFAULT_PARTS = {
  BACKGROUND: 'background_cinema',
  BODY: 'body_female_3',
  FACE: 'eyes_dot',
  MOUTH: 'mouth_smile',
  OUTFIT: 'outfit_sweater_blue_jeans',
  HAIR_FRONT: 'hair_short',
  FRAME: 'frame_simple',
} as const satisfies AvatarParts

type DefaultCategory = keyof typeof DEFAULT_PARTS

/** Ob es für ein Teil schon eine Grafik gibt */
export function hasArtwork(category: CosmeticCategory, key: string): boolean {
  return DRAWN_PARTS[category]?.includes(key) ?? false
}

/** Teil, das gezeichnet wird: das gewählte, wenn bekannt, sonst das Standardteil der Kategorie */
export function drawnPart(parts: AvatarParts, category: DefaultCategory): string {
  const key = parts[category]
  return key !== undefined && hasArtwork(category, key) ? key : DEFAULT_PARTS[category]
}

/** Gewähltes Teil einer freiwilligen Ebene, wenn es dafür eine Grafik gibt, sonst `null` */
export function optionalPart(parts: AvatarParts, category: CosmeticCategory): string | null {
  const key = parts[category]
  return key !== undefined && hasArtwork(category, key) ? key : null
}

/** Anzeigename eines Teils in der aktuellen Sprache; unbekannte Teile zeigen ihren Schlüssel */
export function cosmeticName(key: string): string {
  return t.avatar.parts[key] ?? key
}

/** Zufälliger Avatar aus den freigeschalteten Teilen; freiwillige Ebenen bleiben wie sie sind */
export function randomParts(
  cosmetics: Cosmetic[],
  current: AvatarParts,
  random: () => number = Math.random,
): AvatarParts {
  const next: AvatarParts = { ...current }
  for (const category of REQUIRED_CATEGORIES) {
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

/** Figur und Hautfarbe aus einem Körper-Schlüssel wie `body_male_4`; andere Körper liefern `null` */
export function bodyVariant(key: string): { figure: 'female' | 'male'; tone: number } | null {
  const match = /^body_(female|male)_(\d+)$/.exec(key)
  return match ? { figure: match[1] as 'female' | 'male', tone: Number(match[2]) } : null
}
