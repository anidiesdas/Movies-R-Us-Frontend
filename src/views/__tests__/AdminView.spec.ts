import { afterEach, describe, expect, it } from 'vitest'

import { createHarness, settle, until, useMockServer, visit } from '@/__tests__/harness'
import { de } from '@/i18n/de'
import { db, MOCK_ADMIN_EMAIL, MOCK_ADMIN_PASSWORD } from '@/mocks/data'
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
    const ticket = db.cosmetics.find((cosmetic) => cosmetic.key === 'hand_ticket_stub')
    if (ticket) {
      ticket.milestoneKey = 'FIRST_MOVIE'
    }
    const { wrapper } = await openAdmin()

    const first = wrapper.get('[data-key="FIRST_MOVIE"]')
    expect(first.text()).toContain('Klappe, die Erste!')
    expect(first.text()).toContain('Den ersten Film als gesehen eintragen')
    expect(first.text()).toContain(de.admin.milestones.rewards('Kinokarte'))
    expect(first.text()).toContain(de.admin.milestones.reachedBy(0))
    // Meilensteine mit Teilen lassen sich nur ausschalten, nicht löschen
    expect(first.text()).not.toContain(de.admin.milestones.delete)
    wrapper.unmount()
  })

  it('tauscht das Icon eines Meilensteins aus und holt das der App zurück', async () => {
    const { wrapper } = await openAdmin()
    const row = () => wrapper.get('[data-key="FIRST_MOVIE"]')
    const icon = () => row().get('.badge-icon img').attributes('src')
    const pick = async (file: File) => {
      const input = row().get('input[type="file"]')
      Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
      await input.trigger('change')
    }
    expect(icon()).toContain('first-movie')
    expect(row().text()).toContain(de.admin.cosmetics.appImage)
    expect(wrapper.get('[data-key="LEVEL_11"]').text()).toContain(de.admin.milestones.noIcon)

    await pick(new File(['x'], 'icon.jpg', { type: 'image/jpeg' }))
    expect(wrapper.get('[role="alert"]').text()).toBe(de.admin.cosmetics.wrongType)
    expect(icon()).toContain('first-movie')

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    await pick(new File([png], 'icon.png', { type: 'image/png' }))
    await until(() => icon()?.startsWith('data:image/png') ?? false)
    expect(row().text()).toContain(de.admin.cosmetics.uploaded)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)

    const remove = row()
      .findAll('button')
      .find((button) => button.text() === de.admin.milestones.removeIconShort)
    await remove?.trigger('click')
    await until(() => icon()?.includes('first-movie') ?? false)
    expect(db.milestones.find((item) => item.key === 'FIRST_MOVIE')?.imageUrl).toBeNull()
    wrapper.unmount()
  })

  it('zeigt Meilensteine und Cosmetics, solange das Team sie nicht verbunden hat', async () => {
    const { harness, wrapper } = await openAdmin()

    expect(wrapper.get('[data-key="FIRST_MOVIE"]').text()).toContain(de.admin.milestones.noRewards)

    await visit(harness.router, '/admin?tab=cosmetics')
    await wrapper.get('.admin-list__toolbar select').setValue('HAND_ITEM')
    expect(wrapper.get('[data-key="hand_ticket_stub"]').text()).toContain(
      de.admin.cosmetics.notLinked,
    )
    wrapper.unmount()
  })

  it('sperrt Regel und Zielwert von Meilensteinen aus dem Google Sheet', async () => {
    const { wrapper } = await openAdmin()

    expect(wrapper.get('[data-key="ZERO_POINTS"]').text()).toContain(de.admin.milestones.hidden)
    await wrapper
      .get('[data-key="FIRST_REWATCH"]')
      .findAll('button')
      .find((button) => button.text().includes(de.admin.edit))
      ?.trigger('click')

    const form = wrapper.get('[data-key="FIRST_REWATCH"] form')
    expect(form.get('select').attributes('disabled')).toBeDefined()
    expect(form.get('input[type="number"]').attributes('disabled')).toBeDefined()
    expect(form.text()).toContain(de.admin.milestones.ruleFromSheet)
    await form.trigger('submit')
    await settle()

    expect(wrapper.get('[role="status"]').text()).toBe(de.admin.saved)
    wrapper.unmount()
  })

  it('schreibt Titel und Voraussetzung um und verschiebt in eine andere Kategorie', async () => {
    const { wrapper } = await openAdmin()
    const edit = async () => {
      await wrapper
        .get('[data-key="FIRST_REWATCH"]')
        .findAll('button')
        .find((button) => button.text().includes(de.admin.edit))
        ?.trigger('click')
      return wrapper.get('[data-key="FIRST_REWATCH"] form')
    }

    const form = await edit()
    expect(form.text()).toContain(de.admin.milestones.sheetHint)
    expect(form.findAll('option').map((option) => option.text())).toContain('Besondere Momente')
    await form.get('select[id$="-category"]').setValue('MOMENTS')
    await form.get('input[lang="de"]').setValue('Nochmal, bitte')
    await form.get('textarea[lang="de"]').setValue('Einen Film doppelt sehen')
    await form.trigger('submit')
    await settle()

    const row = wrapper.get('[data-key="FIRST_REWATCH"]')
    expect(row.text()).toContain('Nochmal, bitte')
    expect(row.text()).toContain('Einen Film doppelt sehen')
    expect(row.text()).toContain('Besondere Momente')

    const again = await edit()
    await again.get('textarea[lang="de"]').setValue(' ')
    await again.trigger('submit')
    await settle()
    expect(again.get('[role="alert"]').text()).toBe(
      'Dieser Meilenstein braucht eine Voraussetzung auf Deutsch und Englisch.',
    )
    wrapper.unmount()
  })

  it('legt Kategorien an, benennt sie um, verschiebt und löscht leere', async () => {
    const { harness, wrapper } = await openAdmin()
    await visit(harness.router, '/admin?tab=categories')
    const keys = () =>
      wrapper.findAll('.admin-list__item').map((item) => item.attributes('data-key'))
    const click = async (within: string, text: string) => {
      await wrapper
        .get(within)
        .findAll('button')
        .find((button) => button.text().includes(text))
        ?.trigger('click')
      await settle()
    }

    await wrapper.get('.admin-list__add').trigger('click')
    const form = wrapper.get('form')
    await form.get('input[lang="de"]').setValue('Genres')
    await form.trigger('submit')
    await settle()
    expect(form.text()).toContain('Bitte einen englischen Namen angeben.')
    await form.get('input[lang="en"]').setValue('Cult classics')
    await form.trigger('submit')
    await settle()
    expect(form.get('[role="alert"]').text()).toBe('Diese Kategorie gibt es schon.')
    await form.get('input[lang="de"]').setValue('Kultklassiker')
    await form.trigger('submit')
    await settle()
    expect(keys().at(-1)).toBe('CULT_CLASSICS')
    expect(wrapper.get('[role="status"]').text()).toBe(de.admin.saved)

    await wrapper.get(`[aria-label="${de.admin.moveUp('Kultklassiker')}"]`).trigger('click')
    await settle()
    expect(keys().at(-2)).toBe('CULT_CLASSICS')

    await click('[data-key="SERIES"]', de.admin.categories.rename)
    const rename = wrapper.get('[data-key="SERIES"] form')
    await rename.get('input[lang="de"]').setValue('Sagas')
    await rename.trigger('submit')
    await settle()
    expect(wrapper.get('[data-key="SERIES"]').text()).toContain('Sagas')

    // Löschen gibt es nur für leere Kategorien
    expect(wrapper.get('[data-key="SERIES"]').text()).toContain(de.admin.categories.count(1))
    expect(wrapper.get('[data-key="SERIES"]').text()).not.toContain(de.admin.milestones.delete)
    await click('[data-key="CULT_CLASSICS"]', de.admin.milestones.delete)
    await click('dialog', de.admin.milestones.delete)
    expect(keys()).not.toContain('CULT_CLASSICS')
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

    await wrapper.get('#admin-tab-milestones').trigger('keydown', { key: 'ArrowLeft' })
    await until(() => wrapper.find('[data-key="body_base"]').exists())
    expect(harness.router.currentRoute.value.query.tab).toBe('cosmetics')
    expect(wrapper.get('#admin-tab-cosmetics').attributes('aria-selected')).toBe('true')

    await wrapper.get('select[id$="-layer"]').setValue('FACE')
    await until(() => wrapper.find('[data-key="eyes_lashes"]').exists())
    await wrapper
      .get('[data-key="eyes_lashes"]')
      .get(`[aria-label="${de.admin.moveUp('Wimpern')}"]`)
      .trigger('click')
    await settle()

    const order = wrapper.findAll('.admin-list__item').map((item) => item.attributes('data-key'))
    expect(order.slice(0, 2)).toEqual(['eyes_lashes', 'eyes_annoyed'])
    wrapper.unmount()
  })

  it('schaltet ein Teil aus und zeigt eine falsche Bilddatei als Fehler', async () => {
    const { harness, wrapper } = await openAdmin()
    await visit(harness.router, '/admin?tab=cosmetics')
    await until(() => wrapper.find('[data-key="body_base"]').exists())

    const toggle = wrapper.get('#cosmetic-on-body_base')
    await toggle.setValue(false)
    await settle()
    expect(wrapper.get('[data-key="body_base"]').classes()).toContain('admin-list__item--off')

    const input = wrapper.get('#cosmetic-image-body_base')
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
    await until(() => wrapper.find('[data-key="body_base"]').exists())
    await edit('body_base')
    expect(row('body_base').find('[id$="-blocks-hair-back"]').exists()).toBe(false)

    await wrapper.get('select[id$="-layer"]').setValue('HAIR_FRONT')
    await until(() => wrapper.find('[data-key="hair_medium"]').exists())

    expect(row('hair_shaggy').text()).toContain(de.admin.cosmetics.blocksHairBackShort)
    expect(row('hair_medium').text()).not.toContain(de.admin.cosmetics.blocksHairBackShort)

    await edit('hair_medium')
    await row('hair_medium').get('[id$="-blocks-hair-back"]').setValue(true)
    await row('hair_medium').get('form').trigger('submit')
    await until(() => row('hair_medium').text().includes(de.admin.cosmetics.blocksHairBackShort))
    wrapper.unmount()
  })

  it('justiert Teile im Gesicht für die Standardstufe fein, mit Vorschau aller drei Stufen', async () => {
    const { harness, wrapper } = await openAdmin()
    const row = (key: string) => wrapper.get(`[data-key="${key}"]`)
    await visit(harness.router, '/admin?tab=cosmetics')
    await until(() => wrapper.find('select[id$="-layer"]').exists())
    await wrapper.get('select[id$="-layer"]').setValue('EYEBROWS')
    await until(() => wrapper.find('[data-key="brows_soft"]').exists())
    await row('brows_soft')
      .findAll('button')
      .find((candidate) => candidate.text() === de.admin.edit)
      ?.trigger('click')
    await settle()

    const placement = row('brows_soft')
      .findAll('fieldset')
      .find((group) => group.get('legend').text() === de.admin.cosmetics.placement.title)
    if (!placement) {
      throw new Error('Feinjustierung fehlt')
    }
    expect(placement.findAll('[role="img"]')).toHaveLength(3)
    expect(placement.findAll('input[type="number"]')).toHaveLength(3)
    const [height, size] = placement.findAll('input[type="number"]')
    await height?.setValue('-12')
    await height?.trigger('change')
    await size?.setValue('500')
    await size?.trigger('change')
    // Stufe 1 liegt einen Schritt unter, enger und kleiner als die neue Standardstufe; über 200 % wird begrenzt
    expect(placement.findAll('[data-layer="EYEBROWS"] > g')[0]?.attributes('transform')).toContain(
      'translate(7 20) translate(178 142) scale(1.7)',
    )
    await row('brows_soft').get('form').trigger('submit')
    await until(() => !row('brows_soft').find('form').exists())

    expect(
      useAdminStore().cosmetics.find((cosmetic) => cosmetic.key === 'brows_soft')?.placement,
    ).toEqual({
      height: -12,
      size: 200,
      spacing: 0,
    })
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
