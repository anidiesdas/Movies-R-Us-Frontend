import type {
  Avatar,
  AvatarLook,
  AvatarParts,
  Cosmetic,
  CosmeticCategory,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/api/types'
import { t } from '@/i18n'
import { imageOf } from '@/composables/useAvatarImages'

/** Ebenen von hinten nach vorne, wie `AvatarFigure` sie zeichnet (Backend: `CosmeticCategory`) */
export const LAYERS: CosmeticCategory[] = [
  'BACKGROUND',
  'AURA',
  'HAIR_BACK',
  'BODY',
  'NOSE',
  'FACE',
  'MOUTH',
  'EYEBROWS',
  'HAIR_FRONT',
  'FACE_ACCESSORY',
  'OUTFIT',
  'HAND_ITEM',
  'SHOES',
  'HEADWEAR',
  'PET',
  'FRAME',
  'STATUS',
]

/**
 * Kategorien, die jeder Avatar braucht; alle anderen sind freiwillig und haben „Ohne“. Die Frisur ist
 * freiwillig, „Ohne“ ist eine Glatze.
 */
export const REQUIRED_CATEGORIES: CosmeticCategory[] = [
  'BACKGROUND',
  'BODY',
  'FACE',
  'MOUTH',
  'OUTFIT',
]

/**
 * Was zu einem gespeicherten Outfit gehört: Haare, Kleidung, Schuhe und Zubehör. Figur, Gesicht und alles um
 * die Figur herum bleiben beim Anziehen, wie sie sind (wie `CosmeticCategory.wearable()` im Backend).
 */
export const WEARABLE_CATEGORIES: CosmeticCategory[] = [
  'HAIR_BACK',
  'HAIR_FRONT',
  'OUTFIT',
  'SHOES',
  'HAND_ITEM',
  'FACE_ACCESSORY',
  'HEADWEAR',
]

/** Höchstzahl gespeicherter Outfits wie `moviesrus.avatar.max-looks` im Backend */
export const MAX_LOOKS = 20

/** Hautfarben von hell nach dunkel; die Farbwerte stehen als `--color-avatar-skin-1` usw. in den Tokens */
export const SKIN_TONES: SkinTone[] = ['SKIN_1', 'SKIN_2', 'SKIN_3', 'SKIN_4', 'SKIN_5', 'SKIN_6']

/** Haarfarben in der Reihenfolge der Farbkreise, auch für die Augenbrauen; Farbwerte als `--color-avatar-hair-black` usw. */
export const HAIR_COLORS: HairColor[] = [
  'BLACK',
  'DARK_BROWN',
  'CHESTNUT',
  'LIGHT_BROWN',
  'BLOND',
  'GINGER',
  'PINK',
  'TEAL',
  'SILVER',
]

/** Augenfarben in der Reihenfolge der Farbkreise; Farbwerte als `--color-avatar-eye-red` usw. */
export const EYE_COLORS: EyeColor[] = [
  'BLACK',
  'GREY',
  'LIGHT_BLUE',
  'DARK_BLUE',
  'LIGHT_GREEN',
  'DARK_GREEN',
  'LIGHT_BROWN',
  'DARK_BROWN',
  'RED',
]

/** Farbe zum Färben, als Token, z. B. `var(--color-avatar-skin-3)` */
export function skinColorVar(tone: SkinTone): string {
  return `var(--color-avatar-skin-${tone.replace('SKIN_', '')})`
}

export function hairColorVar(color: HairColor): string {
  return `var(--color-avatar-hair-${color.toLowerCase().replace('_', '-')})`
}

export function eyeColorVar(color: EyeColor): string {
  return `var(--color-avatar-eye-${color.toLowerCase().replace('_', '-')})`
}

/** Ebenen, die die App färbt: Körper und Nase mit der Hautfarbe, Frisur, Haare hinten und Augenbrauen mit der Haarfarbe */
export const TINTED_LAYERS: Partial<Record<CosmeticCategory, 'skin' | 'hair'>> = {
  BODY: 'skin',
  NOSE: 'skin',
  EYEBROWS: 'hair',
  HAIR_BACK: 'hair',
  HAIR_FRONT: 'hair',
}

/** Farben eines neuen Avatars */
export const DEFAULT_SKIN_TONE: SkinTone = 'SKIN_2'
export const DEFAULT_HAIR_COLOR: HairColor = 'BLACK'
export const DEFAULT_EYE_COLOR: EyeColor = 'DARK_GREEN'

/**
 * Augen, Augenbrauen, Nase, Mund und Brille wie bei Spielfiguren, jede Einstellung unabhängig in drei Stufen: 1 kleiner,
 * tiefer oder enger, 2 wie gezeichnet, 3 größer, höher oder weiter (Backend: `AvatarFace`)
 */
export interface FaceSettings {
  eyeHeight: number
  eyeSpacing: number
  eyeSize: number
  browHeight: number
  browSpacing: number
  browSize: number
  noseHeight: number
  noseSize: number
  mouthHeight: number
  mouthSize: number
  glassesHeight: number
  glassesSize: number
}

export type FaceSetting = keyof FaceSettings

/** Einstellungen von Augen, Augenbrauen, Nase und Mund in der Reihenfolge des Editors: immer Größe, Höhe, Abstand */
export const EYE_SETTINGS = ['eyeSize', 'eyeHeight', 'eyeSpacing'] as const satisfies FaceSetting[]
export const BROW_SETTINGS = [
  'browSize',
  'browHeight',
  'browSpacing',
] as const satisfies FaceSetting[]
export const NOSE_SETTINGS = ['noseSize', 'noseHeight'] as const satisfies FaceSetting[]
export const MOUTH_SETTINGS = ['mouthSize', 'mouthHeight'] as const satisfies FaceSetting[]
export const GLASSES_SETTINGS = ['glassesSize', 'glassesHeight'] as const satisfies FaceSetting[]
export const FACE_SETTINGS: FaceSetting[] = [
  ...EYE_SETTINGS,
  ...BROW_SETTINGS,
  ...NOSE_SETTINGS,
  ...MOUTH_SETTINGS,
  ...GLASSES_SETTINGS,
]

/** Niedrigste und höchste Stufe jeder Einstellung */
export const FACE_STEP_MIN = 1
export const FACE_STEP_MAX = 3

/** Stufen ohne Einstellung, so wie Augen, Nase und Mund gezeichnet sind */
export const DEFAULT_FACE: FaceSettings = {
  eyeHeight: 2,
  eyeSpacing: 2,
  eyeSize: 2,
  browHeight: 2,
  browSpacing: 2,
  browSize: 2,
  noseHeight: 2,
  noseSize: 2,
  mouthHeight: 2,
  mouthSize: 2,
  glassesHeight: 2,
  glassesSize: 2,
}

/**
 * Stufen des Vorschlags für neue Avatare, nach der Vorlage des Teams: große Augen, große und etwas höhere
 * Augenbrauen. `DEFAULT_FACE` bleibt die Mitte jedes Reglers.
 */
export const SUGGESTED_FACE: FaceSettings = {
  ...DEFAULT_FACE,
}

/** Vollständige Einstellungen; fehlende Angaben bekommen die Standardstufe */
export function faceOf(face: Partial<FaceSettings> | null | undefined): FaceSettings {
  return Object.fromEntries(
    FACE_SETTINGS.map((setting) => [setting, face?.[setting] ?? DEFAULT_FACE[setting]]),
  ) as unknown as FaceSettings
}

/**
 * Teile, die `AvatarFigure` selbst als SVG zeichnet: Hintergründe, Aura, Rahmen und Status-Bubble. Alle
 * anderen Teile sind Bilder des Teams (`APP_IMAGES`) oder in der Verwaltung hochgeladen; ohne Bild lassen
 * sie sich wählen und speichern, sind aber nicht zu sehen.
 */
export const SVG_PARTS: Partial<Record<CosmeticCategory, string[]>> = {
  BACKGROUND: [],
}

/** Farbvarianten desselben Teils: Der Editor zeigt eine Kachel und darüber einen Farbkreis je Variante */
export interface VariantFamily {
  /** Name der Kachel in `t.avatar.families` */
  family: string
  variants: { key: string; color: string }[]
}

/** Farben der Jeans bei T-Shirt und Pulli, in der Reihenfolge des Teams */
const JEANS_COLORS = ['blue', 'light_blue', 'grey', 'black']

/**
 * Kleidung und Schuhe in Farbvarianten; jede Variante bleibt ein eigenes Teil mit eigenem Bild, `color`
 * wählt das Token `--color-avatar-<color>`. Haut und Haare färbt die App selbst.
 */
export const VARIANT_FAMILIES: VariantFamily[] = [
  {
    family: 'headwear_cap',
    variants: [
      { key: 'headwear_cap', color: 'cap-blue' },
      { key: 'headwear_cap_red', color: 'cap-red' },
      { key: 'headwear_cap_black', color: 'cap-black' },
      { key: 'headwear_cap_green', color: 'cap-green' },
      { key: 'headwear_cap_pink', color: 'cap-pink' },
    ],
  },
  {
    family: 'headwear_beanie',
    variants: [
      { key: 'headwear_beanie', color: 'beanie-orange' },
      { key: 'headwear_beanie_yellow', color: 'beanie-yellow' },
      { key: 'headwear_beanie_burgundy', color: 'beanie-burgundy' },
      { key: 'headwear_beanie_teal', color: 'beanie-teal' },
      { key: 'headwear_beanie_grey', color: 'beanie-grey' },
    ],
  },
  {
    family: 'headwear_bucket_hat',
    variants: [
      { key: 'headwear_bucket_hat', color: 'bucket-olive' },
      { key: 'headwear_bucket_hat_beige', color: 'bucket-beige' },
      { key: 'headwear_bucket_hat_black', color: 'bucket-black' },
      { key: 'headwear_bucket_hat_lavender', color: 'bucket-lavender' },
      { key: 'headwear_bucket_hat_denim', color: 'bucket-denim' },
    ],
  },
  {
    family: 'headwear_headphones',
    variants: [
      { key: 'headwear_headphones', color: 'phones-black' },
      { key: 'headwear_headphones_white', color: 'phones-white' },
      { key: 'headwear_headphones_red', color: 'phones-red' },
      { key: 'headwear_headphones_pink', color: 'phones-pink' },
      { key: 'headwear_headphones_blue', color: 'phones-blue' },
    ],
  },
  {
    family: 'headwear_crown',
    variants: [
      { key: 'headwear_crown', color: 'crown-ruby' },
      { key: 'headwear_crown_sapphire', color: 'crown-sapphire' },
      { key: 'headwear_crown_emerald', color: 'crown-emerald' },
      { key: 'headwear_crown_amethyst', color: 'crown-amethyst' },
      { key: 'headwear_crown_diamond', color: 'crown-diamond' },
    ],
  },
  {
    family: 'background_grid_studio',
    variants: [
      { key: 'background_grid_studio', color: 'studio-blue' },
      ...['mint', 'lavender', 'rose', 'peach', 'grey'].map((color) => ({
        key: `background_grid_studio_${color}`,
        color: `studio-${color}`,
      })),
    ],
  },
  {
    family: 'outfit_tshirt_jeans',
    variants: [
      ...JEANS_COLORS.map((color) => ({
        key: `outfit_tshirt_${color}_jeans`,
        color: `jeans-${color.replace('_', '-')}`,
      })),
      // Colorway mit dem Logo (Fledermaus mit Popcorn) auf dem Shirt
      { key: 'outfit_tshirt_logo_blue_jeans', color: 'tshirt-logo' },
    ],
  },
  {
    family: 'outfit_dress',
    variants: ['red', 'black', 'blue', 'pink'].map((color) => ({
      key: `outfit_dress_${color}`,
      color: `dress-${color}`,
    })),
  },
  {
    family: 'outfit_sweater_jeans',
    variants: JEANS_COLORS.map((color) => ({
      key: `outfit_sweater_${color}_jeans`,
      color: `jeans-${color.replace('_', '-')}`,
    })),
  },
  {
    family: 'outfit_suit',
    variants: ['navy', 'white', 'black'].map((color) => ({
      key: `outfit_suit_${color}`,
      color: `suit-${color}`,
    })),
  },
  ...(
    [
      ['boot', ['wheat', 'black']],
      ['loafer', ['brown', 'black']],
      ['slip_on', ['checker_black', 'checker_pink', 'black', 'white']],
    ] as const
  ).map(([model, colors]) => ({
    family: `shoes_${model}`,
    variants: colors.map((color) => ({
      key: `shoes_${model}_${color}`,
      color: `${model}-${color}`.replaceAll('_', '-'),
    })),
  })),
  // Kleidung und Schuhe in nur einer Farbe: Der Farbkreis zeigt sie trotzdem, wählen lässt sich nichts anderes
  { family: 'outfit_bee', variants: [{ key: 'outfit_bee', color: 'bee' }] },
  { family: 'shoes_fluffy', variants: [{ key: 'shoes_fluffy', color: 'fluffy' }] },
  {
    family: 'shoes_trainer',
    variants: [
      { key: 'shoes_trainer_white', color: 'trainer-white' },
      { key: 'shoes_trainer_black', color: 'trainer-black' },
    ],
  },
  { family: 'shoes_canvas', variants: [{ key: 'shoes_canvas_black', color: 'canvas-black' }] },
]

/** Familie eines Teils, oder `null` für Teile ohne Farbvarianten */
export function variantFamily(key: string | undefined): VariantFamily | null {
  return (
    VARIANT_FAMILIES.find((family) => family.variants.some((variant) => variant.key === key)) ??
    null
  )
}

/** Vorschlag für den ersten Avatar nach der Vorlage des Teams, nur aus dem Starter-Set */
export const DEFAULT_PARTS = {
  BACKGROUND: 'background_grid_studio',
  BODY: 'body_base',
  FACE: 'eyes_annoyed',
  NOSE: 'nose_arch',
  EYEBROWS: 'brows_block',
  MOUTH: 'mouth_wavy',
  SHOES: 'shoes_trainer_white',
  OUTFIT: 'outfit_tshirt_logo_blue_jeans',
  HAIR_FRONT: 'hair_messy',
} as const satisfies AvatarParts

/** Alles, was gespeichert wird: Teile, Haut-, Haar- und Augenfarbe und die Stufen des Gesichts */
export interface AvatarDraft {
  parts: AvatarParts
  skinTone: SkinTone
  hairColor: HairColor
  eyeColor: EyeColor
  face: FaceSettings
}

/** Entwurf aus einem gespeicherten Avatar, ohne Avatar der Vorschlag für den ersten */
export function draftOf(avatar: Avatar | null): AvatarDraft {
  return {
    parts: avatar ? { ...avatar.parts } : { ...DEFAULT_PARTS },
    skinTone: avatar?.skinTone ?? DEFAULT_SKIN_TONE,
    hairColor: avatar?.hairColor ?? DEFAULT_HAIR_COLOR,
    eyeColor: avatar?.eyeColor ?? DEFAULT_EYE_COLOR,
    face: avatar ? faceOf(avatar.face) : { ...SUGGESTED_FACE },
  }
}

/** Ob es für ein Teil schon eine Grafik gibt: als SVG, als Bild der App oder hochgeladen */
export function hasArtwork(category: CosmeticCategory, key: string): boolean {
  return (SVG_PARTS[category]?.includes(key) ?? false) || imageOf(key) !== null
}

/** Gewählter Hintergrund, wenn es ihn gibt, sonst der Standard (Studio mit Raster) */
export function backgroundPart(parts: AvatarParts): string {
  const key = parts.BACKGROUND
  return key !== undefined && hasArtwork('BACKGROUND', key) ? key : DEFAULT_PARTS.BACKGROUND
}

/** Gewähltes Teil einer Ebene, wenn es dafür eine Grafik gibt, sonst `null` */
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
 * Zieht ein gespeichertes Outfit an: Haare, Kleidung, Schuhe und Zubehör kommen aus dem Outfit, freiwillige
 * Ebenen ohne Teil im Outfit werden „Ohne“, die Haarfarbe wechselt mit. Teile, die es nicht mehr gibt oder die
 * gesperrt sind, fallen weg; nur bei der Kleidung (Pflicht) bleibt dann die bisherige Wahl. Eine fehlende
 * Frisur macht den Avatar kahl, weil die Frisur seit der Glatze freiwillig ist.
 */
export function wearLook(
  cosmetics: Cosmetic[],
  current: AvatarDraft,
  look: AvatarLook,
): AvatarDraft {
  const usable = (category: CosmeticCategory, key: string | undefined): key is string =>
    key !== undefined &&
    (current.parts[category] === key ||
      cosmetics.some((item) => item.key === key && item.category === category && item.unlocked))
  const parts = Object.fromEntries(
    LAYERS.flatMap((category) => {
      if (!WEARABLE_CATEGORIES.includes(category)) {
        const kept = current.parts[category]
        return kept ? [[category, kept]] : []
      }
      const key = look.parts[category]
      if (usable(category, key)) {
        return [[category, key]]
      }
      // Pflichtebenen (im Outfit nur die Kleidung): Fehlt das Teil, bleibt die bisherige Wahl
      const fallback = REQUIRED_CATEGORIES.includes(category) ? current.parts[category] : undefined
      return fallback ? [[category, fallback]] : []
    }),
  ) as AvatarParts
  return {
    ...current,
    parts: withoutBlockedHairBack(cosmetics, parts),
    hairColor: look.hairColor,
  }
}

/** Ob der Entwurf genau dieses Outfit trägt */
export function wearsLook(draft: AvatarDraft, look: AvatarLook): boolean {
  return (
    draft.hairColor === look.hairColor &&
    WEARABLE_CATEGORIES.every((category) => draft.parts[category] === look.parts[category])
  )
}

/**
 * „Zufällig“ würfelt die Teile neu: jede Ebene aus den freigeschalteten Teilen (freiwillige Ebenen auch „Ohne“),
 * dazu Haut-, Haar- und Augenfarbe. Größe, Höhe und Abstand von Augen, Brauen, Nase, Mund und Brille bleiben.
 * Nur Teile mit Grafik, damit nichts Unsichtbares gewählt wird; Ebenen ohne solche Teile bleiben, wie sie sind.
 */
export function randomDraft(
  cosmetics: Cosmetic[],
  current: AvatarDraft,
  random: () => number = Math.random,
): AvatarDraft {
  const pick = <T>(items: readonly T[]): T | undefined => items[Math.floor(random() * items.length)]
  const entries = LAYERS.flatMap((category): [CosmeticCategory, string | undefined][] => {
    const unlocked = cosmetics.filter((item) => item.category === category && item.unlocked)
    if (unlocked.length === 0) {
      return [[category, current.parts[category]]]
    }
    // Teile ohne Grafik zeigt der Editor nicht, also würfelt sie auch „Zufällig“ nicht
    const pool = unlocked.filter((item) => hasArtwork(category, item.key)).map((item) => item.key)
    if (pool.length === 0) {
      return [[category, current.parts[category]]]
    }
    return [
      [category, REQUIRED_CATEGORIES.includes(category) ? pick(pool) : pick([...pool, undefined])],
    ]
  })
  const parts = Object.fromEntries(
    entries.filter((entry): entry is [CosmeticCategory, string] => entry[1] !== undefined),
  ) as AvatarParts
  return {
    parts: withoutBlockedHairBack(cosmetics, parts),
    skinTone: pick(SKIN_TONES) ?? current.skinTone,
    hairColor: pick(HAIR_COLORS) ?? current.hairColor,
    eyeColor: pick(EYE_COLORS) ?? current.eyeColor,
    // Größen, Höhen und Abstände bleiben, wie man sie eingestellt hat
    face: { ...current.face },
  }
}

/** Gleiche Auswahl, auch wenn die Reihenfolge der Kategorien abweicht */
export function sameParts(a: AvatarParts, b: AvatarParts): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<CosmeticCategory>
  return [...keys].every((key) => a[key] === b[key])
}

/** Gleicher Entwurf: Teile, Farben und alle Stufen des Gesichts */
export function sameDraft(a: AvatarDraft, b: AvatarDraft): boolean {
  return (
    sameParts(a.parts, b.parts) &&
    a.skinTone === b.skinTone &&
    a.hairColor === b.hairColor &&
    a.eyeColor === b.eyeColor &&
    FACE_SETTINGS.every((setting) => a.face[setting] === b.face[setting])
  )
}
