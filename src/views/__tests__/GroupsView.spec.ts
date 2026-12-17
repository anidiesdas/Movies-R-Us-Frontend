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
    expect(wrapper.text()).toContain('Diesen Einladungscode gibt es nicht.')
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
})
