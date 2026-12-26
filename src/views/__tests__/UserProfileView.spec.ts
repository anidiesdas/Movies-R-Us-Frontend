import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
import { createHarness, db, settle, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openProfile(username: string) {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, `/users/${username}`)
  return { harness, wrapper }
}

type Wrapper = Awaited<ReturnType<typeof openProfile>>['wrapper']

function buttonByText(wrapper: Wrapper, text: string) {
  const button = wrapper
    .findAll('main button')
    .find((candidate) => candidate.text().trim() === text)
  if (!button) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return button
}

/** Bestätigt den offenen Dialog (`ConfirmDialog` schickt sein Formular ab) */
async function confirmDialog(wrapper: Wrapper, title: string): Promise<void> {
  const dialog = wrapper.findAll('dialog').find((candidate) => candidate.text().includes(title))
  await dialog?.get('form').trigger('submit')
  await settle()
}

describe('UserProfileView', () => {
  it('zeigt das eigene Profil wie bei Steam: Kopf, Zahlen, Aktivität, Geschmack und Freunde', async () => {
    const { wrapper } = await openProfile('ani')
    const text = wrapper.get('main').text()

    expect(wrapper.get('h1').text()).toBe('@ani')
    expect(text).toContain('Studio Ghibli, Popcorn und Sonntagskino.')
    expect(text).toContain(de.userProfile.level(1))
    expect(text).toContain(de.userProfile.edit)
    expect(text).toContain('Chihiros Reise ins Zauberland')
    expect(text).toContain(de.userProfile.watchedOn('21.11.2026'))
    expect(text).toContain('Parasite')
    expect(text).toContain('Animation')
    expect(text).toContain('Erster Film')
    expect(text).toContain('@nora.films')
    expect(text).toContain('Wir müssen unbedingt zusammen Dune schauen!')
    const counts = wrapper.findAll('.user-profile__count').map((count) => count.text())
    expect(counts).toContain(`${de.userProfile.counts.watched}1`)
    expect(text).not.toContain('ani@example.org')
    wrapper.unmount()
  })

  it('schreibt einen Kommentar und löscht einen auf dem eigenen Profil', async () => {
    const { wrapper } = await openProfile('ani')

    await wrapper.get('textarea').setValue('  Heute Abend Kino?  ')
    await wrapper.get('.user-profile__comment-form').trigger('submit')
    await settle()

    const comments = () => wrapper.findAll('.user-profile__comment').map((item) => item.text())
    expect(comments()[0]).toContain('Heute Abend Kino?')
    expect(db.comments).toHaveLength(2)

    const noraComment = wrapper
      .findAll('.user-profile__comment')
      .find((item) => item.text().includes('Dune'))
    await noraComment?.get('button').trigger('click')
    await confirmDialog(wrapper, de.userProfile.commentDeleteTitle)

    expect(comments()).toHaveLength(1)
    expect(db.comments.some((comment) => comment.body.includes('Dune'))).toBe(false)
    wrapper.unmount()
  })

  it('fragt fremde Personen an, zieht zurück und lässt sie nicht kommentieren', async () => {
    const { wrapper } = await openProfile('anime.ani')

    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.text()).toContain(de.userProfile.commentsOnlyFriends)
    expect(wrapper.text()).toContain(de.userProfile.noBio)

    await buttonByText(wrapper, de.userProfile.friendship.add).trigger('click')
    await settle()
    expect(wrapper.text()).toContain(de.userProfile.friendship.sent)

    await buttonByText(wrapper, de.userProfile.friendship.cancel).trigger('click')
    await settle()
    expect(wrapper.text()).toContain(de.userProfile.friendship.add)
    expect(db.friendships).toHaveLength(2)
    wrapper.unmount()
  })

  it('nimmt eine Anfrage an; danach darf man kommentieren', async () => {
    const { wrapper } = await openProfile('kino_fan.berlin')

    expect(wrapper.text()).toContain(de.userProfile.friendship.received('@kino_fan.berlin'))
    await buttonByText(wrapper, de.userProfile.friendship.accept).trigger('click')
    await settle()

    expect(wrapper.text()).toContain(de.userProfile.friendship.friends)
    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.text()).toContain('@ani')
    wrapper.unmount()
  })

  it('beendet eine Freundschaft erst nach Rückfrage', async () => {
    const { wrapper } = await openProfile('nora.films')

    expect(wrapper.text()).toContain(de.userProfile.stats.watchedThisYear(new Date().getFullYear()))
    await buttonByText(wrapper, de.userProfile.friendship.remove).trigger('click')
    await settle()
    expect(db.friendships.some((pair) => pair.state === 'ACCEPTED')).toBe(true)

    await confirmDialog(wrapper, de.userProfile.friendship.removeTitle)

    expect(wrapper.text()).toContain(de.userProfile.friendship.add)
    expect(db.friendships.some((pair) => pair.state === 'ACCEPTED')).toBe(false)
    wrapper.unmount()
  })

  it('meldet unbekannte Nutzernamen', async () => {
    const { wrapper } = await openProfile('gibt.es.nicht')

    expect(wrapper.text()).toContain(de.userProfile.notFound)
    wrapper.unmount()
  })

  it('weist auf dem eigenen Profil auf unbewertete Filme hin und führt zum Bewerten', async () => {
    const own = db.entries.get(1) ?? []
    db.entries.set(
      1,
      own.map((entry) => (entry.id === 11 ? { ...entry, rating: null } : entry)),
    )
    const { wrapper } = await openProfile('ani')

    const hint = wrapper.get('.user-profile__unrated')
    expect(hint.text()).toContain(de.userProfile.unrated(1))
    expect(hint.attributes('href')).toBe('/list?tab=UNRATED')
    wrapper.unmount()
  })

  it('zeigt den Hinweis auf unbewertete Filme nicht auf fremden Profilen', async () => {
    const { wrapper } = await openProfile('nora.films')

    expect(wrapper.find('.user-profile__unrated').exists()).toBe(false)
    wrapper.unmount()
  })

  it('bietet bei einem Netzwerkfehler „Nochmal versuchen“ an und lädt dann das Profil', async () => {
    let fail = true
    server.use(
      http.get('*/api/users/nora.films/profile', () => (fail ? HttpResponse.error() : undefined)),
    )
    const { wrapper } = await openProfile('nora.films')

    expect(wrapper.text()).toContain('Der Server ist gerade nicht erreichbar.')
    fail = false
    await buttonByText(wrapper, de.common.retry).trigger('click')
    await settle()

    expect(wrapper.get('main h1').text()).toBe('@nora.films')
    wrapper.unmount()
  })
})
