import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
import { useSearchStore } from '@/stores/search'
import { createHarness, db, settle, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openTaste(path = '/taste') {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, path)
  return { harness, wrapper }
}

type Wrapper = Awaited<ReturnType<typeof openTaste>>['wrapper']

function buttonByText(wrapper: Wrapper, text: string) {
  const button = wrapper
    .findAll('main button')
    .find((candidate) => candidate.text().trim().startsWith(text))
  if (!button) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return button
}

describe('TasteProfileView', () => {
  it('fasst den Geschmack in einem Satz zusammen und nennt die Grundlage', async () => {
    const { wrapper } = await openTaste()
    const text = wrapper.get('main').text()

    expect(wrapper.get('h1').text()).toBe(de.taste.title)
    const marks = wrapper.findAll('.taste-profile__mark').map((mark) => mark.text())
    expect(marks).toEqual(['Animation', '2000ern', 'Hayao Miyazaki'])
    expect(text).toContain(de.taste.basis.rated(1))
    expect(text).toContain(de.taste.basis.watchlist(1))
    expect(text).not.toContain(de.taste.basis.dropped(0))
    expect(text).toContain(de.taste.spotlight.title)
    expect(wrapper.findAll('.taste-spotlight__beam')).toHaveLength(6)
    wrapper.unmount()
  })

  it('stapelt die prägenden Filme neben der Überschrift: Bewertetes vor der Watchlist', async () => {
    const { wrapper } = await openTaste()
    await settle()

    const stack = wrapper.get('.taste-poster-stack')
    expect(stack.attributes('aria-label')).toBe(de.taste.posters)
    expect(stack.findAll('a').map((link) => link.attributes('aria-label'))).toEqual([
      'Chihiros Reise ins Zauberland',
      'Parasite',
    ])
    expect(stack.get('a').attributes('href')).toBe('/movie/129')
    wrapper.unmount()
  })

  it('wechselt die Kapitel per Pfeiltaste und merkt sich das Kapitel in der Adresse', async () => {
    const { harness, wrapper } = await openTaste()

    await wrapper
      .get('[role="tab"][aria-selected="true"]')
      .trigger('keydown', { key: 'ArrowRight' })
    await settle()

    expect(harness.router.currentRoute.value.query.chapter).toBe('genres')
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toContain(
      de.taste.chapters.genres,
    )
    expect(wrapper.text()).toContain(de.taste.genres.title)

    await wrapper.get('[role="tab"][aria-selected="true"]').trigger('keydown', { key: 'End' })
    await settle()
    expect(harness.router.currentRoute.value.query.chapter).toBe('people')
    wrapper.unmount()
  })

  it('zeigt Genres als Waage und als Netz, ein Klick nennt Einschätzung und Gewicht', async () => {
    const { wrapper } = await openTaste('/taste?chapter=genres')

    expect(wrapper.findAll('.taste-balance__row')).toHaveLength(6)
    await buttonByText(wrapper, 'Drama').trigger('click')
    expect(wrapper.get('.taste-balance__detail').text()).toContain('Drama')
    // Drama kommt nur von Parasite auf der Watchlist (0,5) gegen Chihiro mit 9 Punkten (0,8):
    // Anteil 0,65 bleibt unter der Schwelle 0,66 für „Liebst du“
    expect(wrapper.get('.taste-balance__detail').text()).toContain(de.taste.tiers.like)

    const radar = wrapper
      .findAll('.taste-balance__view input')
      .find((input) => (input.element as HTMLInputElement).value === 'radar')
    await radar?.setValue(true)
    await settle()
    expect(wrapper.find('.taste-balance__area').exists()).toBe(true)
    expect(wrapper.findAll('.taste-balance__point')).toHaveLength(6)
    wrapper.unmount()
  })

  it('reist durch die Jahrzehnte und beginnt beim Lieblingsjahrzehnt', async () => {
    const { wrapper } = await openTaste('/taste?chapter=decades')

    expect(wrapper.get('.taste-timeline__year').text()).toBe(de.taste.decade(2000))
    expect(wrapper.text()).toContain(de.taste.decades.yours)
    await wrapper.get('.taste-timeline__slider').setValue('1')
    await settle()
    expect(wrapper.get('.taste-timeline__year').text()).toBe(de.taste.decade(2010))
    wrapper.unmount()
  })

  it('filtert die Stichwörter und mischt sie neu', async () => {
    const { wrapper } = await openTaste('/taste?chapter=keywords')

    expect(wrapper.findAll('.taste-cloud__word').length).toBeGreaterThan(3)
    await buttonByText(wrapper, de.taste.keywords.shuffle).trigger('click')
    expect(wrapper.findAll('.taste-cloud__word').length).toBeGreaterThan(3)
    const dislikes = wrapper
      .findAll('.taste-cloud__filter input')
      .find((input) => (input.element as HTMLInputElement).value === 'dislikes')
    await dislikes?.setValue(true)
    await settle()
    expect(wrapper.text()).toContain(de.taste.keywords.empty)
    wrapper.unmount()
  })

  it('sucht eine Person aus dem Abspann auf der Startseite', async () => {
    const { harness, wrapper } = await openTaste('/taste?chapter=people')

    expect(wrapper.text()).toContain(de.taste.people.directors)
    await buttonByText(wrapper, 'Hayao Miyazaki').trigger('click')
    await settle()

    expect(harness.router.currentRoute.value.name).toBe('home')
    const search = useSearchStore(harness.pinia)
    expect(search.query).toBe('Hayao Miyazaki')
    expect(search.scope).toBe('people')
    expect(wrapper.find<HTMLInputElement>('input[type="search"]').element.value).toBe(
      'Hayao Miyazaki',
    )
    wrapper.unmount()
  })

  it('lädt zu Filmen ein, solange es noch keinen Geschmack gibt', async () => {
    db.entries.set(1, [])
    const { wrapper } = await openTaste()

    expect(wrapper.text()).toContain(de.taste.empty)
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('meldet einen Fehler und lädt auf Wunsch erneut', async () => {
    server.use(http.get('*/api/me/taste-profile', () => HttpResponse.error()))
    const { wrapper } = await openTaste()

    expect(wrapper.get('[role="alert"]').text()).toContain(de.taste.error)
    server.resetHandlers()
    await buttonByText(wrapper, de.taste.retry).trigger('click')
    await settle()
    expect(wrapper.find('.taste-profile__sentence').exists()).toBe(true)
    wrapper.unmount()
  })
})
