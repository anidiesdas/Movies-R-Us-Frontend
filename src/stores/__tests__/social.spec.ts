import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { problem } from '@/mocks/http'
import { server } from '@/mocks/node'
import { createHarness, db, useMockServer } from '@/__tests__/harness'

import { useSocialStore } from '../social'

useMockServer()

async function signedIn() {
  const harness = createHarness()
  await harness.signIn()
  return { harness, social: useSocialStore(harness.pinia) }
}

describe('Profil-Store', () => {
  it('lädt Profil und Kommentare und kennt die Beziehung', async () => {
    const { social } = await signedIn()

    await social.load('nora.films')

    expect(social.profile?.username).toBe('nora.films')
    expect(social.profile?.friendship).toBe('FRIENDS')
    expect(social.error).toBeNull()

    await social.load('ani')
    expect(social.profile?.friendship).toBe('SELF')
    expect(social.comments.map((comment) => comment.body)).toEqual([
      'Wir müssen unbedingt zusammen Dune schauen!',
    ])
    expect(social.commentsTotal).toBe(1)
  })

  it('merkt sich 404 für unbekannte Nutzernamen und vergisst das alte Profil', async () => {
    const { social } = await signedIn()
    await social.load('nora.films')

    await social.load('gibt.es.nicht')

    expect(social.status).toBe(404)
    expect(social.profile).toBeNull()
    expect(social.error).toMatch(/\S/)
  })

  it('verwirft die Antwort eines älteren Profils, wenn schon ein neues geladen wird', async () => {
    const { social } = await signedIn()
    server.use(
      http.get('*/api/users/nora.films/profile', async () => {
        await delay(60)
        return HttpResponse.json({ username: 'nora.films' })
      }),
    )

    const slow = social.load('nora.films')
    await social.load('ani')
    await slow

    expect(social.profile?.username).toBe('ani')
  })

  it('zählt Kommentare beim Schreiben und Löschen genau mit', async () => {
    const { social } = await signedIn()
    await social.load('ani')
    const before = social.profile?.counts.comments ?? 0

    await social.addComment('Popcorn steht bereit.')

    expect(social.comments[0]?.body).toBe('Popcorn steht bereit.')
    expect(social.commentsTotal).toBe(2)
    expect(social.profile?.counts.comments).toBe(before + 1)

    const id = social.comments[0]?.id ?? 0
    await social.removeComment(id)
    expect(social.comments.some((comment) => comment.id === id)).toBe(false)
    expect(social.commentsTotal).toBe(1)
    expect(social.profile?.counts.comments).toBe(before)
  })

  it('lädt weitere Kommentare ohne doppelte, auch wenn sich die Seiten verschieben', async () => {
    const { social } = await signedIn()
    const nora = db.accounts.find((account) => account.user.username === 'nora.films')
    const ani = db.accounts.find((account) => account.user.username === 'ani')
    for (let index = 0; index < 25; index += 1) {
      db.comments.push({
        id: 200 + index,
        profileUserId: ani?.user.id ?? 1,
        authorId: nora?.user.id ?? 5,
        body: `Kommentar ${String(index)}`,
        createdAt: `2026-12-${String(10 + (index % 10)).padStart(2, '0')}T10:00:00Z`,
      })
    }
    await social.load('ani')
    expect(social.comments).toHaveLength(20)
    expect(social.commentsTotal).toBe(26)

    await social.loadMoreComments()

    const ids = social.comments.map((comment) => comment.id)
    expect(ids).toHaveLength(26)
    expect(new Set(ids).size).toBe(26)
  })

  it('fragt Freundschaft an und zieht sie zurück; der Knopf ist solange gesperrt', async () => {
    const { social } = await signedIn()
    await social.load('anime.ani')
    expect(social.profile?.friendship).toBe('NONE')
    let requests = 0
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/api/me/friends')) {
        requests++
      }
    })

    const first = social.addFriend()
    expect(social.friendBusy).toBe(true)
    const second = social.addFriend()
    await Promise.all([first, second])

    expect(requests).toBe(1)
    expect(social.friendBusy).toBe(false)
    expect(social.profile?.friendship).toBe('REQUEST_SENT')

    await social.removeFriend()
    expect(social.profile?.friendship).toBe('NONE')
    server.events.removeAllListeners()
  })

  it('nimmt eine Anfrage an; die Zahl der Freunde steigt', async () => {
    const { social } = await signedIn()
    await social.load('kino_fan.berlin')
    expect(social.profile?.friendship).toBe('REQUEST_RECEIVED')
    const friends = social.profile?.counts.friends ?? 0

    await social.addFriend()

    expect(social.profile?.friendship).toBe('FRIENDS')
    expect(social.profile?.counts.friends).toBe(friends + 1)
  })

  it('zeigt bei 409 die Meldung und lädt den neuen Stand der Beziehung', async () => {
    const { social } = await signedIn()
    await social.load('anime.ani')
    server.use(
      http.post('*/api/me/friends', () => problem(409, 'Ihr seid schon befreundet.')),
      http.get('*/api/users/anime.ani/profile', () =>
        HttpResponse.json({ ...social.profile, friendship: 'FRIENDS' }),
      ),
    )

    await social.addFriend()

    expect(social.friendError).toBe('Ihr seid schon befreundet.')
    expect(social.profile?.friendship).toBe('FRIENDS')
    expect(social.friendBusy).toBe(false)
  })

  it('vergisst beim Zurücksetzen alles', async () => {
    const { social } = await signedIn()
    await social.load('ani')

    social.reset()

    expect(social.profile).toBeNull()
    expect(social.comments).toEqual([])
    expect(social.commentsTotal).toBe(0)
    await social.addComment('ohne Profil')
    await social.removeComment(1)
    await social.addFriend()
    await social.removeFriend()
    await social.loadMoreComments()
    expect(social.comments).toEqual([])
  })
})
