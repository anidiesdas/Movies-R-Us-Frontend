import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
import { createHarness, db, settle, until, useMockServer, visit } from '@/__tests__/harness'
import type { ShareData } from '@/composables/useShare'
import { useCatalogStore } from '@/stores/catalog'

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

function openDialog(wrapper: Wrapper) {
  const dialog = wrapper.findAll('dialog').find((item) => item.attributes('open') !== undefined)
  if (!dialog) {
    throw new Error('Kein offener Dialog')
  }
  return dialog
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

  it('nimmt einen Film erst nach Rückfrage aus dem Regal', async () => {
    const { wrapper } = await openGroup()

    await wrapper
      .get(`button[aria-label="${de.group.removeMovie('Chihiros Reise ins Zauberland')}"]`)
      .trigger('click')
    await settle()
    expect(db.groupMovies.get(3)).toHaveLength(1)
    const dialog = openDialog(wrapper)
    expect(dialog.text()).toContain(de.group.removeMovieDialogText('Chihiros Reise ins Zauberland'))
    await dialog.get('form').trigger('submit')
    await settle()

    expect(db.groupMovies.get(3)).toEqual([])
    expect(wrapper.text()).toContain(de.group.moviesEmpty)
    wrapper.unmount()
  })

  it('entfernt ein Mitglied nach Rückfrage', async () => {
    const { wrapper } = await openGroup()

    await wrapper.get(`button[aria-label="${de.group.removeMember('@mika.k')}"]`).trigger('click')
    await settle()
    const dialog = openDialog(wrapper)
    // Der Knopf bestätigt mit einem Verb, nicht mit der Frage aus der Überschrift
    expect(dialog.get('button[type="submit"]').text()).toBe(de.group.removeDialogConfirm)
    await dialog.get('form').trigger('submit')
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

  it('warnt das letzte Mitglied, dass die Gruppe gelöscht wird', async () => {
    const group = db.groups[0]
    if (group) {
      group.members = group.members.filter((member) => member.username === 'ani')
    }
    const { wrapper } = await openGroup()

    await buttonByText(wrapper, de.group.leave).trigger('click')
    await settle()

    const dialog = openDialog(wrapper)
    expect(dialog.text()).toContain(de.group.leaveLastText)
    expect(dialog.text()).toContain(de.group.leaveLastConfirm)
    wrapper.unmount()
  })

  it('teilt die Einladung mit Link, der den Code einträgt', async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    const { wrapper } = await openGroup()

    await buttonByText(wrapper, de.group.shareInvite).trigger('click')
    await settle()

    expect(share).toHaveBeenCalledWith({
      title: de.group.inviteTitle('Filmclub Lichtenberg'),
      text: de.group.inviteText('Filmclub Lichtenberg', 'K7MX2PQA'),
      url: `${window.location.origin}/groups?join=K7MX2PQA`,
    })
    Reflect.deleteProperty(navigator, 'share')
    wrapper.unmount()
  })

  it('kopiert die Einladung, wenn das Gerät nicht teilen kann', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { wrapper } = await openGroup()

    await buttonByText(wrapper, de.group.shareInvite).trigger('click')
    await settle()

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('/groups?join=K7MX2PQA'))
    expect(wrapper.get('.group-detail-view__code [role="status"]').text()).toBe(
      de.group.inviteCopied,
    )
    wrapper.unmount()
  })

  it('sucht Filme für die Gruppe, ohne die Suche der Startseite zu ändern', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const { harness, wrapper } = await openGroup()
    const catalog = useCatalogStore(harness.pinia)
    await catalog.search('inter')

    await buttonByText(wrapper, de.group.addMovie).trigger('click')
    await wrapper.get('.group-detail-view__add input').setValue('parasite')
    vi.advanceTimersByTime(400)
    await settle()

    expect(wrapper.get('.group-detail-view__suggestions').text()).toContain('Parasite')
    expect(catalog.searchQuery).toBe('inter')
    expect(catalog.searchResults.map((movie) => movie.title)).toContain('Interstellar')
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
