import { describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
import { REFRESH_TOKEN_KEY } from '@/stores/auth'

import App from '../App.vue'
import { createHarness, MOCK_EMAIL, settle, until, useMockServer, visit } from './harness'

vi.mock('node-vibrant/browser', () => ({
  Vibrant: { from: () => ({ getPalette: () => Promise.resolve({}) }) },
}))

useMockServer()

describe('App', () => {
  it('schickt Gäste zur Anmeldung und merkt sich das Ziel', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)

    await visit(harness.router, '/groups')

    expect(harness.router.currentRoute.value.name).toBe('login')
    expect(harness.router.currentRoute.value.query.redirect).toBe('/groups')
    expect(wrapper.find('nav').exists()).toBe(false)
    wrapper.unmount()
  })

  it('zeigt Gästen Startseite und Filmdetails ohne Anmeldung', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)

    await visit(harness.router, '/')
    await until(() => wrapper.text().includes(de.home.lists.trending))
    expect(harness.router.currentRoute.value.name).toBe('home')
    expect(wrapper.text()).toContain(de.home.guestGreeting)
    expect(wrapper.text()).toContain(de.nav.register)

    await visit(harness.router, '/movie/157336')
    await until(() => wrapper.text().includes('Interstellar'))
    expect(harness.router.currentRoute.value.name).toBe('movie')
    expect(wrapper.text()).toContain(de.movie.guestTitle)
    wrapper.unmount()
  })

  it('meldet an und führt zum gemerkten Ziel', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/login?redirect=/groups')

    await wrapper.get('input[type="email"]').setValue(MOCK_EMAIL)
    await wrapper.get('input[type="password"]').setValue('geheim-genug-123')
    await wrapper.get('form').trigger('submit')
    await until(() => wrapper.text().includes('Filmclub Lichtenberg'))

    expect(harness.router.currentRoute.value.name).toBe('groups')
    expect(wrapper.text()).toContain('Filmclub Lichtenberg')
    expect(wrapper.text()).toContain(de.footer.tmdb)
    wrapper.unmount()
  })

  it.each([
    '//evil.example',
    '/\\evil.example',
    'https://evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/ /evil.example',
  ])('führt nach dem Login mit redirect %s zur Startseite statt nach außen', async (redirect) => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, `/login?redirect=${encodeURIComponent(redirect)}`)

    await wrapper.get('input[type="email"]').setValue(MOCK_EMAIL)
    await wrapper.get('input[type="password"]').setValue('geheim-genug-123')
    await wrapper.get('form').trigger('submit')
    await until(() => harness.router.currentRoute.value.name === 'home')

    expect(harness.router.currentRoute.value.fullPath).toBe('/')
    wrapper.unmount()
  })

  it('zeigt Feldfehler bei der Registrierung', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/register')

    await wrapper.get('input[type="email"]').setValue(MOCK_EMAIL)
    await wrapper.get('input[type="password"]').setValue('lang-genug-123')
    await wrapper.get('form').trigger('submit')
    await settle()

    expect(wrapper.text()).toContain('Diese E-Mail ist schon registriert.')
    expect(harness.router.currentRoute.value.name).toBe('register')
    wrapper.unmount()
  })

  it('registriert ein neues Konto und startet das Onboarding', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/register')

    const values: Record<string, string> = {
      email: 'neu@example.org',
      'new-password': 'lang-genug-123',
      username: 'neu.ling',
      'given-name': 'Neu',
      'family-name': 'Ling',
      bday: '04.03.2001',
    }
    for (const [autocomplete, value] of Object.entries(values)) {
      await wrapper.get(`input[autocomplete="${autocomplete}"]`).setValue(value)
    }
    await wrapper.get('form').trigger('submit')
    // Registrieren, Profil, Fortschritt und Avatar laden nacheinander; auf langsamen CI-Rechnern
    // reicht eine feste Zahl von Runden nicht
    await until(() => harness.router.currentRoute.value.name === 'onboarding')

    expect(harness.router.currentRoute.value.name).toBe('onboarding')
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toMatch(/^mock-refresh-100-/)
    wrapper.unmount()
  })

  it('zeigt bei der Registrierung, ob der Nutzername frei ist', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/register')
    const input = wrapper.get('input[autocomplete="username"]')

    await input.setValue('Ani')
    await until(() => wrapper.text().includes(de.username.taken))
    await input.setValue('ani_neu')
    await until(() => wrapper.text().includes(de.username.available))
    expect(wrapper.find('.form-field__prefix').text()).toBe('@')
    wrapper.unmount()
  })

  it('leitet Angemeldete von der Anmeldung zur Startseite', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)

    await visit(harness.router, '/login')

    expect(harness.router.currentRoute.value.name).toBe('home')
    expect(wrapper.text()).toContain(de.home.greeting('@ani'))
    wrapper.unmount()
  })

  it('zeigt für unbekannte Pfade die 404-Seite', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)

    await visit(harness.router, '/gibt-es-nicht')

    expect(wrapper.text()).toContain(de.notFound.title)
    wrapper.unmount()
  })
})
