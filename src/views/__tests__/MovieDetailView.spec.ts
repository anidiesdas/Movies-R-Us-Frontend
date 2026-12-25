import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
import { MOCK_MOVIES } from '@/mocks/data'
import { server } from '@/mocks/node'
import { createHarness, db, settle, useMockServer } from '@/__tests__/harness'

import MovieDetailView from '../MovieDetailView.vue'

vi.mock('node-vibrant/browser', () => ({
  Vibrant: {
    from: () => ({
      getPalette: () =>
        Promise.resolve({ DarkVibrant: { rgb: [20, 30, 60] }, Vibrant: { rgb: [230, 180, 60] } }),
    }),
  },
}))

useMockServer()

async function open(tmdbId: number) {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(MovieDetailView, { tmdbId })
  await settle()
  return wrapper
}

describe('MovieDetailView', () => {
  it('zeigt Titel, Fakten, Besetzung und Posterfarben', async () => {
    const wrapper = await open(157336)

    expect(wrapper.get('h1').text()).toBe('Interstellar')
    expect(wrapper.text()).toContain('2 Std. 49 Min.')
    expect(wrapper.text()).toContain(de.movie.ageRating('12'))
    expect(wrapper.text()).toContain('Christopher Nolan')
    expect(wrapper.text()).toContain('Matthew McConaughey')
    expect((wrapper.element as HTMLElement).style.getPropertyValue('--poster-background')).toBe(
      'rgb(20 30 60)',
    )
    wrapper.unmount()
  })

  it('zeigt Anbieter mit JustWatch-Hinweis und markiert eigene Dienste', async () => {
    const wrapper = await open(157336)

    expect(wrapper.text()).toContain('Netflix')
    expect(wrapper.text()).toContain(de.providers.attribution)
    expect(wrapper.text()).toContain(de.providers.mine)

    await wrapper.get('select').setValue('AT')
    await settle()
    expect(wrapper.text()).toContain('Disney Plus')
    wrapper.unmount()
  })

  it('spielt den Trailer erst nach einem Klick ab', async () => {
    const wrapper = await open(157336)
    expect(wrapper.find('iframe').exists()).toBe(false)

    await wrapper
      .get(`button[aria-label="${de.movie.playTrailer('Offizieller Trailer')}"]`)
      .trigger('click')

    expect(wrapper.get('iframe').attributes('src')).toContain('youtube-nocookie.com')
    wrapper.unmount()
  })

  it('zeigt die Filmreihe', async () => {
    const wrapper = await open(120)

    expect(wrapper.text()).toContain('Der Herr der Ringe – Filmreihe')
    wrapper.unmount()
  })

  it('fügt den Film einer eigenen Gruppe hinzu', async () => {
    const wrapper = await open(157336)

    await wrapper.get('form').trigger('submit')
    await settle()

    expect(db.groupMovies.get(3)?.map((entry) => entry.tmdbId)).toContain(157336)
    wrapper.unmount()
  })

  it('meldet unbekannte Filme', async () => {
    const wrapper = await open(1)

    expect(wrapper.text()).toContain(de.movie.notFound)
    wrapper.unmount()
  })

  it('zeigt bei Störungen eine Meldung mit erneutem Versuch', async () => {
    server.use(http.get('*/api/movies/:tmdbId', () => HttpResponse.error()))
    const wrapper = await open(157336)

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('zeigt Gästen Details und Anbieter, statt Gruppen einen Hinweis zur Anmeldung', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(MovieDetailView, { tmdbId: 157336 })
    await settle()

    expect(wrapper.get('h1').text()).toBe('Interstellar')
    expect(wrapper.text()).toContain(de.providers.attribution)
    expect(wrapper.text()).toContain(de.movie.guestTitle)
    expect(wrapper.text()).not.toContain(de.movie.addToGroup)
    wrapper.unmount()
  })

  it('führt ohne vorige Seite mit „Zurück“ zur Startseite statt aus der App', async () => {
    const harness = createHarness()
    await harness.router.push('/movie/157336')
    await harness.router.isReady()
    const wrapper = harness.mount(MovieDetailView, { tmdbId: 157336 })
    await settle()

    await wrapper.get('.movie-detail-view__back').trigger('click')
    await settle()

    expect(harness.router.currentRoute.value.name).toBe('home')
    wrapper.unmount()
  })

  it('lädt vor dem Klick nichts von YouTube und nutzt das eigene Hintergrundbild', async () => {
    const wrapper = await open(157336)
    const sources = wrapper.findAll('img').map((image) => image.attributes('src') ?? '')

    expect(sources.some((source) => /youtube|ytimg|google/.test(source))).toBe(false)
    expect(wrapper.find('.trailer-player__thumbnail').attributes('src')).toBe(
      MOCK_MOVIES[0]?.backdropUrl,
    )
    expect(wrapper.find('iframe').exists()).toBe(false)
    wrapper.unmount()
  })

  it('setzt den Fokus nach dem Start in den Trailer', async () => {
    const wrapper = await open(157336)

    await wrapper.get('.trailer-player__poster').trigger('click')
    await settle()

    const frame = wrapper.get('iframe')
    expect(frame.attributes('src')).toContain('youtube-nocookie.com')
    expect(document.activeElement).toBe(frame.element)
    wrapper.unmount()
  })

  it('blendet Bilder aus, die nicht laden', async () => {
    const wrapper = await open(157336)

    await wrapper.get('.movie-detail-view__poster').trigger('error')
    await wrapper.get('.trailer-player__thumbnail').trigger('error')

    expect(wrapper.find('.movie-detail-view__poster').exists()).toBe(false)
    expect(wrapper.find('.trailer-player__thumbnail').exists()).toBe(false)
    wrapper.unmount()
  })

  it('setzt einen Film auf die Watchlist', async () => {
    const wrapper = await open(157336)

    await buttonWith(wrapper, de.entry.addWatchlist).trigger('click')
    await settle()

    expect(db.entries.get(1)?.find((entry) => entry.tmdbId === 157336)?.status).toBe('WATCHLIST')
    expect(wrapper.get('.entry-panel').text()).toContain(de.entry.onWatchlist)
    wrapper.unmount()
  })

  it('speichert „gesehen“ mit gewähltem Datum, Uhrzeit und Bewertung', async () => {
    const wrapper = await open(157336)

    await buttonWith(wrapper, de.entry.addWatched).trigger('click')
    const input = wrapper.get<HTMLInputElement>('#entry-watched-at')
    expect(input.element.value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    await input.setValue('2026-12-01T21:30')
    await wrapper.get('#entry-rating').setValue('4')
    await wrapper.get('.entry-panel__form').trigger('submit')
    await settle()

    const stored = db.entries.get(1)?.find((entry) => entry.tmdbId === 157336)
    expect(stored?.status).toBe('WATCHED')
    expect(stored?.watchedAt).toBe(new Date('2026-12-01T21:30').toISOString())
    expect(stored?.rating).toBe(4)
    expect(wrapper.get('.entry-panel').text()).toMatch(/Gesehen am 1\. Dezember 2026 um 21:30 Uhr/)
    wrapper.unmount()
  })

  it('zeigt einen vorhandenen Eintrag statt der Knöpfe zum Hinzufügen', async () => {
    const wrapper = await open(129)

    const panel = wrapper.get('.entry-panel')
    expect(panel.text()).toContain(de.entry.watched)
    expect(panel.text()).not.toContain(de.entry.addWatchlist)
    wrapper.unmount()
  })

  it('bietet bei einem doppelten Eintrag an, ihn zu öffnen', async () => {
    const wrapper = await open(157336)
    // Ein anderes Gerät hat den Film inzwischen eingetragen
    db.entries.set(1, [
      ...(db.entries.get(1) ?? []),
      {
        id: 99,
        tmdbId: 157336,
        status: 'WATCHLIST',
        rating: null,
        watchedAt: null,
        rewatchCount: 0,
        tags: [],
        version: 0,
        createdAt: '2026-12-10T10:00:00Z',
        updatedAt: '2026-12-10T10:00:00Z',
        movie: null,
      },
    ])

    await buttonWith(wrapper, de.entry.addWatchlist).trigger('click')
    await settle()

    expect(wrapper.text()).toContain(de.entry.duplicate)
    expect(wrapper.text()).toContain(de.entry.openEntry)
    expect(wrapper.get('.entry-panel').text()).toContain(de.entry.onWatchlist)
    wrapper.unmount()
  })
})

function buttonWith(wrapper: Awaited<ReturnType<typeof open>>, text: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text().includes(text))
  if (!button) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return button
}
