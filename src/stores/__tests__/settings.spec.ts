import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { THEME_STORAGE_KEY, useSettingsStore } from '../settings'

describe('Einstellungs-Store', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    setActivePinia(createPinia())
  })

  it('folgt ohne gespeicherte Wahl dem System', () => {
    const settings = useSettingsStore()

    settings.init()

    expect(settings.theme).toBe('system')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('setzt das dunkle Design und merkt es sich', () => {
    const settings = useSettingsStore()

    settings.setTheme('dark')

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('übernimmt die gespeicherte Wahl beim Start', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    const settings = useSettingsStore()

    settings.init()

    expect(settings.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('ignoriert unbekannte Werte', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'neon')

    expect(useSettingsStore().theme).toBe('system')
  })
})
