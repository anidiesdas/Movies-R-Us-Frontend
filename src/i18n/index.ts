import { ref } from 'vue'

import { de } from './de'
import { en } from './en'
import type { Messages } from './messages'
import type { MilestoneType } from '@/api/types'

/** Sprachen der Oberfläche; Deutsch ist die Hauptsprache (CLAUDE.md) */
export type Locale = 'de' | 'en'

export const LOCALES: readonly Locale[] = ['de', 'en']

/** Schlüssel im localStorage; gilt nur auf diesem Gerät wie das Design */
export const LOCALE_STORAGE_KEY = 'moviesrus.locale'

const MESSAGES: Record<Locale, Messages> = { de, en }

/** Regeln für Zahlen und Datum: deutsch `17.12.2026`, britisches Englisch `17/12/2026` */
const INTL_LOCALES: Record<Locale, string> = { de: 'de-DE', en: 'en-GB' }

function isLocale(value: string | null): value is Locale {
  return value !== null && (LOCALES as readonly string[]).includes(value)
}

/** Gespeicherte Wahl, sonst die Sprache des Browsers, sonst Deutsch */
function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isLocale(saved)) {
      return saved
    }
  } catch {
    // Ohne Speicher zählt nur der Browser
  }
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('en')
    ? 'en'
    : 'de'
}

/** Aktuelle Sprache; Komponenten, die `t` lesen, zeichnen sich bei einem Wechsel neu */
export const locale = ref<Locale>(initialLocale())

function applyLocale(value: Locale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = value
  }
}
applyLocale(locale.value)

/** Wechselt die Sprache, merkt sie sich auf dem Gerät und setzt `lang` an `<html>` */
export function setLocale(value: Locale): void {
  locale.value = value
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, value)
  } catch {
    // Privater Modus: gilt bis zum Neuladen
  }
  applyLocale(value)
}

/** Locale für `Intl`, z. B. `de-DE` */
export function intlLocale(): string {
  return INTL_LOCALES[locale.value]
}

/**
 * Texte der aktuellen Sprache, z. B. `t.nav.home`. Jeder Zugriff liest `locale`, darum zeichnen
 * Templates nach einem Wechsel automatisch neu.
 */
export const t: Messages = new Proxy({} as Messages, {
  get: (_target, key) => MESSAGES[locale.value][key as keyof Messages],
})

/** Name in der aktuellen Sprache, z. B. eines Abzeichens oder Cosmetics aus der Verwaltung */
export function localName(item: { nameDe: string | null; nameEn: string | null }): string {
  const name = locale.value === 'en' ? item.nameEn : item.nameDe
  return name ?? item.nameDe ?? item.nameEn ?? ''
}

/**
 * Was man für einen Meilenstein tun muss: die Voraussetzung aus dem Google Sheet, sonst ein Text aus
 * Regel und Zielwert, z. B. „Level 5 erreicht“
 */
export function requirementText(milestone: {
  type: MilestoneType
  target: number
  descriptionDe: string | null
  descriptionEn: string | null
}): string {
  const description = locale.value === 'en' ? milestone.descriptionEn : milestone.descriptionDe
  return description ?? t.milestones.text(milestone.type, milestone.target)
}
