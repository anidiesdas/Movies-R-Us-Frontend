import { describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
import { createHarness, settle, useMockServer } from '@/__tests__/harness'

import HomeView from '../HomeView.vue'

useMockServer()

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

    await wrapper.get('input[type="search"]').setValue('parasite')
    vi.advanceTimersByTime(400)
    await settle()

    expect(wrapper.text()).toContain(de.home.searchResults('parasite'))
    expect(wrapper.text()).toContain(de.movie.noPoster)

    await wrapper.get('input[type="search"]').setValue('xyzxyz')
    vi.advanceTimersByTime(400)
    await settle()
    expect(wrapper.text()).toContain(de.home.searchEmpty)
    vi.useRealTimers()
    wrapper.unmount()
  })
})
