import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { server } from '@/mocks/node'
import { createHarness, useMockServer } from '@/__tests__/harness'

import { useCatalogStore } from '../catalog'

useMockServer()

function store() {
  const { pinia } = createHarness()
  return useCatalogStore(pinia)
}

describe('Katalog-Store', () => {
  it('lädt eine Liste der Startseite nur einmal', async () => {
    const catalog = store()

    await catalog.loadList('trending')
    await catalog.loadList('trending')

    expect(catalog.list('trending').data?.length).toBeGreaterThan(0)
    expect(catalog.list('trending').error).toBeNull()
  })

  it('merkt sich Fehler mit Status', async () => {
    server.use(
      http.get('*/api/movies/:tmdbId', () =>
        HttpResponse.json(
          { status: 503, error: '503', message: 'TMDB nicht erreichbar.', path: '' },
          { status: 503 },
        ),
      ),
    )
    const catalog = store()

    await catalog.loadMovie(157336)

    expect(catalog.movie(157336).error).toBe('TMDB nicht erreichbar.')
    expect(catalog.movie(157336).status).toBe(503)
  })

  it('lädt Details, Anbieter je Land und Filmreihen', async () => {
    const catalog = store()

    await catalog.loadMovie(120)
    await catalog.loadProviders(120, 'AT')
    await catalog.loadCollection(119)

    expect(catalog.movie(120).data?.title).toContain('Gefährten')
    expect(catalog.providersFor(120, 'AT').data?.country).toBe('AT')
    expect(catalog.collection(119).data?.parts).toHaveLength(1)
  })

  it('hält den Anbieterkatalog je Land im Speicher', async () => {
    let calls = 0
    server.use(
      http.get('*/api/providers', () => {
        calls += 1
        return HttpResponse.json([{ id: 8, name: 'Netflix', logoUrl: null }])
      }),
    )
    const catalog = store()

    await catalog.loadProviderCatalog('DE')
    const second = await catalog.loadProviderCatalog('DE')

    expect(calls).toBe(1)
    expect(second.map((provider) => provider.name)).toEqual(['Netflix'])
  })

  it('sucht erst ab zwei Zeichen', async () => {
    const catalog = store()

    await catalog.search('i')
    expect(catalog.searchResults).toEqual([])

    await catalog.search('inter')
    expect(catalog.searchResults.map((movie) => movie.title)).toEqual(['Interstellar'])
    expect(catalog.searchTotal).toBe(1)
  })

  it('verwirft veraltete Suchantworten', async () => {
    const catalog = store()

    const slow = catalog.search('inter')
    const fast = catalog.search('parasite')
    await Promise.all([slow, fast])

    expect(catalog.searchQuery).toBe('parasite')
    expect(catalog.searchResults.map((movie) => movie.title)).toEqual(['Parasite'])
  })

  it('lädt weitere Seiten nach und leert die Suche', async () => {
    server.use(
      http.get('*/api/movies/search', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'))
        return HttpResponse.json({
          items: [{ tmdbId: page + 1, title: `Film ${String(page)}` }],
          page,
          size: 1,
          total: 2,
        })
      }),
    )
    const catalog = store()

    await catalog.search('film')
    await catalog.loadMoreResults()
    await catalog.loadMoreResults()

    expect(catalog.searchResults).toHaveLength(2)

    catalog.clearSearch()
    expect(catalog.searchResults).toEqual([])
  })

  it('zeigt Suchfehler an', async () => {
    server.use(http.get('*/api/movies/search', () => HttpResponse.error()))
    const catalog = store()

    await catalog.search('inter')

    expect(catalog.searchError).not.toBeNull()
    expect(catalog.searchLoading).toBe(false)
  })
})
