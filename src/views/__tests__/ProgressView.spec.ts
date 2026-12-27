import { describe, expect, it } from 'vitest'

import { setLocale } from '@/i18n'
import { de } from '@/i18n/de'
import type { Entry } from '@/api/types'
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

  it('zeigt Abzeichen in der Reihenfolge des Sheets mit Voraussetzung und Fortschritt', async () => {
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.badges.summary(1, 16))
    const cards = wrapper.findAll('.badge-card')
    expect(cards.map((card) => card.get('.badge-card__name').text()).slice(0, 4)).toEqual([
      'Klappe, die Erste!',
      'Vorspann vorbei',
      'Zurückspulen',
      'Kleine Tüte Popcorn',
    ])
    expect(cards[0]?.classes()).toContain('badge-card--earned')
    expect(cards[0]?.text()).toContain('Den ersten Film als gesehen eintragen')
    const ten = cards[3]
    expect(ten?.text()).toContain('10 Filme gesehen')
    expect(ten?.text()).toContain(de.badges.progress(1, 10))
    expect(ten?.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('1')
    expect(ten?.get('.badge-card__points').text()).toBe(de.badges.points(25))
    const level = cards.find((card) => card.text().includes('Stammplatz'))
    expect(level?.find('.badge-card__points').exists()).toBe(false)
    // Cosmetics sind noch mit keinem Meilenstein verbunden
    expect(wrapper.find('.badge-card__reward').exists()).toBe(false)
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
    const cards = wrapper.findAll('.badge-card')

    expect(cards[0]?.get('.badge-icon img').attributes('src')).toContain('first-movie')
    expect(cards[0]?.find('.badge-icon--earned').exists()).toBe(true)
    // Noch nicht erreicht: dasselbe Icon, aber ausgegraut
    expect(cards[1]?.find('.badge-icon--soon img').exists()).toBe(true)
    const uploaded = cards[3]
    expect(uploaded?.get('.badge-icon--open img').attributes('src')).toBe(
      'data:image/png;base64,AAAA',
    )
    // Lädt das hochgeladene nicht, springt das Icon der App ein
    await uploaded?.get('.badge-icon img').trigger('error')
    expect(uploaded?.get('.badge-icon img').attributes('src')).toContain('movies-10')
    const plain = cards.find((card) => card.text().includes('Marathon'))
    expect(plain?.find('.badge-icon img').exists()).toBe(false)
    expect(plain?.find('.badge-icon__medal').exists()).toBe(true)
    wrapper.unmount()
  })

  it('verrät versteckte Abzeichen erst, wenn man sie erreicht hat', async () => {
    const before = await open()
    expect(before.text()).not.toContain('Reine Zeitverschwendung')
    expect(before.text()).toContain(de.badges.hiddenLater)
    before.unmount()

    const own = db.entries.get(1) ?? []
    db.entries.set(
      1,
      own.map((entry) => (entry.status === 'WATCHED' ? { ...entry, rating: 0 } : entry)),
    )
    const wrapper = await open()

    const secret = wrapper
      .findAll('.badge-card')
      .find((card) => card.text().includes('Reine Zeitverschwendung'))
    expect(secret?.classes()).toContain('badge-card--earned')
    expect(secret?.text()).toContain(de.badges.hidden)
    expect(secret?.get('.badge-card__points').text()).toBe(de.badges.points(50))
    wrapper.unmount()
  })

  it('zeigt die Voraussetzung auf Englisch', async () => {
    setLocale('en')
    try {
      const wrapper = await open()
      expect(wrapper.findAll('.badge-card')[0]?.text()).toContain('Log your first movie as watched')
      wrapper.unmount()
    } finally {
      setLocale('de')
    }
  })

  it('zeigt Abzeichen für spätere Funktionen als „Kommt bald“ ohne Balken', async () => {
    const wrapper = await open()

    const quiz = wrapper.findAll('.badge-card').find((card) => card.text().includes('Pixel-Orakel'))
    expect(quiz?.classes()).toContain('badge-card--soon')
    expect(quiz?.text()).toContain(de.badges.comingSoon)
    expect(quiz?.find('[role="progressbar"]').exists()).toBe(false)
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

    const marathon = wrapper.findAll('.badge-card').find((card) => card.text().includes('Marathon'))
    expect(marathon?.classes()).toContain('badge-card--earned')
    wrapper.unmount()
  })
})
