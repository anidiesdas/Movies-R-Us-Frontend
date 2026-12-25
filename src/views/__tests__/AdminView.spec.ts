import { afterEach, describe, expect, it } from 'vitest'

import { createHarness, settle, until, useMockServer, visit } from '@/__tests__/harness'
import { de } from '@/i18n/de'
import { MOCK_ADMIN_EMAIL, MOCK_ADMIN_PASSWORD } from '@/mocks/data'
import { useAdminStore } from '@/stores/admin'

import App from '../../App.vue'

useMockServer()

afterEach(() => {
  sessionStorage.clear()
})

async function openAdmin() {
  const harness = createHarness()
  const wrapper = harness.mount(App)
  await visit(harness.router, '/admin/login')
  await wrapper.get('input[type="email"]').setValue(MOCK_ADMIN_EMAIL)
  await wrapper.get('input[type="password"]').setValue(MOCK_ADMIN_PASSWORD)
  await wrapper.get('form').trigger('submit')
  await until(() => harness.router.currentRoute.value.name === 'admin')
  await until(() => wrapper.find('.admin-list__item').exists())
  return { harness, wrapper }
}

describe('Verwaltung', () => {
  it('schickt ohne Anmeldung der Verwaltung zu deren Login, auch angemeldete Personen', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)

    await visit(harness.router, '/admin')

    expect(harness.router.currentRoute.value.name).toBe('admin-login')
    expect(wrapper.text()).toContain(de.admin.loginIntro)
    wrapper.unmount()
  })

  it('zeigt falsche Zugangsdaten als Fehler', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/admin/login')

    await wrapper.get('input[type="email"]').setValue(MOCK_ADMIN_EMAIL)
    await wrapper.get('input[type="password"]').setValue('falsch-falsch-falsch')
    await wrapper.get('form').trigger('submit')
    await settle()

    expect(wrapper.get('[role="alert"]').text()).toBe('E-Mail oder Passwort falsch.')
    expect(harness.router.currentRoute.value.name).toBe('admin-login')
    wrapper.unmount()
  })

  it('listet Meilensteine mit Regel, Belohnung und Zahl der Erreichten', async () => {
    const { wrapper } = await openAdmin()

    const first = wrapper.get('[data-key="FIRST_MOVIE"]')
    expect(first.text()).toContain('Erster Film')
    expect(first.text()).toContain(de.milestones.text('MOVIES_WATCHED', 1))
    expect(first.text()).toContain(de.admin.milestones.rewards('Kinokarte'))
    expect(first.text()).toContain(de.admin.milestones.reachedBy(0))
    // Meilensteine mit Teilen lassen sich nur ausschalten, nicht löschen
    expect(first.text()).not.toContain(de.admin.milestones.delete)
    wrapper.unmount()
  })

  it('legt einen Meilenstein an, ausgeschaltet bis er fertig ist', async () => {
    const { wrapper } = await openAdmin()

    await wrapper.get('.admin-list__add').trigger('click')
    const form = wrapper.get('form')
    await form.get('input[type="text"]').setValue('MOVIES_250')
    await form.get('input[type="number"]').setValue('250')
    const names = form.findAll('input[lang]')
    await names[0]?.setValue('250 Filme')
    await names[1]?.setValue('250 movies')
    await form.trigger('submit')
    await settle()

    const created = wrapper.get('[data-key="MOVIES_250"]')
    expect(created.text()).toContain(de.milestones.text('MOVIES_WATCHED', 250))
    expect(created.classes()).toContain('admin-list__item--off')
    expect(wrapper.get('[role="status"]').text()).toBe(de.admin.saved)
    wrapper.unmount()
  })

  it('wechselt per Pfeiltaste zu den Cosmetics und verschiebt ein Teil', async () => {
    const { harness, wrapper } = await openAdmin()

    await wrapper.get('#admin-tab-milestones').trigger('keydown', { key: 'ArrowRight' })
    await until(() => wrapper.find('[data-key="body_1"]').exists())
    expect(harness.router.currentRoute.value.query.tab).toBe('cosmetics')
    expect(wrapper.get('#admin-tab-cosmetics').attributes('aria-selected')).toBe('true')

    await wrapper
      .get('[data-key="body_2"]')
      .get(`[aria-label="${de.admin.moveUp('Hautfarbe 2')}"]`)
      .trigger('click')
    await settle()

    const order = wrapper.findAll('.admin-list__item').map((item) => item.attributes('data-key'))
    expect(order.slice(0, 2)).toEqual(['body_2', 'body_1'])
    wrapper.unmount()
  })

  it('schaltet ein Teil aus und zeigt eine falsche Bilddatei als Fehler', async () => {
    const { harness, wrapper } = await openAdmin()
    await visit(harness.router, '/admin?tab=cosmetics')
    await until(() => wrapper.find('[data-key="body_1"]').exists())

    const toggle = wrapper.get('#cosmetic-on-body_5')
    await toggle.setValue(false)
    await settle()
    expect(wrapper.get('[data-key="body_5"]').classes()).toContain('admin-list__item--off')

    const input = wrapper.get('#cosmetic-image-body_5')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'figur.jpg', { type: 'image/jpeg' })],
    })
    await input.trigger('change')
    await settle()
    expect(wrapper.get('[role="alert"]').text()).toBe(de.admin.cosmetics.wrongType)
    wrapper.unmount()
  })

  it('legt bei Frisuren fest, ob sie Haare hinten sperren', async () => {
    const { harness, wrapper } = await openAdmin()
    const row = (key: string) => wrapper.get(`[data-key="${key}"]`)
    const edit = async (key: string) => {
      const button = row(key)
        .findAll('button')
        .find((candidate) => candidate.text() === de.admin.edit)
      await button?.trigger('click')
      await settle()
    }
    await visit(harness.router, '/admin?tab=cosmetics')
    await until(() => wrapper.find('[data-key="body_1"]').exists())
    await edit('body_1')
    expect(row('body_1').find('[id$="-blocks-hair-back"]').exists()).toBe(false)

    await wrapper.get('select[id$="-layer"]').setValue('HAIR_FRONT')
    await until(() => wrapper.find('[data-key="hair_fringe_brown"]').exists())

    expect(row('hair_shaggy_brown').text()).toContain(de.admin.cosmetics.blocksHairBackShort)
    expect(row('hair_fringe_brown').text()).not.toContain(de.admin.cosmetics.blocksHairBackShort)

    await edit('hair_fringe_brown')
    await row('hair_fringe_brown').get('[id$="-blocks-hair-back"]').setValue(true)
    await row('hair_fringe_brown').get('form').trigger('submit')
    await until(() =>
      row('hair_fringe_brown').text().includes(de.admin.cosmetics.blocksHairBackShort),
    )
    wrapper.unmount()
  })

  it('meldet ab und führt zurück zum Login der Verwaltung', async () => {
    const { harness, wrapper } = await openAdmin()

    await wrapper.get('.admin-view__header button').trigger('click')
    await until(() => harness.router.currentRoute.value.name === 'admin-login')

    expect(useAdminStore(harness.pinia).isAuthenticated).toBe(false)
    wrapper.unmount()
  })
})
