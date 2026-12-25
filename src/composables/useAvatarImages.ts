import { shallowRef } from 'vue'

import type { CosmeticCategory } from '@/api/types'

/** Bilder nach Dateiname mit `_` statt `-`, z. B. `body_3` für `body-3.webp` */
function byName(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => [
      (path.split('/').pop() ?? '').replace('.webp', '').replace(/-/g, '_'),
      url,
    ]),
  )
}

/** Hintergründe als Bild (432 × 576), z. B. `background_studio_cream` */
export const BACKGROUNDS = byName(
  import.meta.glob<string>('@/assets/avatar/background/*.webp', { eager: true, import: 'default' }),
)
/** Figur, je Hautfarbe ein Bild (432 × 576), z. B. `body_3` */
export const BODIES = byName(
  import.meta.glob<string>('@/assets/avatar/body/*.webp', { eager: true, import: 'default' }),
)
/** Augen mit Brauen (512 × 512, beide Augen in einem Bild), z. B. `eyes_dot` */
export const FACES = byName(
  import.meta.glob<string>('@/assets/avatar/face/*.webp', { eager: true, import: 'default' }),
)
/** Nasen je Hautfarbe (256 × 256, Nase in der Mitte), z. B. `nose_round_3` */
export const NOSES = byName(
  import.meta.glob<string>('@/assets/avatar/nose/*.webp', { eager: true, import: 'default' }),
)
/** Münder (512 × 512, Mund in der Mitte), z. B. `mouth_smile` */
export const MOUTHS = byName(
  import.meta.glob<string>('@/assets/avatar/mouth/*.webp', { eager: true, import: 'default' }),
)
/** Schuhe, passend auf die Figur (432 × 576), z. B. `shoes_sneaker_black` */
export const SHOES = byName(
  import.meta.glob<string>('@/assets/avatar/shoes/*.webp', { eager: true, import: 'default' }),
)
/** Frisuren, passend auf den Kopf der Figur (432 × 576), z. B. `hair_quiff_red` */
export const HAIRS = byName(
  import.meta.glob<string>('@/assets/avatar/hair/*.webp', { eager: true, import: 'default' }),
)
/** Haare hinten, liegen hinter der Figur (432 × 576), z. B. `hair_back_long_red` */
export const HAIR_BACKS = byName(
  import.meta.glob<string>('@/assets/avatar/hair-back/*.webp', { eager: true, import: 'default' }),
)
/** Kleidung, passend auf die Figur (432 × 576), z. B. `outfit_sweater_blue_jeans` */
export const OUTFITS = byName(
  import.meta.glob<string>('@/assets/avatar/outfit/*.webp', { eager: true, import: 'default' }),
)

/**
 * Bild eines Teils für die Auswahl: Größe des Bildes und Ausschnitt, in dem das Teil liegt, damit es
 * ohne Figur groß zu sehen ist.
 */
export interface PartImage {
  href: string
  width: number
  height: number
  viewBox: string
}

const FIGURE = { width: 432, height: 576 }
const SQUARE = { width: 512, height: 512 }
const NOSE = { width: 256, height: 256 }
const SOURCES: Partial<
  Record<CosmeticCategory, { images: Record<string, string>; size: typeof FIGURE; viewBox: string }>
> = {
  BACKGROUND: { images: BACKGROUNDS, size: FIGURE, viewBox: '0 0 432 576' },
  BODY: { images: BODIES, size: FIGURE, viewBox: '56 50 320 500' },
  FACE: { images: FACES, size: SQUARE, viewBox: '66 56 380 380' },
  NOSE: { images: NOSES, size: NOSE, viewBox: '-16 -16 288 288' },
  MOUTH: { images: MOUTHS, size: SQUARE, viewBox: '96 127 320 320' },
  SHOES: { images: SHOES, size: FIGURE, viewBox: '146 409 140 140' },
  OUTFIT: { images: OUTFITS, size: FIGURE, viewBox: '85 223 260 260' },
  HAIR_FRONT: { images: HAIRS, size: FIGURE, viewBox: '101 -2 230 230' },
  HAIR_BACK: { images: HAIR_BACKS, size: FIGURE, viewBox: '-14 60 460 460' },
}

/**
 * Bild eines Teils ohne Figur, oder `null` für Teile, die als SVG gezeichnet werden oder noch fehlen.
 * Nasen erscheinen in der Hautfarbe `tone` der gewählten Figur.
 */
export function partImage(category: CosmeticCategory, key: string, tone = 3): PartImage | null {
  const uploaded = uploadedImages.value[key]
  if (uploaded) {
    return { href: uploaded, ...FIGURE, viewBox: UPLOAD_VIEWBOX[category] ?? '0 0 432 576' }
  }
  const source = SOURCES[category]
  const href = source?.images[category === 'NOSE' ? `${key}_${String(tone)}` : key]
  return source && href ? { href, ...source.size, viewBox: source.viewBox } : null
}

/**
 * In der Verwaltung hochgeladene Bilder je Teil, z. B. `{ hair_curly: 'https://…/image?v=…' }`. Sie
 * passen wie Körper und Kleidung genau auf die Figur (432 × 576) und gehen den Bildern der App vor.
 * Der Avatar-Store setzt sie, sobald er die Teile geladen hat.
 */
export const uploadedImages = shallowRef<Record<string, string>>({})

export function setUploadedImages(images: Record<string, string>): void {
  uploadedImages.value = images
}

/** Ausschnitt eines hochgeladenen Bildes in der Auswahl: Kopf-Teile am Kopf, sonst wie die App */
const HEAD = '106 40 220 240'
const UPLOAD_VIEWBOX: Partial<Record<CosmeticCategory, string>> = {
  BODY: SOURCES.BODY?.viewBox,
  SHOES: SOURCES.SHOES?.viewBox,
  OUTFIT: SOURCES.OUTFIT?.viewBox,
  FACE: HEAD,
  NOSE: HEAD,
  MOUTH: HEAD,
  HAIR_BACK: HEAD,
  HAIR_FRONT: HEAD,
  FACE_ACCESSORY: HEAD,
  HEADWEAR: HEAD,
}
