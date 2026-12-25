import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
import { createHarness, db, settle, until, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

afterEach(() => {
  vi.useRealTimers()
})

async function openGroup() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, '/groups/3')
  return { harness, wrapper }
}

type Wrapper = Awaited<ReturnType<typeof openGroup>>['wrapper']

function buttonByText(wrapper: Wrapper, text: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text().includes(text))
  if (!button) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return button
}

describe('GroupDetailView', () => {
  it('zeigt Code, Mitglieder und das Regal', async () => {
    const { wrapper } = await openGroup()

    expect(wrapper.get('h1').text()).toBe('Filmclub Lichtenberg')
    expect(wrapper.text()).toContain('K7MX2PQA')
    expect(wrapper.text()).toContain('@mika.k')
    expect(wrapper.text()).toContain('Chihiros Reise ins Zauberland')
    expect(wrapper.text()).toContain(de.group.addedBy('@ani'))
    wrapper.unmount()
  })

  it('kopiert den Einladungscode', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { wrapper } = await openGroup()

    await buttonByText(wrapper, de.group.copyCode).trigger('click')
    await settle()

    expect(writeText).toHaveBeenCalledWith('K7MX2PQA')
    expect(wrapper.text()).toContain(de.group.codeCopied)
    wrapper.unmount()
  })

  it('stellt den Wertungsmodus um', async () => {
    const { wrapper } = await openGroup()

    await wrapper.get('input[value="GROUP_MOVIES"]').trigger('change')
    await settle()

    expect(db.groups[0]?.scoringMode).toBe('GROUP_MOVIES')
    wrapper.unmount()
  })

  it('sucht einen Film und stellt ihn ins Regal', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const { wrapper } = await openGroup()

    await buttonByText(wrapper, de.group.addMovie).trigger('click')
    await wrapper.get('input[type="search"]').setValue('inter')
    vi.advanceTimersByTime(400)
    await settle()
    const add = wrapper
      .findAll('li')
      .find((item) => item.text().includes('Interstellar'))
      ?.find('button')
    await add?.trigger('click')
    await settle()

    expect(db.groupMovies.get(3)?.map((entry) => entry.tmdbId)).toEqual([157336, 129])
    expect(wrapper.text()).toContain(de.group.added)
    wrapper.unmount()
  })

  it('nimmt einen Film aus dem Regal', async () => {
    const { wrapper } = await openGroup()

    await wrapper
      .get(`button[aria-label="${de.group.removeMovie('Chihiros Reise ins Zauberland')}"]`)
      .trigger('click')
    await settle()

    expect(db.groupMovies.get(3)).toEqual([])
    expect(wrapper.text()).toContain(de.group.moviesEmpty)
    wrapper.unmount()
  })

  it('entfernt ein Mitglied nach Rückfrage', async () => {
    const { wrapper } = await openGroup()

    await wrapper.get(`button[aria-label="${de.group.removeMember('@mika.k')}"]`).trigger('click')
    await settle()
    const dialog = wrapper.findAll('dialog').find((item) => item.attributes('open') !== undefined)
    await dialog?.get('form').trigger('submit')
    await settle()

    expect(db.groups[0]?.members.map((member) => member.username)).toEqual(['ani'])
    wrapper.unmount()
  })

  it('verlässt die Gruppe und kehrt zur Übersicht zurück', async () => {
    const { harness, wrapper } = await openGroup()

    await buttonByText(wrapper, de.group.leave).trigger('click')
    await settle()
    const dialog = wrapper.findAll('dialog').find((item) => item.attributes('open') !== undefined)
    await dialog?.get('form').trigger('submit')
    await until(() => harness.router.currentRoute.value.name === 'groups')

    expect(harness.router.currentRoute.value.name).toBe('groups')
    wrapper.unmount()
  })

  it('bietet bei einem Serverfehler „Nochmal versuchen“ an', async () => {
    server.use(
      http.get('*/api/groups/:id', () =>
        HttpResponse.json(
          { status: 503, error: 'SERVICE_UNAVAILABLE', message: 'Gerade nicht erreichbar.' },
          { status: 503 },
        ),
      ),
    )
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/groups/3')

    expect(wrapper.get('[role="alert"]').text()).toContain('Gerade nicht erreichbar.')
    server.resetHandlers()
    await buttonByText(wrapper, de.common.retry).trigger('click')
    await settle()

    expect(wrapper.get('h1').text()).toBe('Filmclub Lichtenberg')
    wrapper.unmount()
  })

  it('zeigt fremde Gruppen nicht und erklärt das mit Überschrift und Weg zurück', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/groups/999')

    expect(wrapper.get('h1').text()).toBe(de.group.notFoundTitle)
    expect(wrapper.text()).toContain(de.group.notFoundText)
    expect(wrapper.find('a[href="/groups"].button').exists()).toBe(true)
    wrapper.unmount()
  })
})
