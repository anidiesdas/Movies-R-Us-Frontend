import { t } from '@/i18n'

/** Wie im Backend: WebP oder PNG, höchstens 2 MB */
export const IMAGE_ACCEPT = 'image/webp,image/png'
const IMAGE_TYPES = IMAGE_ACCEPT.split(',')
const MAX_IMAGE_BYTES = 2 * 1024 * 1024

/** Ergebnis einer Auswahl: eine passende Datei, ein Fehlertext oder nichts (Auswahl abgebrochen) */
export interface PickedImage {
  file: File | null
  error: string | null
}

/** Liest die gewählte Bilddatei eines Dateifelds, prüft sie und leert das Feld für die nächste Wahl */
export function pickImage(event: Event): PickedImage {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  input.value = ''
  if (file && !IMAGE_TYPES.includes(file.type)) {
    return { file: null, error: t.admin.cosmetics.wrongType }
  }
  if (file && file.size > MAX_IMAGE_BYTES) {
    return { file: null, error: t.admin.cosmetics.tooLarge }
  }
  return { file, error: null }
}
