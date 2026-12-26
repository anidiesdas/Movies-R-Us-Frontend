import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
import { createHarness, db, settle, until, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openGroups() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, '/groups')
  return { harness, wrapper }
}

describe('GroupsView', () => {
  it('zeigt die eigenen Gruppen als Tickets', async () => {
    const { wrapper } = await openGroups()

    const ticket = wrapper.get(`a[aria-label="${de.groups.open('Filmclub Lichtenberg')}"]`)

    expect(ticket.attributes('href')).toBe('/groups/3')
    expect(ticket.text()).toContain('K7MX2PQA')
    wrapper.unmount()
  })

  it('gründet eine Gruppe und öffnet sie', async () => {
    const { harness, wrapper } = await openGroups()
    const [createForm] = wrapper.findAll('form')

    await createForm?.get('input').setValue('Sonntagskino')
    await createForm?.trigger('submit')
    await until(() => wrapper.find('h1').text() === 'Sonntagskino')

    expect(harness.router.currentRoute.value.name).toBe('group')
    expect(wrapper.get('h1').text()).toBe('Sonntagskino')
    wrapper.unmount()
  })

  it('zeigt Fehler beim Gründen und Beitreten', async () => {
    const { wrapper } = await openGroups()
    const [createForm, joinForm] = wrapper.findAll('form')

    await createForm?.get('input').setValue('x')
    await createForm?.trigger('submit')
    await joinForm?.get('input').setValue('falsch')
    await joinForm?.trigger('submit')
    await settle()

    expect(wrapper.text()).toContain('Der Name braucht mindestens 2 Zeichen.')
    expect(wrapper.text()).toContain('Zu diesem Code gibt es keine Gruppe.')
    wrapper.unmount()
  })

  it('tritt einer Gruppe per Code bei', async () => {
    db.groups[0]?.members.splice(0, 1)
    const { harness, wrapper } = await openGroups()
    expect(wrapper.text()).toContain(de.groups.empty)

    const joinForm = wrapper.findAll('form')[1]
    await joinForm?.get('input').setValue('k7mx 2pqa')
    await joinForm?.trigger('submit')
    await until(() => harness.router.currentRoute.value.name === 'group')

    expect(harness.router.currentRoute.value.params.id).toBe('3')
    wrapper.unmount()
  })

  it('meldet Ladefehler', async () => {
    server.use(http.get('*/api/groups', () => HttpResponse.error()))
    const { wrapper } = await openGroups()

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('trägt den Code aus einem Einladungslink ein', async () => {
    const harness = createHarness()
    await harness.signIn()
    const group = db.groups[0]
    if (group) {
      group.members = group.members.filter((member) => member.username !== 'ani')
    }
    const wrapper = harness.mount(App)
    await visit(harness.router, '/groups?join=k7mx-2pqa')

    expect(wrapper.text()).toContain(de.groups.inviteFilled)
    const input = wrapper.findAll('input').find((item) => item.element.value === 'K7MX2PQA')
    expect(input).toBeDefined()
    wrapper.unmount()
  })

  it('zeigt bei einer Einladung in eine eigene Gruppe den Weg dorthin', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/groups?join=K7MX2PQA')

    expect(wrapper.text()).toContain(de.groups.alreadyMember('Filmclub Lichtenberg'))
    const link = wrapper.get('.groups-view__invite a')
    expect(link.attributes('href')).toBe('/groups/3')
    expect(link.text()).toBe(de.groups.openGroup)
    wrapper.unmount()
  })

  it('meldet einen doppelten Beitritt wie das Backend', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/groups')

    const input = wrapper.findAll('form')[1]?.get('input')
    await input?.setValue('K7MX2PQA')
    await wrapper.findAll('form')[1]?.trigger('submit')
    await settle()

    expect(wrapper.text()).toContain('Du bist schon Mitglied dieser Gruppe.')
    wrapper.unmount()
  })

  // Fehler: Lädt die Liste der Gruppen nicht, zeigt „Meine Gruppen“ nur die Meldung, aber keinen
  // Knopf „Nochmal versuchen“ (gefunden von der QS). `it.fails` hält
  // den Befund fest: Der Test wird rot, sobald der Fehler behoben ist; dann `.fails` entfernen.
  it.fails(
    'bietet bei einem Ladefehler „Nochmal versuchen“ an und lädt dann die Gruppen',
    async () => {
      let fail = true
      server.use(http.get('*/api/groups', () => (fail ? HttpResponse.error() : undefined)))
      const { wrapper } = await openGroups()
      expect(wrapper.find('[role="alert"]').exists()).toBe(true)

      fail = false
      const retry = wrapper.findAll('button').find((button) => button.text() === de.common.retry)
      expect(retry).toBeDefined()
      await retry?.trigger('click')
      await settle()

      expect(wrapper.text()).toContain('Filmclub Lichtenberg')
      wrapper.unmount()
    },
  )
})
