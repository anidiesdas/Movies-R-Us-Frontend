import { ref } from 'vue'
import { defineStore } from 'pinia'

/** Wahl im Menü: fest hell, fest dunkel oder wie das Betriebssystem */
export type ThemePreference = 'light' | 'dark' | 'system'

export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system']

/** Schlüssel im localStorage; index.html liest ihn vor dem ersten Zeichnen ebenfalls */
export const THEME_STORAGE_KEY = 'moviesrus.theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function isPreference(value: string | null): value is ThemePreference {
  return value !== null && (THEME_PREFERENCES as readonly string[]).includes(value)
}

/** Ohne gespeicherte Wahl ist die App dunkel */
export const DEFAULT_THEME: ThemePreference = 'dark'

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return isPreference(saved) ? saved : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

function systemIsDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
}

/** Setzt `data-theme` an <html>; die Tokens in tokens.css hängen daran */
function applyTheme(preference: ThemePreference): void {
  const dark = preference === 'dark' || (preference === 'system' && systemIsDark())
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

/** Einstellungen, die nur dieses Gerät betreffen (nicht im Backend gespeichert) */
export const useSettingsStore = defineStore('settings', () => {
  const theme = ref<ThemePreference>(readPreference())

  function setTheme(preference: ThemePreference): void {
    theme.value = preference
    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference)
    } catch {
      // Privater Modus ohne Speicher: gilt dann nur bis zum Neuladen
    }
    applyTheme(preference)
  }

  /** Übernimmt die gespeicherte Wahl und folgt bei „System“ einem Wechsel des Betriebssystems */
  function init(): void {
    applyTheme(theme.value)
    if (typeof window.matchMedia === 'function') {
      window.matchMedia(DARK_QUERY).addEventListener('change', () => {
        if (theme.value === 'system') {
          applyTheme('system')
        }
      })
    }
  }

  return { theme, setTheme, init }
})
