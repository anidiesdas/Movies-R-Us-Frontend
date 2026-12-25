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

const dateTimeFormat = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const DAY_MS = 86_400_000

/** Name eines Landes auf Deutsch, z. B. `DE` → „Deutschland“ */
export function countryName(code: string): string {
  return regionNames.of(code) ?? code
}

/** Datum lang auf Deutsch, z. B. „17. Dezember 2026“ */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso))
}

/**
 * Kalendertag ohne Uhrzeit (`2026-12-17`) lang auf Deutsch. Der Tag wird als Ortszeit gelesen,
 * damit er nicht durch die Zeitzone auf den Vortag rutscht.
 */
export function formatDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return dateFormat.format(new Date(year ?? 0, (month ?? 1) - 1, date ?? 1))
}

/** Datum mit Uhrzeit, z. B. „17. Dezember 2026 um 20:15 Uhr“ */
export function formatDateTime(iso: string): string {
  return `${dateTimeFormat.format(new Date(iso))} Uhr`
}

/** Ganze Tage seit einem Zeitpunkt, nie negativ (z. B. für „Seit 42 Tagen dabei“) */
export function daysSince(iso: string, now: Date = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / DAY_MS))
}

/** Kalendertag des Geräts für `<input type="date">` und das Backend, z. B. „2026-12-17“ */
export function toDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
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
