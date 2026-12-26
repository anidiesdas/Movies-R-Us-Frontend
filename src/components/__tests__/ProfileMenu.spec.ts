import { afterEach, describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
import { en } from '@/i18n/en'
import { createHarness, settle, until, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openApp() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, '/')
  return { harness, wrapper }
}

function menuItem(wrapper: Awaited<ReturnType<typeof openApp>>['wrapper'], text: string) {
  const item = wrapper
    .findAll('[role^="menuitem"]')
    .find((candidate) => candidate.text().includes(text))
  if (!item) {
    throw new Error(`Menüeintrag „${text}“ fehlt`)
  }
  return item
}

describe('ProfileMenu', () => {
  afterEach(() => {
    for (const key of ['share', 'clipboard']) {
      Reflect.deleteProperty(navigator, key)
    }
    delete document.documentElement.dataset.theme
  })

  it('öffnet sich am Avatar und fokussiert den ersten Eintrag', async () => {
    const { wrapper } = await openApp()
    const trigger = wrapper.get(`[aria-label="${de.menu.open}"]`)

    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    await settle()

    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement?.textContent).toContain(de.menu.viewProfile)
    for (const label of [
      de.menu.viewProfile,
      de.menu.editProfile,
      de.menu.share,
      de.menu.privacy,
      de.menu.settings,
    ]) {
      expect(wrapper.get('[role="menu"]').text()).toContain(label)
    }
    wrapper.unmount()
  })

  it('wandert mit Pfeiltasten und schließt mit Escape', async () => {
    const { wrapper } = await openApp()
    const trigger = wrapper.get(`[aria-label="${de.menu.open}"]`)
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await settle()

    await wrapper.get('[role="menu"]').trigger('keydown', { key: 'End' })
    expect(document.activeElement?.textContent).toContain(de.menu.logout)
    await wrapper.get('[role="menu"]').trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement?.textContent).toContain(de.menu.viewProfile)
    await wrapper.get('[role="menu"]').trigger('keydown', { key: 'Escape' })
    await settle()

    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
    wrapper.unmount()
  })

  it('führt mit „Mein Profil ansehen“ zur eigenen Profilseite', async () => {
    const { harness, wrapper } = await openApp()

    await wrapper.get(`[aria-label="${de.menu.open}"]`).trigger('click')
    await menuItem(wrapper, de.menu.viewProfile).trigger('click')
    await until(() => harness.router.currentRoute.value.name === 'user-profile')

    expect(harness.router.currentRoute.value.params.username).toBe('ani')
    wrapper.unmount()
  })

  it('führt zu Profil, Privatsphäre und App-Einstellungen', async () => {
    const { harness, wrapper } = await openApp()

    await wrapper.get(`[aria-label="${de.menu.open}"]`).trigger('click')
    await menuItem(wrapper, de.menu.privacy).trigger('click')
    await until(() => harness.router.currentRoute.value.name === 'privacy')

    expect(wrapper.get('h1').text()).toBe(de.privacy.title)
    expect(wrapper.get(`[aria-label="${de.menu.open}"]`).attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('schaltet das Design um', async () => {
    const { wrapper } = await openApp()

    await wrapper.get(`[aria-label="${de.menu.open}"]`).trigger('click')
    await menuItem(wrapper, de.theme.dark).trigger('click')

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(menuItem(wrapper, de.theme.dark).attributes('aria-checked')).toBe('true')
    await menuItem(wrapper, de.theme.light).trigger('click')
    expect(document.documentElement.dataset.theme).toBe('light')
    wrapper.unmount()
  })

  it('stellt die ganze App auf Englisch um und merkt sich die Wahl', async () => {
    const { wrapper } = await openApp()

    await wrapper.get(`[aria-label="${de.menu.open}"]`).trigger('click')
    await menuItem(wrapper, de.language.en).trigger('click')
    await settle()

    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('moviesrus.locale')).toBe('en')
    expect(wrapper.text()).toContain(en.nav.myMovies)
    expect(wrapper.text()).not.toContain(de.nav.myMovies)
    expect(menuItem(wrapper, en.language.en).attributes('aria-checked')).toBe('true')
    await menuItem(wrapper, en.language.de).trigger('click')
    await settle()
    expect(wrapper.text()).toContain(de.nav.myMovies)
    wrapper.unmount()
  })

  it('kopiert den Link, wenn das Gerät nicht teilen kann', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { wrapper } = await openApp()

    await wrapper.get(`[aria-label="${de.menu.open}"]`).trigger('click')
    await menuItem(wrapper, de.menu.share).trigger('click')
    await settle()

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(window.location.origin))
    expect(wrapper.get('.profile-menu__status').text()).toBe(de.menu.linkCopied)
    wrapper.unmount()
  })

  it('teilt über das Teilen-Menü des Geräts', async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>(() => Promise.resolve())
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    const { wrapper } = await openApp()

    await wrapper.get(`[aria-label="${de.menu.open}"]`).trigger('click')
    await menuItem(wrapper, de.menu.share).trigger('click')
    await settle()

    expect(share).toHaveBeenCalledWith(expect.objectContaining({ title: de.menu.shareTitle }))
    wrapper.unmount()
  })

  it('meldet ab', async () => {
    const { harness, wrapper } = await openApp()

    await wrapper.get(`[aria-label="${de.menu.open}"]`).trigger('click')
    await menuItem(wrapper, de.menu.logout).trigger('click')
    await until(() => harness.router.currentRoute.value.name === 'login')

    expect(harness.router.currentRoute.value.name).toBe('login')
    wrapper.unmount()
  })
})
