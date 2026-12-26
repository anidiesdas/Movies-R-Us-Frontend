import { describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
import { createHarness, type Harness, settle, useMockServer } from '@/__tests__/harness'
import { useSearchStore } from '@/stores/search'

import HomeView from '../HomeView.vue'

useMockServer()

/** Tippt wie im Suchfeld der Kopfzeile (`AppHeader`), das den Text in den Store schreibt */
async function type(harness: Harness, value: string): Promise<void> {
  useSearchStore(harness.pinia).input = value
  await settle()
}

describe('HomeView', () => {
  it('begrüßt mit Namen und zeigt Spotlight und Filmreihen', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(HomeView)
    await settle()

    expect(wrapper.text()).toContain(de.home.greeting('@ani'))
    expect(wrapper.text()).toContain(de.home.spotlight)
    expect(wrapper.text()).toContain(de.home.lists.trending)
    expect(wrapper.findAll('a[href="/movie/157336"]').length).toBeGreaterThan(1)
    wrapper.unmount()
  })

  it('begrüßt Gäste und lädt die Listen ohne Anmeldung', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(HomeView)
    await settle()

    expect(wrapper.text()).toContain(de.home.guestGreeting)
    expect(wrapper.text()).toContain(de.home.guestCta)
    expect(wrapper.text()).toContain(de.home.lists.trending)
    wrapper.unmount()
  })

  it('sucht nach kurzer Pause und zeigt Ergebnisse', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(HomeView)
    await settle()

    await type(harness, 'parasite')
    vi.advanceTimersByTime(400)
    await settle()

    expect(wrapper.text()).toContain(de.home.searchResults('parasite'))
    expect(wrapper.text()).toContain(de.movie.noPoster)

    await type(harness, 'xyzxyz')
    vi.advanceTimersByTime(400)
    await settle()
    expect(wrapper.text()).toContain(de.home.searchEmpty)
    vi.useRealTimers()
    wrapper.unmount()
  })

  it('sucht sofort, wenn die Suche der Kopfzeile auf einer anderen Seite begonnen hat', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const harness = createHarness()
    await harness.signIn()
    useSearchStore(harness.pinia).input = 'parasite'
    const wrapper = harness.mount(HomeView)
    vi.advanceTimersByTime(400)
    await settle()

    expect(wrapper.text()).toContain(de.home.searchResults('parasite'))
    vi.useRealTimers()
    wrapper.unmount()
  })

  it('wechselt per Reiter zu Personen und Nutzern, mit Trefferzahl', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(HomeView)
    await settle()

    await type(harness, 'ani')
    vi.advanceTimersByTime(400)
    await settle()

    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map((tab) => tab.text())).toEqual([
      expect.stringContaining(de.search.scopes.movies),
      expect.stringContaining(de.search.scopes.people),
      expect.stringContaining(de.search.scopes.users),
    ])
    expect(tabs[2]?.attributes('aria-label')).toBe(de.search.count(de.search.scopes.users, 2))
    // Filme und Personen finden nichts, also springt die Suche ohne @ zu den Nutzern
    expect(tabs[2]?.attributes('aria-selected')).toBe('true')

    // Ein selbst gewählter Reiter bleibt, auch wenn er leer ist
    await tabs[0]?.trigger('click')
    await settle()
    expect(wrapper.findAll('[role="tab"]')[0]?.attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[role="tabpanel"]').text()).toContain(de.home.searchEmpty)

    await tabs[2]?.trigger('click')
    const panel = wrapper.get('[role="tabpanel"]')
    expect(panel.attributes('aria-labelledby')).toBe(tabs[2]?.attributes('id'))
    expect(panel.text()).toContain('@ani')
    expect(panel.text()).toContain('@anime.ani')
    expect(panel.text()).toContain(de.search.you)
    expect(panel.text()).not.toContain('example.org')

    // Pfeil nach links führt zu Personen
    await wrapper.findAll('[role="tab"]')[2]?.trigger('keydown', { key: 'ArrowLeft' })
    await settle()
    expect(wrapper.findAll('[role="tab"]')[1]?.attributes('aria-selected')).toBe('true')
    expect(document.activeElement?.id).toBe(wrapper.findAll('[role="tab"]')[1]?.attributes('id'))
    expect(wrapper.get('[role="tabpanel"]').text()).toContain(de.search.peopleEmpty)
    vi.useRealTimers()
    wrapper.unmount()
  })

  it('zeigt Personen mit Bereich und Links zu ihren Filmen', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const harness = createHarness()
    const wrapper = harness.mount(HomeView)
    await settle()

    await type(harness, 'nolan')
    vi.advanceTimersByTime(400)
    await settle()
    await wrapper.findAll('[role="tab"]')[1]?.trigger('click')

    const panel = wrapper.get('[role="tabpanel"]')
    expect(panel.text()).toContain('Christopher Nolan')
    expect(panel.text()).toContain(de.search.departments.Directing)
    expect(panel.find('a[href="/movie/157336"]').text()).toBe('Interstellar')
    expect(panel.text()).toContain('CN')
    vi.useRealTimers()
    wrapper.unmount()
  })

  it('bietet Gästen keine Nutzersuche an und findet angemeldet Nutzer auch ohne @', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const guest = createHarness()
    const guestView = guest.mount(HomeView)
    await settle()
    await type(guest, '@ani')
    vi.advanceTimersByTime(400)
    await settle()
    expect(guestView.findAll('[role="tab"]')).toHaveLength(2)
    expect(guestView.text()).not.toContain(de.search.scopes.users)
    guestView.unmount()

    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(HomeView)
    await settle()
    await type(harness, 'nora')
    vi.advanceTimersByTime(400)
    await settle()
    expect(wrapper.findAll('[role="tab"]')[2]?.attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[role="tabpanel"]').text()).toContain('@nora.films')
    vi.useRealTimers()
    wrapper.unmount()
  })
})
