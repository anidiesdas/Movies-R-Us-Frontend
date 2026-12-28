import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'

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

/** Auswahlfeld über den sichtbaren Text seines Labels, z. B. „Netz“ */
function radio(wrapper: Wrapper, text: string) {
  const label = wrapper.findAll('main label').find((candidate) => candidate.text().trim() === text)
  if (!label) {
    throw new Error(`Auswahl „${text}“ fehlt`)
  }
  return label.get('input[type="radio"]')
}

/** Knöpfe zum Auswählen (Genres, Stichwörter, Jahrzehnte) erkennt man an `aria-pressed` */
function pressables(wrapper: Wrapper) {
  return wrapper.findAll('main button[aria-pressed]')
}

/** Text aller dauerhaften Live-Regionen der Seite */
function announced(wrapper: Wrapper): string {
  return wrapper
    .findAll('main [aria-live="polite"]')
    .map((region) => region.text())
    .join(' ')
}

describe('TasteProfileView', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('fasst den Geschmack in einem Satz zusammen und nennt die Grundlage', async () => {
    const { wrapper } = await openTaste()
    const text = wrapper.get('main').text()

    // Im Reiter „Geschmack“ trägt der Kopf von „Mein Profil“ die h1
    expect(wrapper.get('h2.taste-profile__title').text()).toBe(de.taste.title)
    const marks = wrapper.findAll('main mark').map((mark) => mark.text())
    // Animation, Familie und Fantasy kommen alle von Chihiro; bei Gleichstand gilt wie im Backend
    // der Schlüssel, und „10751“ (Familie) steht vor „14“ und „16“
    expect(marks).toEqual(['Familie', '2000ern', 'Hayao Miyazaki'])
    expect(text).toContain(de.taste.basis.rated(1))
    expect(text).toContain(de.taste.basis.watchlist(1))
    expect(text).toContain(de.taste.spotlight.title)
    const spotlight = wrapper.get('svg[role="img"]').attributes('aria-label')
    expect(spotlight).toContain(`Familie (${de.taste.tiers.love})`)
    expect(spotlight).toContain(`Animation (${de.taste.tiers.love})`)
    expect(pressables(wrapper)).toHaveLength(6)
    wrapper.unmount()
  })

  it('stapelt die prägenden Filme neben der Überschrift: Bewertetes vor der Watchlist', async () => {
    const { wrapper } = await openTaste()
    await settle()

    const stack = wrapper.get(`[aria-label="${de.taste.posters}"]`)
    expect(stack.findAll('a').map((link) => link.attributes('aria-label'))).toEqual([
      'Chihiros Reise ins Zauberland',
      'Parasite',
    ])
    expect(stack.get('a').attributes('href')).toBe('/movie/129')
    wrapper.unmount()
  })

  it('stapelt schlecht bewertete Filme nicht als prägend', async () => {
    const own = db.entries.get(1) ?? []
    db.entries.set(
      1,
      own.map((entry) => (entry.id === 11 ? { ...entry, rating: 2 } : entry)),
    )
    const { wrapper } = await openTaste()
    await settle()

    const stack = wrapper.get(`[aria-label="${de.taste.posters}"]`)
    expect(stack.findAll('a').map((link) => link.attributes('aria-label'))).toEqual(['Parasite'])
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

  it('stellt die Kapitel am breiten Bildschirm untereinander, dann gehen Pfeil hoch und runter', async () => {
    const press = async (wrapper: Wrapper, key: string) => {
      await wrapper.get('[role="tab"][aria-selected="true"]').trigger('keydown', { key })
      await settle()
    }
    const setWide = (wide: boolean) =>
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: wide && query.includes('64rem'),
        addEventListener: vi.fn<() => void>(),
        removeEventListener: vi.fn<() => void>(),
      }))
    setWide(false)
    const narrow = await openTaste()
    expect(narrow.wrapper.get('[role="tablist"]').attributes('aria-orientation')).toBe('horizontal')
    await press(narrow.wrapper, 'ArrowDown')
    expect(narrow.harness.router.currentRoute.value.query.chapter).toBeUndefined()
    narrow.wrapper.unmount()

    setWide(true)
    const wide = await openTaste()
    expect(wide.wrapper.get('[role="tablist"]').attributes('aria-orientation')).toBe('vertical')
    await press(wide.wrapper, 'ArrowDown')
    expect(wide.harness.router.currentRoute.value.query.chapter).toBe('genres')
    await press(wide.wrapper, 'ArrowUp')
    expect(wide.harness.router.currentRoute.value.query.chapter).toBeUndefined()
    wide.wrapper.unmount()
  })

  it('zeigt Genres als Waage und als Netz, ein Klick nennt Einschätzung und Gewicht', async () => {
    const { wrapper } = await openTaste('/taste?chapter=genres')

    expect(pressables(wrapper)).toHaveLength(6)
    await buttonByText(wrapper, 'Drama').trigger('click')
    expect(announced(wrapper)).toContain('Drama')
    // Drama kommt nur von Parasite auf der Watchlist (0,5) gegen Chihiro mit 9 Punkten (0,8):
    // Anteil 0,65 bleibt unter der Schwelle 0,66 für „Liebst du“
    expect(announced(wrapper)).toContain(de.taste.tiers.like)

    await radio(wrapper, de.taste.genres.views.radar).setValue(true)
    await settle()
    const web = wrapper
      .findAll('svg[role="img"]')
      .find((svg) => svg.attributes('aria-label')?.startsWith('Netz deiner Genres'))
    expect(web?.attributes('aria-label')).toContain('Drama')
    expect(pressables(wrapper)).toHaveLength(6)
    wrapper.unmount()
  })

  it('reist durch die Jahrzehnte und beginnt beim Lieblingsjahrzehnt', async () => {
    const { wrapper } = await openTaste('/taste?chapter=decades')

    expect(announced(wrapper)).toContain(de.taste.decade(2000))
    expect(announced(wrapper)).toContain(de.taste.decades.yours)
    const slider = wrapper.get('input[type="range"]')
    expect(slider.attributes('aria-valuetext')).toBe(de.taste.decade(2000))
    await slider.setValue('1')
    await settle()
    expect(announced(wrapper)).toContain(de.taste.decade(2010))
    expect(slider.attributes('aria-valuetext')).toBe(de.taste.decade(2010))
    wrapper.unmount()
  })

  it('filtert die Stichwörter und mischt sie neu', async () => {
    const { wrapper } = await openTaste('/taste?chapter=keywords')

    expect(pressables(wrapper).length).toBeGreaterThan(3)
    await buttonByText(wrapper, de.taste.keywords.shuffle).trigger('click')
    expect(pressables(wrapper).length).toBeGreaterThan(3)
    await buttonByText(wrapper, 'witch').trigger('click')
    expect(announced(wrapper)).toContain('witch')
    await radio(wrapper, de.taste.keywords.filters.dislikes).setValue(true)
    await settle()
    expect(wrapper.text()).toContain(de.taste.keywords.empty)
    wrapper.unmount()
  })

  it('sucht eine Person aus dem Abspann auf der Startseite', async () => {
    const { harness, wrapper } = await openTaste('/taste?chapter=people')

    expect(wrapper.text()).toContain(de.taste.people.directors)
    const person = buttonByText(wrapper, 'Hayao Miyazaki')
    // Der Name steht im Namen des Knopfs nur einmal
    expect(person.attributes('aria-label')).toBe(
      `${de.taste.people.search('Hayao Miyazaki')}, ${de.taste.tiers.love}`,
    )
    await person.trigger('click')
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

  it('bittet um deutlichere Punkte, wenn alle Bewertungen neutral sind', async () => {
    const own = db.entries.get(1) ?? []
    db.entries.set(
      1,
      own.filter((entry) => entry.id === 11).map((entry) => ({ ...entry, rating: 5 })),
    )
    const { wrapper } = await openTaste()

    expect(wrapper.text()).toContain(de.taste.neutral)
    expect(wrapper.text()).not.toContain(de.taste.empty)
    wrapper.unmount()
  })

  it('meldet einen Fehler und lädt auf Wunsch erneut', async () => {
    server.use(http.get('*/api/me/taste-profile', () => HttpResponse.error()))
    const { wrapper } = await openTaste()

    expect(wrapper.get('[role="alert"]').text()).toContain(de.taste.error)
    expect(wrapper.find(`[aria-label="${de.taste.posters}"]`).exists()).toBe(false)
    server.resetHandlers()
    await buttonByText(wrapper, de.taste.retry).trigger('click')
    await settle()
    expect(wrapper.findAll('main mark').map((mark) => mark.text())).toContain('Familie')
    wrapper.unmount()
  })
})
