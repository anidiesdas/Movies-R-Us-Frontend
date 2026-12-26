import { describe, expect, it } from 'vitest'

import { locale, LOCALE_STORAGE_KEY } from '@/i18n'
import { de } from '@/i18n/de'
import { en } from '@/i18n/en'
import { THEME_STORAGE_KEY } from '@/stores/settings'
import { createHarness, settle, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openSettings() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, '/settings')
  return { harness, wrapper }
}

describe('SettingsView', () => {
  it('zeigt Design und Sprache als Radiogruppen mit Namen und der aktuellen Wahl', async () => {
    const { wrapper } = await openSettings()

    expect(wrapper.get('main h1').text()).toBe(de.settings.title)
    const groups = wrapper.findAll('[role="radiogroup"]')
    expect(groups).toHaveLength(2)
    for (const group of groups) {
      const label = document.getElementById(group.attributes('aria-labelledby') ?? '')
      expect(label?.textContent).toMatch(/\S/)
    }
    // Ohne gespeicherte Wahl ist die App dunkel und deutsch
    expect(wrapper.get<HTMLInputElement>('#theme-dark').element.checked).toBe(true)
    expect(wrapper.get<HTMLInputElement>('#language-de').element.checked).toBe(true)
    expect(wrapper.get('label[for="theme-light"]').text()).toBe(de.theme.light)
    expect(wrapper.get('label[for="theme-system"]').text()).toBe(de.theme.system)
    wrapper.unmount()
  })

  it('stellt das helle Design ein und merkt es sich auf dem Gerät', async () => {
    const { wrapper } = await openSettings()

    await wrapper.get('#theme-light').setValue(true)
    await settle()

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(wrapper.get('label[for="theme-light"]').classes()).toContain(
      'settings-view__theme--active',
    )

    await wrapper.get('#theme-dark').setValue(true)
    await settle()
    expect(document.documentElement.dataset.theme).toBe('dark')
    wrapper.unmount()
  })

  it('stellt die ganze Seite auf Englisch um, mit lang-Attribut, und wieder zurück', async () => {
    const { wrapper } = await openSettings()

    await wrapper.get('#language-en').setValue(true)
    await settle()

    expect(locale.value).toBe('en')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(wrapper.get('main h1').text()).toBe(en.settings.title)
    expect(wrapper.text()).toContain(en.settings.languageText)
    expect(wrapper.get('label[for="language-de"]').attributes('lang')).toBe('de')

    await wrapper.get('#language-de').setValue(true)
    await settle()
    expect(wrapper.get('main h1').text()).toBe(de.settings.title)
    expect(document.documentElement.lang).toBe('de')
    wrapper.unmount()
  })

  it('führt Gäste zur Anmeldung', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/settings')

    expect(harness.router.currentRoute.value.path).toBe('/login')
    expect(harness.router.currentRoute.value.query.redirect).toBe('/settings')
    wrapper.unmount()
  })
})
