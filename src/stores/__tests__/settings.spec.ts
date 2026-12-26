import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { THEME_STORAGE_KEY, useSettingsStore } from '../settings'

describe('Einstellungs-Store', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    setActivePinia(createPinia())
  })

  it('ist ohne gespeicherte Wahl dunkel', () => {
    const settings = useSettingsStore()

    settings.init()

    expect(settings.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('setzt das helle Design und merkt es sich', () => {
    const settings = useSettingsStore()

    settings.setTheme('light')

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('folgt bei „Wie das System“ dem Betriebssystem', () => {
    const settings = useSettingsStore()

    settings.setTheme('system')

    // In der Testumgebung meldet das System kein dunkles Design
    expect(document.documentElement.dataset.theme).toBe('light')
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

    expect(useSettingsStore().theme).toBe('dark')
  })
})
