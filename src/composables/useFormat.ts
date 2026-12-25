import { intlLocale, locale, t } from '@/i18n'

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

const DAY_MS = 86_400_000

/** Formate je Sprache, einmal erzeugt; `Intl` ist teuer */
const formatters = new Map<
  string,
  { region: Intl.DisplayNames; date: Intl.DateTimeFormat; time: Intl.DateTimeFormat }
>()

function current() {
  const tag = intlLocale()
  let entry = formatters.get(tag)
  if (!entry) {
    entry = {
      region: new Intl.DisplayNames([tag], { type: 'region' }),
      // Zweistellig: deutsch `17.12.2026`, britisches Englisch `17/12/2026`
      date: new Intl.DateTimeFormat(tag, { day: '2-digit', month: '2-digit', year: 'numeric' }),
      time: new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }),
    }
    formatters.set(tag, entry)
  }
  return entry
}

/** Name eines Landes in der aktuellen Sprache, z. B. `DE` → „Deutschland“ bzw. „Germany“ */
export function countryName(code: string): string {
  return current().region.of(code) ?? code
}

/** Sortiert Texte nach den Regeln der aktuellen Sprache (Umlaute an der richtigen Stelle) */
export function compareText(a: string, b: string): number {
  return a.localeCompare(b, intlLocale())
}

/** Datum eines Zeitpunkts, z. B. „17.12.2026“ bzw. „17/12/2026“ */
export function formatDate(iso: string): string {
  return current().date.format(new Date(iso))
}

/** Kalendertag (`2026-12-17`) als Ortszeit gelesen, damit er nicht auf den Vortag rutscht */
export function parseDay(day: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year ?? 0, (month ?? 1) - 1, date ?? 1)
}

/** Kalendertag ohne Uhrzeit, z. B. „17.12.2026“ bzw. „17/12/2026“ */
export function formatDay(day: string): string {
  return current().date.format(parseDay(day))
}

/** Datum mit Uhrzeit, z. B. „17.12.2026 um 20:15 Uhr“ bzw. „17/12/2026 at 20:15“ */
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return t.format.dateTime(current().date.format(date), current().time.format(date))
}

/** Trennzeichen beim Eintippen eines Datums: deutsch Punkt, englisch Schrägstrich */
export function daySeparator(): string {
  return locale.value === 'en' ? '/' : '.'
}

/** Kalendertag zum Bearbeiten, z. B. `2026-12-07` → „07.12.2026“ bzw. „07/12/2026“ */
export function dayToInput(day: string): string {
  const [year, month, date] = day.split('-')
  return year && month && date ? [date, month, year].join(daySeparator()) : ''
}

/**
 * Liest ein eingetipptes Datum (Tag, Monat, Jahr; Punkt, Schrägstrich oder Bindestrich) und
 * liefert den Kalendertag `2026-12-07` oder `null`, wenn es den Tag nicht gibt (z. B. 31.02.).
 */
export function inputToDay(text: string): string | null {
  const match = /^\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})\s*$/.exec(text)
  if (!match) {
    return null
  }
  const [date, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const parsed = new Date(year, month - 1, date)
  const valid =
    parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === date
  return valid ? toDay(parsed) : null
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

/** Laufzeit als „2 Std. 49 Min.“ bzw. „2 h 49 min“ */
export function formatRuntime(minutes: number): string {
  return t.format.runtime(Math.floor(minutes / 60), minutes % 60)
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
