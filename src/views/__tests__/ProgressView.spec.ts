import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { setLocale } from '@/i18n'
import { de } from '@/i18n/de'
import type { Entry } from '@/api/types'
import { server } from '@/mocks/node'
import { createHarness, db, settle, useMockServer } from '@/__tests__/harness'

import ProgressView from '../ProgressView.vue'

useMockServer()

async function open() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(ProgressView)
  await settle()
  return wrapper
}

describe('ProgressView', () => {
  it('zeigt Level, XP und was bis zum nächsten Level fehlt', async () => {
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.progress.level(1))
    // 14 XP aus der Filmliste und 25 XP für „Klappe, die Erste!“
    expect(wrapper.text()).toContain(de.progress.xpTotal(39))
    expect(wrapper.text()).toContain(de.progress.toNext(11, 2))
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('78')
    wrapper.unmount()
  })

  it('zeigt das Spielfeld der Welt mit aktuellem Feld und Belohnungsfeldern', async () => {
    db.bonusXp.set(1, 200)
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.progress.world(1, 'Kinosaal'))
    const fields = wrapper.findAll('.progress-view__field')
    expect(fields).toHaveLength(10)
    // 239 XP: Level 5 (ab 210 XP); das Abzeichen für Level 5 bringt nichts dazu
    expect(fields[4]?.attributes('aria-current')).toBe('step')
    expect(fields[4]?.classes()).toContain('progress-view__field--reward')
    expect(fields.filter((field) => field.classes('progress-view__field--done'))).toHaveLength(4)
    wrapper.unmount()
  })

  it('zeigt in Welt 2 die Felder 11 bis 20', async () => {
    db.bonusXp.set(1, 700)
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.progress.world(2, 'Autokino'))
    expect(wrapper.findAll('.progress-view__field-number').map((field) => field.text())[0]).toBe(
      '11',
    )
    wrapper.unmount()
  })

  it('zeigt Abzeichen je Kategorie mit Anzahl, Voraussetzung und Fortschritt', async () => {
    const wrapper = await open()

    // 17 sichtbare und 2 versteckte
    expect(wrapper.text()).toContain(de.badges.summary(1, 19))
    const groups = wrapper.findAll('.badge-collection')
    expect(groups.map((group) => group.get('h3').text())).toEqual([
      'Dein Weg',
      'Filme sammeln',
      'Genres',
      'Filmreihen',
      'Vielfalt',
      'Besondere Momente',
      'Gemeinsam',
      'Versteckt',
    ])
    const movies = groups[1]
    expect(movies?.get('.badge-collection__count').text()).toBe(de.badges.unlocked(1, 6))
    const tiles = movies?.findAll('.badge-tile') ?? []
    expect(tiles.map((tile) => tile.get('.badge-tile__name').text()).slice(0, 3)).toEqual([
      'Klappe, die Erste!',
      'Zurückspulen',
      'Kleine Tüte Popcorn',
    ])
    expect(tiles[0]?.classes()).toContain('badge-tile--earned')
    expect(tiles[0]?.get('[role="tooltip"]').text()).toContain(
      'Den ersten Film als gesehen eintragen',
    )
    const ten = tiles[2]?.get('[role="tooltip"]')
    expect(ten?.text()).toContain('10 Filme gesehen')
    expect(ten?.text()).toContain(de.badges.progress(1, 10))
    expect(ten?.get('.badge-tile__points').text()).toBe(de.badges.points(25))
    const level = groups[0]
      ?.findAll('.badge-tile')
      .find((tile) => tile.text().includes('Stammplatz'))
    expect(level?.find('.badge-tile__points').exists()).toBe(false)
    // Cosmetics sind noch mit keinem Meilenstein verbunden
    expect(wrapper.find('.badge-tile__reward').exists()).toBe(false)
    wrapper.unmount()
  })

  it('zeigt Icons der App, ein hochgeladenes geht vor, ohne Icon ein Pokal', async () => {
    const ten = db.milestones.find((milestone) => milestone.key === 'MOVIES_10')
    if (ten) {
      ten.imageUrl = 'data:image/png;base64,AAAA'
    }
    const marathon = db.milestones.find((milestone) => milestone.key === 'MARATHON')
    if (marathon) {
      marathon.key = 'OHNE_ICON'
    }
    const wrapper = await open()
    const cards = wrapper.findAll('.badge-tile')
    const card = (name: string) => cards.find((tile) => tile.text().includes(name))

    expect(card('Klappe, die Erste!')?.get('.badge-icon img').attributes('src')).toContain(
      'first-movie',
    )
    expect(card('Klappe, die Erste!')?.find('.badge-icon--earned').exists()).toBe(true)
    // Noch nicht erreicht: dasselbe Icon, aber ausgegraut
    expect(card('Vorspann vorbei')?.find('.badge-icon--soon img').exists()).toBe(true)
    const uploaded = card('Kleine Tüte Popcorn')
    expect(uploaded?.get('.badge-icon--open img').attributes('src')).toBe(
      'data:image/png;base64,AAAA',
    )
    // Lädt das hochgeladene nicht, springt das Icon der App ein
    await uploaded?.get('.badge-icon img').trigger('error')
    expect(uploaded?.get('.badge-icon img').attributes('src')).toContain('movies-10')
    const plain = card('Marathon')
    expect(plain?.find('.badge-icon img').exists()).toBe(false)
    expect(plain?.find('.badge-icon__medal').exists()).toBe(true)
    wrapper.unmount()
  })

  it('sammelt versteckte Abzeichen für sich und verrät sie erst, wenn man sie erreicht hat', async () => {
    const before = await open()
    const closed = before.findAll('.badge-collection').at(-1)
    expect(before.text()).not.toContain('Reine Zeitverschwendung')
    expect(closed?.get('h3').text()).toBe(de.badges.hiddenCategory)
    expect(closed?.get('.badge-collection__count').text()).toBe(de.badges.unlocked(0, 2))
    expect(closed?.findAll('.badge-tile--secret')).toHaveLength(2)
    expect(closed?.text()).toContain(de.badges.secretHint)
    before.unmount()

    const own = db.entries.get(1) ?? []
    db.entries.set(
      1,
      own.map((entry) => (entry.status === 'WATCHED' ? { ...entry, rating: 0 } : entry)),
    )
    const wrapper = await open()

    const hidden = wrapper.findAll('.badge-collection').at(-1)
    expect(hidden?.get('.badge-collection__count').text()).toBe(de.badges.unlocked(1, 2))
    expect(hidden?.findAll('.badge-tile--secret')).toHaveLength(1)
    const secret = hidden?.get('.badge-tile--earned')
    expect(secret?.text()).toContain('Reine Zeitverschwendung')
    expect(secret?.get('.badge-tile__points').text()).toBe(de.badges.points(50))
    wrapper.unmount()
  })

  it('meldet, wenn die Kategorien nicht laden', async () => {
    server.use(
      http.get('*/api/me/badges/categories', () =>
        HttpResponse.json({ status: 500 }, { status: 500 }),
      ),
    )
    const wrapper = await open()

    expect(wrapper.get('[role="alert"]').text()).toBe(de.badges.error)
    expect(wrapper.find('.badge-collection').exists()).toBe(false)
    wrapper.unmount()
  })

  it('zeigt die Voraussetzung auf Englisch', async () => {
    setLocale('en')
    try {
      const wrapper = await open()
      expect(wrapper.get('.badge-tile--earned').text()).toContain('Log your first movie as watched')
      wrapper.unmount()
    } finally {
      setLocale('de')
    }
  })

  it('zeigt Abzeichen für spätere Funktionen als „Kommt bald“ ohne Balken', async () => {
    const wrapper = await open()

    const quiz = wrapper.findAll('.badge-tile').find((card) => card.text().includes('Pixel-Orakel'))
    expect(quiz?.classes()).toContain('badge-tile--soon')
    expect(quiz?.text()).toContain(de.badges.comingSoon)
    expect(quiz?.find('.badge-tile__bar').exists()).toBe(false)
    wrapper.unmount()
  })

  it('zählt einen Marathon, wenn drei Filme am selben Tag gesehen wurden', async () => {
    const own = db.entries.get(1) ?? []
    const day = own[0]?.watchedOn ?? '2026-11-21'
    const copy = (tmdbId: number, id: number): Entry => ({
      ...(own[0] as Entry),
      id,
      tmdbId,
      watchedOn: day,
    })
    db.entries.set(1, [...own, copy(157336, 901), copy(120, 902)])
    const wrapper = await open()

    const marathon = wrapper.findAll('.badge-tile').find((card) => card.text().includes('Marathon'))
    expect(marathon?.classes()).toContain('badge-tile--earned')
    wrapper.unmount()
  })
})
