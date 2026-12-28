import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { createHarness, settle, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openMyProfile(path = '/profile') {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, path)
  await settle()
  return { harness, wrapper }
}

const SECTIONS: [string, string][] = [
  ['/profile', 'list'],
  ['/profile/stats', 'stats'],
  ['/profile/progress', 'progress'],
  ['/profile/recap', 'recap'],
  ['/profile/import', 'import'],
  ['/profile/this-or-that', 'this-or-that'],
  ['/profile/tier-list', 'tier-list'],
]

// Jeder Fall baut die ganze App mit Router und Mocks auf; unter voller Last reichen 5 s nicht immer
describe('MyProfileView', { timeout: 15_000 }, () => {
  it('zeigt @Nutzername, nur das Datum der Registrierung und keine E-Mail', async () => {
    const { wrapper } = await openMyProfile()

    expect(wrapper.get('h1').text()).toBe('@ani')
    const time = wrapper.get('.my-profile__meta time')
    expect(time.attributes('datetime')).toBe('2026-10-01T10:00:00Z')
    expect(time.text()).toBe('Dabei seit 01.10.2026')
    expect(wrapper.get('.my-profile__meta').text()).toMatch(/Seit (heute|1 Tag|\d+ Tagen) dabei/)
    expect(wrapper.text()).not.toContain('ani@example.org')
    wrapper.unmount()
  })

  it.each(SECTIONS)('%s behält den Kopf und markiert den Reiter', async (path, name) => {
    const { harness, wrapper } = await openMyProfile(path)

    expect(harness.router.currentRoute.value.name).toBe(name)
    expect(wrapper.get('h1').text()).toBe('@ani')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    const active = wrapper.get('.section-tabs [aria-current="page"]')
    expect(active.text()).toBe(de.profile.sections[name as keyof typeof de.profile.sections])
    wrapper.unmount()
  })

  it('wechselt per Reiter den Inhalt unter dem Kopf', async () => {
    const { harness, wrapper } = await openMyProfile()

    const stats = wrapper
      .findAll('.section-tabs__link')
      .find((link) => link.text() === de.profile.sections.stats)
    await stats?.trigger('click')
    await settle()

    expect(harness.router.currentRoute.value.path).toBe('/profile/stats')
    expect(wrapper.get('h1').text()).toBe('@ani')
    wrapper.unmount()
  })

  it.each([
    ['/list?tab=WATCHLIST', '/profile', 'WATCHLIST'],
    ['/progress#badges', '/profile/progress', undefined],
    ['/settings', '/profile/edit/app', undefined],
    ['/settings/privacy', '/profile/edit/privacy', undefined],
    ['/recap/2026-11', '/profile/recap/2026-11', undefined],
  ])('leitet %s weiter', async (from, to, tab) => {
    const { harness, wrapper } = await openMyProfile(from)

    expect(harness.router.currentRoute.value.path).toBe(to)
    expect(harness.router.currentRoute.value.query.tab).toBe(tab)
    wrapper.unmount()
  })

  it('führt zu „Profil bearbeiten“ mit eigenen Reitern', async () => {
    const { harness, wrapper } = await openMyProfile()

    await wrapper.get('.my-profile__edit').trigger('click')
    await settle()

    expect(harness.router.currentRoute.value.name).toBe('profile-edit')
    expect(wrapper.get('h1').text()).toBe(de.profile.editTitle)
    const labels = wrapper.findAll('.section-tabs__link').map((link) => link.text())
    expect(labels).toEqual(Object.values(de.profile.editSections))
    wrapper.unmount()
  })
})
