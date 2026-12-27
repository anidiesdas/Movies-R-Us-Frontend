import { shallowRef } from 'vue'

import type { CosmeticCategory, CosmeticPlacement } from '@/api/types'

/** Bilder nach Dateiname mit `_` statt `-`, z. B. `body_base` für `body/body-base.webp` */
function byName(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => [
      (path.split('/').pop() ?? '').replace('.webp', '').replace(/-/g, '_'),
      url,
    ]),
  )
}

/**
 * Bilder der App je Teil, ein Ordner je Ebene unter `src/assets/avatar/`. Jedes Bild liegt auf derselben
 * Leinwand im Format 3:4 (vom Team 864 × 1152 geliefert), damit alle Teile ohne Verschieben genau auf die
 * Figur passen. Teile, die die App färbt (Körper, Nase, Haare), sind weiß gefüllt mit schwarzen Linien.
 */
export const APP_IMAGES = byName(
  import.meta.glob<string>('@/assets/avatar/**/*.webp', { eager: true, import: 'default' }),
)

/** Größe der Leinwand in der Zeichnung; Hintergründe, Rahmen und Status-Bubble nutzen dasselbe Raster */
export const CANVAS = { width: 432, height: 576 }

/**
 * In der Verwaltung hochgeladene Bilder je Teil, z. B. `{ hair_curly: 'https://…/image?v=…' }`. Sie
 * liegen auf derselben Leinwand wie die Bilder der App und gehen ihnen vor. Der Avatar-Store setzt sie,
 * sobald er die Teile geladen hat.
 */
export const uploadedImages = shallowRef<Record<string, string>>({})

export function setUploadedImages(images: Record<string, string>): void {
  uploadedImages.value = images
}

/** Wie gezeichnet: keine Verschiebung, volle Größe */
export const AS_DRAWN: CosmeticPlacement = { height: 0, size: 100, spacing: 0 }

/**
 * Ebenen, die sich in der Verwaltung feinjustieren lassen: das Gesicht mit Reglern, Haare und Kopfbedeckungen
 * ohne; der Abstand zählt nur bei zwei Hälften
 */
export const PLACEABLE: CosmeticCategory[] = [
  'FACE',
  'EYEBROWS',
  'NOSE',
  'MOUTH',
  'FACE_ACCESSORY',
  'HAIR_FRONT',
  'HAIR_BACK',
  'HEADWEAR',
]
export const WITH_SPACING: CosmeticCategory[] = ['FACE', 'EYEBROWS']

/**
 * Feinjustierung je Teil aus der Verwaltung, z. B. `{ eyes_happy: { height: 8, size: 100, spacing: 0 } }`.
 * Sie legt fest, wo Stufe 2 der Regler liegt; die anderen Stufen wandern mit. Der Avatar-Store setzt sie
 * zusammen mit den hochgeladenen Bildern.
 */
export const placements = shallowRef<Record<string, CosmeticPlacement>>({})

export function setPlacements(next: Record<string, CosmeticPlacement>): void {
  placements.value = next
}

export function placementOf(key: string | undefined): CosmeticPlacement {
  return (key === undefined ? undefined : placements.value[key]) ?? AS_DRAWN
}

/** Bild eines Teils: hochgeladen oder aus der App, sonst `null` */
export function imageOf(key: string | undefined): string | null {
  if (key === undefined) {
    return null
  }
  return uploadedImages.value[key] ?? APP_IMAGES[key] ?? null
}

/**
 * Ebene eines Teils, die die App mit der Hautfarbe färbt, z. B. die Lider von „Verschlafen“ oder die Hand, die
 * einen Gegenstand hält: ein Bild `<schlüssel>-skin.webp` neben dem Teil, weiß (Hände) oder grau (Lider, damit
 * der Ton etwas dunkler als die Haut wird).
 * Ersetzt die Verwaltung das Teil durch ein eigenes Bild, entfällt sie.
 */
export function skinImageOf(key: string | undefined): string | null {
  if (key === undefined || uploadedImages.value[key]) {
    return null
  }
  return APP_IMAGES[`${key}_skin`] ?? null
}

/**
 * Iris eines Augenpaars, die die App mit der Augenfarbe färbt: ein Bild `<schlüssel>-iris.webp` neben dem
 * Teil, weiß und im Schatten des Lids grau. Wie bei `skinImageOf` entfällt sie bei hochgeladenen Bildern.
 */
export function irisImageOf(key: string | undefined): string | null {
  if (key === undefined || uploadedImages.value[key]) {
    return null
  }
  return APP_IMAGES[`${key}_iris`] ?? null
}

/**
 * Glanzlichter einer Frisur im Urban-Stil: ein Bild `<schlüssel>-highlight.webp` neben dem Teil, weiß mit
 * Deckkraft. Die App zeichnet es ungefärbt über die gefärbten Haare, denn Multiplizieren kann nichts heller
 * machen als die Haarfarbe. Wie bei `skinImageOf` entfällt es bei hochgeladenen Bildern.
 */
export function highlightImageOf(key: string | undefined): string | null {
  if (key === undefined || uploadedImages.value[key]) {
    return null
  }
  return APP_IMAGES[`${key}_highlight`] ?? null
}

/** Ausschnitt rund um den Kopf, auch für den kleinen Avatar in Menü und Tab-Leiste */
export const HEAD_VIEWBOX = '96 40 240 240'

/**
 * Ausschnitt je Ebene für die Auswahl im Editor, damit ein Teil ohne Figur groß zu sehen ist. Ebenen ohne
 * Eintrag zeigen die ganze Leinwand.
 */
export const PART_VIEWBOX: Partial<Record<CosmeticCategory, string>> = {
  HAIR_BACK: '16 0 400 400',
  BODY: '-20 50 472 472',
  FACE: '131 102 170 170',
  EYEBROWS: '151 70 130 130',
  NOSE: '181 160 70 70',
  MOUTH: '186 190 60 60',
  SHOES: '96 398 240 180',
  OUTFIT: '76 230 280 280',
  HAIR_FRONT: '16 0 400 400',
  FACE_ACCESSORY: '116 90 200 200',
  HEADWEAR: '76 -10 280 280',
}
/**
 * Ausschnitte einzelner Teile, deren Ebene keinen gemeinsamen hat: Gegenstände in der Hand und Haustiere liegen
 * an verschiedenen Stellen und sind verschieden groß
 */
export const PART_VIEWBOX_BY_KEY: Record<string, string> = {
  hand_phone: '234 289 161 161',
  hand_boombox: '61 297 165 165',
  hand_bubble_tea: '236 288 118 118',
  hand_skateboard: '38 289 251 251',
  hand_spray_can: '244 293 137 137',
  pet_bat_goggles: '282 43 140 140',
  pet_yeti_ball: '250 408 124 124',
  pet_yeti_angel: '32 221 121 121',
  pet_yeti_head: '163 4 105 105',
  pet_yeti_sitting: '41 397 128 128',
}
