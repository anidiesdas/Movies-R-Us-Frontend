import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import type { Avatar } from '@/api/types'
import { draftOf, MAX_AVATARS } from '@/composables/useAvatar'
import { de } from '@/i18n/de'
import { problem } from '@/mocks/http'
import { server } from '@/mocks/node'
import { createHarness, db, settle, useMockServer } from '@/__tests__/harness'

import AvatarsView from '../AvatarsView.vue'

useMockServer()

/** Gespeicherte Avatare der Beispielperson; der erste ist das Profilbild */
function storeAvatars(count: number): Avatar[] {
  const avatars = Array.from({ length: count }, (_, index) => ({
    ...draftOf(null),
    id: 50 + index,
    active: index === 0,
    updatedAt: '2026-12-19T15:00:00Z',
    xpAwarded: 0,
  }))
  db.avatars.set(1, avatars)
  return avatars
}

async function open() {
  const harness = createHarness()
  await harness.signIn()
  await harness.router.push('/avatars')
  const wrapper = harness.mount(AvatarsView)
  await settle()
  return { harness, wrapper }
}

type Wrapper = Awaited<ReturnType<typeof open>>['wrapper']

function button(wrapper: Wrapper, text: string) {
  const found = wrapper.findAll('button').find((candidate) => candidate.text() === text)
  if (!found) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return found
}

async function confirm(wrapper: Wrapper, text: string) {
  const dialog = wrapper.findAll('dialog').find((candidate) => candidate.text().includes(text))
  await dialog?.get('form').trigger('submit')
  await settle()
}

function storedIds(): number[] {
  return (db.avatars.get(1) ?? []).map((avatar) => avatar.id)
}

describe('AvatarsView', () => {
  it('zeigt alle Avatare, den aktiven als Profilbild, und führt zum Editor', async () => {
    storeAvatars(2)
    const { wrapper } = await open()

    expect(wrapper.text()).toContain(de.avatar.gallery.count(2, MAX_AVATARS))
    const links = wrapper.findAll('a')
    expect(
      links
        .find((link) => link.attributes('aria-label') === de.avatar.gallery.editLabel(1, true))
        ?.attributes('href'),
    ).toBe('/avatar?id=50')
    expect(
      links
        .find((link) => link.attributes('aria-label') === de.avatar.gallery.editLabel(2, false))
        ?.attributes('href'),
    ).toBe('/avatar?id=51')
    expect(links.find((link) => link.text() === de.avatar.gallery.add)?.attributes('href')).toBe(
      '/avatar?new=1',
    )
    // Der aktive lässt sich nicht löschen
    const deletes = wrapper.findAll('button[aria-label]').map((b) => b.attributes('aria-label'))
    expect(deletes).toEqual([de.avatar.gallery.deleteLabel(2)])
    wrapper.unmount()
  })

  it('zeigt ohne Avatar nur „+“ und keinen Auswahlmodus', async () => {
    const { wrapper } = await open()

    expect(wrapper.text()).toContain(de.avatar.gallery.count(0, MAX_AVATARS))
    expect(wrapper.text()).toContain(de.avatar.gallery.add)
    expect(wrapper.findAll('button').some((b) => b.text() === de.avatar.gallery.select)).toBe(false)
    wrapper.unmount()
  })

  it('löscht einen Avatar erst nach Rückfrage', async () => {
    storeAvatars(3)
    const { wrapper } = await open()

    await wrapper.get(`[aria-label="${de.avatar.gallery.deleteLabel(2)}"]`).trigger('click')
    await settle()
    expect(storedIds()).toEqual([50, 51, 52])
    await confirm(wrapper, de.avatar.gallery.deleteText)

    expect(storedIds()).toEqual([50, 52])
    expect(wrapper.text()).toContain(de.avatar.gallery.deletedMany(1))
    expect(wrapper.text()).toContain(de.avatar.gallery.count(2, MAX_AVATARS))
    wrapper.unmount()
  })

  it('löscht mehrere ausgewählte Avatare auf einmal, nie den aktiven', async () => {
    storeAvatars(4)
    const { wrapper } = await open()

    await button(wrapper, de.avatar.gallery.select).trigger('click')
    await settle()
    expect(wrapper.get<HTMLInputElement>('#avatar-select-50').element.disabled).toBe(true)
    await button(wrapper, de.avatar.gallery.selectAll).trigger('click')
    await settle()
    expect(wrapper.text()).toContain(de.avatar.gallery.selected(3))
    await wrapper.get('#avatar-select-52').setValue(false)
    await settle()

    await button(wrapper, de.avatar.gallery.deleteSelected(2)).trigger('click')
    await settle()
    await confirm(wrapper, de.avatar.gallery.deleteManyText)

    expect(storedIds()).toEqual([50, 52])
    expect(wrapper.text()).toContain(de.avatar.gallery.deletedMany(2))
    expect(wrapper.find('#avatar-select-52').exists()).toBe(false)
    wrapper.unmount()
  })

  it('behält alle Avatare und zeigt die Meldung, wenn das Löschen scheitert', async () => {
    storeAvatars(3)
    server.use(http.delete('*/api/me/avatars', () => problem(404, 'Diesen Avatar gibt es nicht.')))
    const { wrapper } = await open()

    await button(wrapper, de.avatar.gallery.select).trigger('click')
    await button(wrapper, de.avatar.gallery.selectAll).trigger('click')
    await button(wrapper, de.avatar.gallery.deleteSelected(2)).trigger('click')
    await settle()
    await confirm(wrapper, de.avatar.gallery.deleteManyText)

    expect(wrapper.text()).toContain('Diesen Avatar gibt es nicht.')
    expect(storedIds()).toEqual([50, 51, 52])
    expect(wrapper.findAll('#avatar-select-51')).toHaveLength(1)
    wrapper.unmount()
  })

  it('bietet bei 20 Avataren kein „+“ mehr an', async () => {
    storeAvatars(MAX_AVATARS)
    const { wrapper } = await open()

    expect(wrapper.text()).not.toContain(de.avatar.gallery.add)
    expect(wrapper.text()).toContain(de.avatar.gallery.full(MAX_AVATARS))
    wrapper.unmount()
  })

  it('zeigt einen Fehler mit „Erneut versuchen“, wenn die Avatare nicht laden', async () => {
    server.use(http.get('*/api/me/avatars', () => problem(503, 'Gerade nicht erreichbar.')))
    const { wrapper } = await open()

    expect(wrapper.get('[role="alert"]').text()).toContain(de.avatar.gallery.loadError)
    server.resetHandlers()
    await button(wrapper, de.common.retry).trigger('click')
    await settle()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
