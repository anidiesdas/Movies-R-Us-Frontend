import type { AvatarParts, Cosmetic, CosmeticCategory } from '@/api/types'
import { t } from '@/i18n'
import { uploadedImages } from '@/composables/useAvatarImages'

/** Ebenen von hinten nach vorne, wie `AvatarFigure` sie zeichnet (Backend: `CosmeticCategory`) */
export const LAYERS: CosmeticCategory[] = [
  'BACKGROUND',
  'AURA',
  'HAIR_BACK',
  'BODY',
  'FACE',
  'NOSE',
  'MOUTH',
  'SHOES',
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

/** Nasen, je Form ein Bild in jeder Hautfarbe: `nose-<form>-<hautfarbe>.webp` */
export const NOSE_SHAPES = ['round', 'oval'] as const

/** Hautfarben der Figur, von hell nach dunkel (`body_1` bis `body_5`) */
export const SKIN_TONES = [1, 2, 3, 4, 5] as const

/** Hautfarbe der gewählten Figur, z. B. 4 für `body_4`; unbekannte Körper zählen wie die Standardfigur */
export function skinTone(parts: AvatarParts): number {
  const match = /^body_(\d+)$/.exec(drawnPart(parts, 'BODY'))
  return match ? Number(match[1]) : 3
}

/** Schuhe des Starter-Sets, je eine Datei `shoes-<modell>.webp`; Sneaker und Lederschuhe in Farbvarianten */
export const SHOE_KEYS = [
  'shoes_sneaker_black',
  'shoes_sneaker_green',
  'shoes_red_sneaker',
  'shoes_loafer_black',
  'shoes_loafer_brown',
]

/** Haarfarben der Frisuren, in der Reihenfolge der Farbkreise */
export const HAIR_COLORS = ['blond', 'brown', 'black', 'red', 'grey'] as const
export type HairColor = (typeof HAIR_COLORS)[number]
/** Frisuren (vorne), jede in allen Haarfarben, je eine Datei `hair-<schnitt>-<farbe>.webp` */
export const HAIR_STYLES = ['shaggy', 'quiff', 'swept', 'wavy', 'parted'] as const
export type HairStyle = (typeof HAIR_STYLES)[number]
/** Haare hinten, jede in allen Haarfarben, je eine Datei `hair-back-<schnitt>-<farbe>.webp` */
export const HAIR_BACK_STYLES = ['long'] as const
export type HairBackStyle = (typeof HAIR_BACK_STYLES)[number]
export type HairCut = HairStyle | HairBackStyle

export function hairKey(style: HairStyle, color: HairColor): string {
  return `hair_${style}_${color}`
}

export function hairBackKey(style: HairBackStyle, color: HairColor): string {
  return `hair_back_${style}_${color}`
}

/**
 * Schnitt und Farbe einer Frisur oder der Haare hinten, oder `null` für Teile, die es nicht in allen
 * Farben gibt
 */
export function hairOf(key: string | undefined): { style: HairCut; color: HairColor } | null {
  const match = /^hair_(back_)?([a-z]+)_([a-z]+)$/.exec(key ?? '')
  const styles: readonly HairCut[] = match?.[1] ? HAIR_BACK_STYLES : HAIR_STYLES
  const style = styles.find((candidate) => candidate === match?.[2])
  const color = HAIR_COLORS.find((candidate) => candidate === match?.[3])
  return style && color ? { style, color } : null
}

/** Dasselbe Haar in einer anderen Farbe, z. B. `hair_back_long_red` für `hair_back_long_brown` */
export function hairInColor(key: string, color: HairColor): string | null {
  return hairOf(key) ? key.replace(/_[a-z]+$/, `_${color}`) : null
}

/** Münder, je eine Datei `mouth-<form>.webp` */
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
 * Augen, Nase und Mund wie bei Spielfiguren, jede Einstellung unabhängig in drei Stufen: 1 kleiner,
 * tiefer oder enger, 2 wie gezeichnet, 3 größer, höher oder weiter (Backend: `AvatarFace`)
 */
export interface FaceSettings {
  eyeHeight: number
  eyeSpacing: number
  eyeSize: number
  noseHeight: number
  noseSize: number
  mouthHeight: number
  mouthSize: number
}

export type FaceSetting = keyof FaceSettings

/** Einstellungen von Augen, Nase und Mund in der Reihenfolge des Editors: immer Größe, Höhe, Abstand */
export const EYE_SETTINGS = ['eyeSize', 'eyeHeight', 'eyeSpacing'] as const satisfies FaceSetting[]
export const NOSE_SETTINGS = ['noseSize', 'noseHeight'] as const satisfies FaceSetting[]
export const MOUTH_SETTINGS = ['mouthSize', 'mouthHeight'] as const satisfies FaceSetting[]
export const FACE_SETTINGS: FaceSetting[] = [...EYE_SETTINGS, ...NOSE_SETTINGS, ...MOUTH_SETTINGS]

/** Niedrigste und höchste Stufe jeder Einstellung */
export const FACE_STEP_MIN = 1
export const FACE_STEP_MAX = 3

/** Stufen ohne Einstellung, so wie Augen, Nase und Mund gezeichnet sind */
export const DEFAULT_FACE: FaceSettings = {
  eyeHeight: 2,
  eyeSpacing: 2,
  eyeSize: 2,
  noseHeight: 2,
  noseSize: 2,
  mouthHeight: 2,
  mouthSize: 2,
}

/** Vollständige Einstellungen; fehlende Angaben bekommen die Standardstufe */
export function faceOf(face: Partial<FaceSettings> | null | undefined): FaceSettings {
  return Object.fromEntries(
    FACE_SETTINGS.map((setting) => [setting, face?.[setting] ?? DEFAULT_FACE[setting]]),
  ) as unknown as FaceSettings
}

/** Farben der Studio-Hintergründe, je ein Bild vom Team */
const STUDIO_COLORS = ['cream', 'sage', 'blue', 'rose', 'sand']

/**
 * Teile mit Grafik. Körper sind Bilder (eines je Hautfarbe), Hintergründe, Aura, Rahmen und
 * Status-Bubble zeichnet `AvatarFigure` als SVG. Augen, Nasen, Münder und Kleidung sind Bilder, die auf
 * die Figur passen; Nasen gibt es in jeder Hautfarbe. Haare, weitere Kleidung und Gegenstände brauchen
 * Bilder im Stil der 3D-Figur und folgen später; bis dahin lassen sie sich wählen und speichern, sind aber
 * nicht zu sehen.
 */
export const DRAWN_PARTS: Partial<Record<CosmeticCategory, string[]>> = {
  BACKGROUND: [
    ...STUDIO_COLORS.map((color) => `background_studio_${color}`),
    'background_cinema',
    'background_night_sky',
    'background_drive_in',
    'background_retro_cinema',
    'background_starry_night',
  ],
  AURA: ['aura_sparkle'],
  BODY: SKIN_TONES.map((tone) => `body_${String(tone)}`),
  FACE: EYE_SHAPES.map((shape) => `eyes_${shape}`),
  NOSE: NOSE_SHAPES.map((shape) => `nose_${shape}`),
  MOUTH: MOUTH_SHAPES.map((shape) => `mouth_${shape}`),
  SHOES: SHOE_KEYS,
  OUTFIT: ['blue', 'light_blue', 'black', 'grey'].map((color) => `outfit_sweater_${color}_jeans`),
  HAIR_BACK: HAIR_BACK_STYLES.flatMap((style) =>
    HAIR_COLORS.map((color) => hairBackKey(style, color)),
  ),
  HAIR_FRONT: HAIR_STYLES.flatMap((style) => HAIR_COLORS.map((color) => hairKey(style, color))),
  FRAME: [
    'frame_simple',
    'frame_gold_reel',
    'frame_film_strip',
    'frame_golden_star',
    'frame_quiz_laurel',
  ],
  STATUS: ['status_popcorn'],
}

/** Farbvarianten desselben Teils: Der Editor zeigt eine Kachel und darüber einen Farbkreis je Variante */
export interface VariantFamily {
  /** Name der Kachel in `t.avatar.families` */
  family: string
  variants: { key: string; color: string }[]
}

/** Jede Variante bleibt ein eigenes Teil mit eigenem Bild; `color` wählt das Token `--color-avatar-<color>` */
export const VARIANT_FAMILIES: VariantFamily[] = [
  {
    family: 'background_studio',
    variants: STUDIO_COLORS.map((color) => ({
      key: `background_studio_${color}`,
      color: `studio-${color}`,
    })),
  },
  {
    family: 'outfit_sweater_jeans',
    variants: ['blue', 'light_blue', 'black', 'grey'].map((color) => ({
      key: `outfit_sweater_${color}_jeans`,
      color: `jeans-${color.replace('_', '-')}`,
    })),
  },
  {
    family: 'shoes_sneaker',
    variants: ['black', 'green'].map((color) => ({
      key: `shoes_sneaker_${color}`,
      color: `sneaker-${color}`,
    })),
  },
  {
    family: 'shoes_loafer',
    variants: ['black', 'brown'].map((color) => ({
      key: `shoes_loafer_${color}`,
      color: `loafer-${color}`,
    })),
  },
]

/** Familie eines Teils, oder `null` für Teile ohne Farbvarianten */
export function variantFamily(key: string | undefined): VariantFamily | null {
  return (
    VARIANT_FAMILIES.find((family) => family.variants.some((variant) => variant.key === key)) ??
    null
  )
}

/** Vorschlag für den ersten Avatar, nur aus dem Starter-Set */
export const DEFAULT_PARTS = {
  BACKGROUND: 'background_studio_cream',
  BODY: 'body_3',
  FACE: 'eyes_dot',
  NOSE: 'nose_round',
  MOUTH: 'mouth_smile',
  SHOES: 'shoes_sneaker_black',
  OUTFIT: 'outfit_sweater_blue_jeans',
  HAIR_FRONT: 'hair_shaggy_brown',
  FRAME: 'frame_simple',
} as const satisfies AvatarParts

type DefaultCategory = keyof typeof DEFAULT_PARTS

/** Ob es für ein Teil schon eine Grafik gibt, in der App oder hochgeladen */
export function hasArtwork(category: CosmeticCategory, key: string): boolean {
  return (DRAWN_PARTS[category]?.includes(key) ?? false) || key in uploadedImages.value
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

/** Ob die gewählte Frisur keine Haare hinten zulässt (kurze Frisuren, `blocksHairBack` vom Backend) */
export function hairBackBlocked(cosmetics: Cosmetic[], parts: AvatarParts): boolean {
  return cosmetics.some((item) => item.key === parts.HAIR_FRONT && item.blocksHairBack)
}

/** Entfernt die Haare hinten, wenn die Frisur sie nicht zulässt */
export function withoutBlockedHairBack(cosmetics: Cosmetic[], parts: AvatarParts): AvatarParts {
  if (!parts.HAIR_BACK || !hairBackBlocked(cosmetics, parts)) {
    return parts
  }
  const { HAIR_BACK: _removed, ...rest } = parts
  return rest
}

/**
 * Zufälliger Avatar aus den freigeschalteten Teilen; freiwillige Ebenen bleiben wie sie sind, nur die
 * Haare hinten fallen weg, wenn die neue Frisur sie sperrt
 */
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
  return withoutBlockedHairBack(cosmetics, next)
}

/** Gleiche Auswahl, auch wenn die Reihenfolge der Kategorien abweicht */
export function sameParts(a: AvatarParts, b: AvatarParts): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<CosmeticCategory>
  return [...keys].every((key) => a[key] === b[key])
}
