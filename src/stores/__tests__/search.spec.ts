import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { server } from '@/mocks/node'
import { createHarness, useMockServer } from '@/__tests__/harness'

import { useSearchStore } from '../search'

useMockServer()

describe('Such-Store', () => {
  it('findet Personen mit bekannten Filmen, Gäste aber keine Nutzer', async () => {
    const { pinia } = createHarness()
    const search = useSearchStore(pinia)
    let userRequests = 0
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/api/users/search')) {
        userRequests++
      }
    })

    await search.search('nolan')

    expect(search.people).toHaveLength(1)
    expect(search.people[0]).toMatchObject({
      name: 'Christopher Nolan',
      department: 'Directing',
      knownFor: [{ tmdbId: 157336, title: 'Interstellar' }],
    })
    expect(search.users).toEqual([])
    expect(userRequests).toBe(0)
    server.events.removeAllListeners()
  })

  it('findet Nutzer angemeldet: gleicher Anfang zuerst, ein @ davor zählt nicht', async () => {
    const harness = createHarness()
    await harness.signIn()
    const search = useSearchStore(harness.pinia)

    await search.search('@ani')

    expect(search.users.map((user) => user.username)).toEqual(['ani', 'anime.ani'])
    expect(search.users[0]).not.toHaveProperty('email')
  })

  it('fragt unter zwei Zeichen nichts an', async () => {
    const harness = createHarness()
    await harness.signIn()
    const search = useSearchStore(harness.pinia)
    let requests = 0
    server.events.on('request:start', () => {
      requests++
    })

    await search.search(' a ')

    expect(requests).toBe(0)
    expect(search.people).toEqual([])
    expect(search.users).toEqual([])
    server.events.removeAllListeners()
  })

  it('verwirft späte Antworten einer älteren Suche', async () => {
    const { pinia } = createHarness()
    const search = useSearchStore(pinia)
    server.use(
      http.get('*/api/people/search', async ({ request }) => {
        const query = new URL(request.url).searchParams.get('q')
        if (query === 'nolan') {
          await delay(50)
        }
        return HttpResponse.json({
          items: [
            { tmdbId: 1, name: String(query), department: null, profileUrl: null, knownFor: [] },
          ],
          page: 0,
          size: 20,
          total: 1,
        })
      }),
    )

    const slow = search.search('nolan')
    await search.search('wood')
    await slow

    expect(search.query).toBe('wood')
    expect(search.people.map((person) => person.name)).toEqual(['wood'])
  })

  it('zeigt Fehler der Personensuche und vergisst beim Zurücksetzen alles', async () => {
    const harness = createHarness()
    await harness.signIn()
    const search = useSearchStore(harness.pinia)
    server.use(
      http.get('*/api/people/search', () =>
        HttpResponse.json(
          { status: 503, message: 'TMDB ist gerade nicht erreichbar.' },
          { status: 503 },
        ),
      ),
    )

    search.scope = 'users'
    await search.search('ani')
    expect(search.peopleError).toBe('TMDB ist gerade nicht erreichbar.')
    expect(search.users).toHaveLength(2)

    search.reset()
    expect(search.scope).toBe('movies')
    expect(search.users).toEqual([])
    expect(search.peopleError).toBeNull()
  })
})
