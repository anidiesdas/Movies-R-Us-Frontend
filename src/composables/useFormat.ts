/** Länder, die im Profil zur Auswahl stehen (ISO 3166-1); TMDB kennt für sie Streaming-Anbieter */
export const COUNTRIES = [
  'DE',
  'AT',
  'CH',
  'NL',
  'BE',
  'LU',
  'FR',
  'IT',
  'ES',
  'PT',
  'GB',
  'IE',
  'DK',
  'SE',
  'NO',
  'FI',
  'PL',
  'CZ',
  'US',
  'CA',
  'AU',
  'JP',
] as const

const regionNames = new Intl.DisplayNames(['de'], { type: 'region' })
const dateFormat = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** Name eines Landes auf Deutsch, z. B. `DE` → „Deutschland“ */
export function countryName(code: string): string {
  return regionNames.of(code) ?? code
}

/** Datum lang auf Deutsch, z. B. „17. Dezember 2026“ */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso))
}

/** Laufzeit als „2 Std. 49 Min.“ */
export function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) {
    return `${String(rest)} Min.`
  }
  return rest === 0 ? `${String(hours)} Std.` : `${String(hours)} Std. ${String(rest)} Min.`
}

/** Initialen für Avatare, z. B. „Ani Kira“ → „AK“ */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : [name.trim()]
  return letters
    .map((part) => part?.charAt(0) ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
