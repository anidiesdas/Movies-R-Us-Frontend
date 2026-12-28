import { http } from 'msw'
import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { problem } from '@/mocks/http'
import { server } from '@/mocks/node'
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

/** Macht Chihiro (Eintrag 11) zu einem gesehenen Film ohne Bewertung */
function unrateChihiro(): void {
  const own = db.entries.get(1) ?? []
  db.entries.set(
    1,
    own.map((entry) => (entry.id === 11 ? { ...entry, rating: null } : entry)),
  )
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

  it('zeigt „Unbewertet“ nur, solange es gesehene Filme ohne Punkte gibt', async () => {
    const { wrapper } = await openList()
    const tabs = () => wrapper.findAll('[role="tab"]').map((tab) => tab.text())

    expect(tabs().some((tab) => tab.startsWith(de.tracker.tabs.UNRATED))).toBe(false)
    wrapper.unmount()

    unrateChihiro()
    const second = await openList()
    const labels = second.wrapper.findAll('[role="tab"]').map((tab) => tab.text())
    expect(labels[1]).toBe(`${de.tracker.tabs.UNRATED} 1`)
    second.wrapper.unmount()
  })

  it('bewertet einen Film direkt in „Unbewertet“ mit Punkten, danach ist alles bewertet', async () => {
    unrateChihiro()
    const { wrapper } = await openList('/list?tab=UNRATED')

    expect(wrapper.text()).toContain(de.tracker.unratedIntro(4))
    const item = wrapper.get('.tracker-view__item')
    expect(item.text()).toContain('Chihiros Reise ins Zauberland')
    expect(item.get('[role="group"]').attributes('aria-label')).toBe(
      de.tracker.rate('Chihiros Reise ins Zauberland'),
    )

    await item.get('[data-value="8"]').trigger('click')
    await settle()

    expect(db.entries.get(1)?.find((entry) => entry.id === 11)?.rating).toBe(8)
    expect(wrapper.get('.tracker-view__panel [role="status"]').text()).toContain(
      de.tracker.rated('Chihiros Reise ins Zauberland', de.tracker.points(8)),
    )
    // Wie im Backend bringt die erste Bewertung 4 XP; der Film bleibt kurz für die Rückmeldung
    expect(wrapper.get('.xp-toast').text()).toContain(de.xp.gained(4))
    expect(wrapper.get('.points-rating__burst').text()).toBe(de.xp.gained(4))
    expect(wrapper.findAll('.points-rating__step:disabled')).toHaveLength(11)

    await new Promise((resolve) => setTimeout(resolve, 800))
    await settle()
    expect(wrapper.text()).toContain(de.tracker.empty.UNRATED)
    wrapper.unmount()
  })

  it('nimmt auch 0 Punkte als Bewertung an', async () => {
    unrateChihiro()
    const { wrapper } = await openList('/list?tab=UNRATED')

    await wrapper.get('.tracker-view__item [data-value="0"]').trigger('click')
    await settle()

    expect(db.entries.get(1)?.find((entry) => entry.id === 11)?.rating).toBe(0)
    wrapper.unmount()
  })

  it('lässt den Film stehen und meldet den Fehler, wenn das Speichern scheitert', async () => {
    unrateChihiro()
    server.use(
      http.put('*/api/me/entries/:id', () =>
        problem(409, 'Der Eintrag wurde inzwischen geändert.'),
      ),
    )
    const { wrapper } = await openList('/list?tab=UNRATED')

    await wrapper.get('.tracker-view__item [data-value="6"]').trigger('click')
    await settle()

    expect(db.entries.get(1)?.find((entry) => entry.id === 11)?.rating).toBeNull()
    expect(wrapper.get('[role="alert"]').text()).toContain('Der Eintrag wurde inzwischen geändert.')
    expect(wrapper.find('.tracker-view__item').exists()).toBe(true)
    expect(wrapper.findAll('.points-rating__step:disabled')).toHaveLength(0)
    wrapper.unmount()
  })
})
