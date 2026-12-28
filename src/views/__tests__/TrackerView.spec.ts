import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { createHarness, db, settle, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openList(path = '/list') {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, path)
  return { harness, wrapper }
}

describe('TrackerView', () => {
  it('zeigt gesehene Filme mit Datum, Bewertung und Zahlen', async () => {
    const { wrapper } = await openList()

    expect(wrapper.get('h1').text()).toBe(de.tracker.title)
    const item = wrapper.get('.tracker-view__item')
    expect(item.text()).toContain('Chihiros Reise ins Zauberland')
    expect(item.get('time').attributes('datetime')).toBe('2026-11-21')
    expect(item.text()).toContain('Gesehen am 21.11.2026')
    expect(item.text()).toContain(de.tracker.points(9))
    expect(wrapper.get('.tracker-view__stats').text()).toContain('9,0')
    wrapper.unmount()
  })

  it('zeigt die Watchlist mit dem Zeitpunkt des Speicherns', async () => {
    const { wrapper } = await openList('/list?tab=WATCHLIST')

    const tab = wrapper.get('[role="tab"][aria-selected="true"]')
    expect(tab.text()).toContain(de.tracker.tabs.WATCHLIST)
    expect(wrapper.get('.tracker-view__item').text()).toMatch(/Gespeichert am 02\.12\.2026/)
    wrapper.unmount()
  })

  it('hat nur die Reiter „Gesehen“ und „Watchlist“, keinen für abgebrochene Filme', async () => {
    const { wrapper } = await openList('/list?tab=DROPPED')

    const tabs = wrapper.findAll('[role="tab"]').map((tab) => tab.text())
    expect(tabs).toHaveLength(2)
    expect(tabs[0]).toContain(de.tracker.tabs.WATCHED)
    expect(tabs[1]).toContain(de.tracker.tabs.WATCHLIST)
    // Eine alte Adresse mit ?tab=DROPPED landet bei „Gesehen“
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toContain(
      de.tracker.tabs.WATCHED,
    )
    wrapper.unmount()
  })

  it('wechselt den Reiter per Pfeiltaste', async () => {
    const { harness, wrapper } = await openList()

    await wrapper
      .get('[role="tab"][aria-selected="true"]')
      .trigger('keydown', { key: 'ArrowRight' })
    await settle()

    expect(harness.router.currentRoute.value.query.tab).toBe('WATCHLIST')
    wrapper.unmount()
  })

  it('markiert einen Watchlist-Film als gesehen, ohne zweiten Eintrag', async () => {
    const { wrapper } = await openList('/list?tab=WATCHLIST')

    const button = wrapper
      .findAll('button')
      .find((candidate) => candidate.text().includes(de.entry.markWatched))
    await button?.trigger('click')
    await settle()

    const stored = db.entries.get(1) ?? []
    expect(stored).toHaveLength(2)
    expect(stored.find((entry) => entry.id === 12)?.status).toBe('WATCHED')
    expect(wrapper.text()).toContain(de.tracker.empty.WATCHLIST)
    wrapper.unmount()
  })

  it('entfernt einen Eintrag', async () => {
    const { wrapper } = await openList()

    await wrapper
      .get(`[aria-label="${de.tracker.remove('Chihiros Reise ins Zauberland')}"]`)
      .trigger('click')
    expect(db.entries.get(1)?.some((entry) => entry.id === 11)).toBe(true)
    await wrapper.get('.confirm-dialog__body').trigger('submit')
    await settle()

    expect(db.entries.get(1)?.some((entry) => entry.id === 11)).toBe(false)
    expect(wrapper.text()).toContain(de.tracker.empty.WATCHED)
    wrapper.unmount()
  })

  it('zeigt Level und XP und meldet XP und Abzeichen nach „nochmal gesehen“', async () => {
    const { wrapper } = await openList()
    // Chihiro: gesehen (10), bewertet (4) und Abzeichen „Klappe, die Erste!“ (25)
    expect(wrapper.get('.tracker-view__level').text()).toBe(de.xp.badge(1, 39))

    // Nochmal gesehen (3), dazu das Abzeichen „Zurückspulen“ (25)
    const button = wrapper
      .findAll('button')
      .find((candidate) => candidate.text().includes(de.entry.rewatch))
    await button?.trigger('click')
    await settle()

    expect(wrapper.text()).toContain(de.entry.rewatchCount(1))
    expect(wrapper.get('.xp-toast').text()).toContain(de.xp.gained(28))
    expect(wrapper.get('.xp-toast').text()).toContain(de.badges.earnedToast('Zurückspulen'))
    expect(wrapper.get('.tracker-view__level').text()).toBe(de.xp.badge(2, 67))
    wrapper.unmount()
  })
})
