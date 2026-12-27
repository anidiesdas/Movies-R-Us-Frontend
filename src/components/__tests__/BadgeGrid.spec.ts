import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
import { createHarness, db, settle, useMockServer } from '@/__tests__/harness'

import BadgeGrid from '../BadgeGrid.vue'

useMockServer()

/** Vier Abzeichen, freigeschaltet in anderer Reihenfolge als im Sheet */
const EARNED = new Map([
  ['MARATHON', '2026-10-02T10:00:00Z'],
  ['MOVIES_50', '2026-12-01T10:00:00Z'],
  ['FIRST_MOVIE', '2026-10-05T10:00:00Z'],
  ['MOVIES_10', '2026-11-01T10:00:00Z'],
])

const MARATHON = 'Marathon'
const FIRST = 'Klappe, die Erste!'
const TEN = 'Kleine Tüte Popcorn'
const FIFTY = 'Mittlere Tüte Popcorn'

async function open(earned: Map<string, string> = EARNED) {
  db.badges.set(1, new Map(earned))
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(BadgeGrid)
  await settle()
  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof open>>

const names = (wrapper: Wrapper) => wrapper.findAll('h3').map((heading) => heading.text())
const pin = (wrapper: Wrapper, name: string) =>
  wrapper.get(`button[aria-label="${de.badges.pin(name)}"]`)

async function toggle(wrapper: Wrapper, name: string): Promise<void> {
  await pin(wrapper, name).trigger('click')
  await settle()
}

describe('BadgeGrid', () => {
  it('zeigt erreichte Abzeichen in der Reihenfolge des Freischaltens', async () => {
    const wrapper = await open()

    expect(names(wrapper)).toEqual([MARATHON, FIRST, TEN, FIFTY])
    expect(wrapper.text()).toContain(de.badges.pinned(0, 3))
    wrapper.unmount()
  })

  it('stellt angepinnte nach vorne, behält den Fokus und löst sie wieder', async () => {
    const wrapper = await open()

    await toggle(wrapper, FIFTY)
    await toggle(wrapper, FIRST)

    expect(names(wrapper)).toEqual([FIFTY, FIRST, MARATHON, TEN])
    expect(pin(wrapper, FIFTY).attributes('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(pin(wrapper, FIRST).element)
    expect(db.pins.get(1)).toEqual(['MOVIES_50', 'FIRST_MOVIE'])

    await toggle(wrapper, FIFTY)

    expect(names(wrapper)).toEqual([FIRST, MARATHON, TEN, FIFTY])
    wrapper.unmount()
  })

  it('sperrt weitere Nadeln, wenn drei angepinnt sind', async () => {
    db.pins.set(1, ['MOVIES_10', 'MOVIES_50', 'MARATHON'])
    const wrapper = await open()

    expect(names(wrapper)).toEqual([TEN, FIFTY, MARATHON, FIRST])
    expect(pin(wrapper, FIRST).attributes('disabled')).toBeDefined()
    expect(pin(wrapper, TEN).attributes('disabled')).toBeUndefined()
    expect(wrapper.text()).toContain(de.badges.pinsFull)
    wrapper.unmount()
  })

  it('meldet, wenn das Anpinnen nicht klappt, und lässt alles, wie es war', async () => {
    const wrapper = await open()
    server.use(http.put('*/api/me/badges/pins', () => HttpResponse.json({}, { status: 500 })))

    await toggle(wrapper, FIFTY)

    expect(wrapper.get('[role="alert"]').text()).toBe(de.badges.pinError)
    expect(names(wrapper)).toEqual([MARATHON, FIRST, TEN, FIFTY])
    wrapper.unmount()
  })

  it('sagt ohne Abzeichen, wie man das erste bekommt', async () => {
    db.entries.set(1, [])
    const wrapper = await open(new Map())

    expect(wrapper.text()).toContain(de.badges.profileEmpty)
    expect(wrapper.find('ul').exists()).toBe(false)
    wrapper.unmount()
  })

  it('klappt ab dem 13. Abzeichen die übrigen erst auf Wunsch auf', async () => {
    const template = db.milestones.find((milestone) => milestone.key === 'MARATHON')
    if (!template) {
      throw new Error('Marathon fehlt in den Mocks')
    }
    // Die XP der vielen Abzeichen sollen keine Level-Abzeichen auslösen
    db.milestones = db.milestones.filter((milestone) => milestone.type !== 'LEVEL_REACHED')
    const many = new Map<string, string>()
    for (let index = 0; index < 13; index += 1) {
      const key = `EXTRA_${String(index)}`
      db.milestones.push({ ...template, key, nameDe: key })
      many.set(key, `2026-09-${String(index + 10)}T10:00:00Z`)
    }
    // Dazu kommt „Klappe, die Erste!“ aus der Filmliste
    const wrapper = await open(many)
    expect(names(wrapper)).toHaveLength(12)

    const button = wrapper.findAll('button').find((one) => one.text() === de.badges.showAll(14))
    await button?.trigger('click')

    expect(names(wrapper)).toHaveLength(14)
    expect(names(wrapper).at(-1)).toBe(FIRST)
    wrapper.unmount()
  })
})
