import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import { de } from '@/i18n/de'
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
})
