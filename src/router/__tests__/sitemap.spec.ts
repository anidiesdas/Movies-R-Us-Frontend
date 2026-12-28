import { createMemoryHistory } from 'vue-router'
import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { createHarness, settle, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'
import { createAppRouter } from '../index'
import {
  DEMO_ROOM_CODE,
  EVERYWHERE,
  lastMonth,
  NAVIGATION,
  PAGE_PLANS,
  PLANNED_ROUTES,
  type PlannedPage,
} from '../sitemap'

useMockServer()

/**
 * Routen, die bewusst nicht in der App verlinkt sind: die Fehlerseite und die Verwaltung, die das
 * Team direkt unter `/admin` aufruft
 */
const NOT_LINKED = new Set(['not-found', 'admin-login', 'admin'])

/** Knoten im Plan, die keine Route sind (das Profilmenü) */
const MENU = 'menu'

const router = createAppRouter(createMemoryHistory())
/** Weiterleitungen alter Pfade und die Layouts der Reiter haben keinen Namen */
const routeNames = router
  .getRoutes()
  .filter((route) => route.name !== undefined)
  .map((route) => String(route.name))
  .filter((name) => !NOT_LINKED.has(name))

function edges(): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>()
  const add = (from: string, to: string): void => {
    const targets = graph.get(from) ?? new Set<string>()
    targets.add(to)
    graph.set(from, targets)
  }
  for (const [from, targets] of Object.entries(NAVIGATION)) {
    for (const to of targets) {
      add(from, to)
    }
  }
  for (const page of Object.keys(PAGE_PLANS) as PlannedPage[]) {
    for (const link of PAGE_PLANS[page].links) {
      add(PLANNED_ROUTES[page], link.name)
    }
  }
  return graph
}

describe('Seitenplan', () => {
  it('verweist nur auf Routen, die es gibt', () => {
    const known = new Set([...routeNames, MENU])
    const unknown: string[] = []
    for (const [from, targets] of edges()) {
      unknown.push(...[from, ...targets].filter((name) => !known.has(name)))
    }
    expect(unknown).toEqual([])
  })

  it('erreicht jede Route von der Startseite aus', () => {
    const graph = edges()
    const reached = new Set<string>(['home'])
    const queue = ['home']
    while (queue.length > 0) {
      const current = queue.shift() ?? 'home'
      const next = [...(graph.get(current) ?? []), ...EVERYWHERE]
      for (const name of next) {
        if (!reached.has(name)) {
          reached.add(name)
          queue.push(name)
        }
      }
    }
    const missing = routeNames.filter((name) => !reached.has(name))
    expect(missing).toEqual([])
  })

  it('nimmt den Vormonat für den Beispiel-Rückblick', () => {
    expect(lastMonth(new Date(2026, 0, 15))).toBe('2025-12')
    expect(lastMonth(new Date(2026, 11, 19))).toBe('2026-11')
  })
})

/** Pfad zu jeder Platzhalter-Seite mit Beispielwerten */
const PLACEHOLDER_PATHS: Record<PlannedPage, string> = {
  onboarding: '/onboarding',
  onboardingSwipe: '/onboarding/swipe',
  discover: '/discover',
  trailers: '/trailers',
  thisOrThat: '/profile/this-or-that',
  tierList: '/profile/tier-list',
  scan: '/scan',
  stats: '/profile/stats',
  recap: '/profile/recap/2026-11',
  import: '/profile/import',
  screen: `/screen/${DEMO_ROOM_CODE}`,
  remote: `/join/${DEMO_ROOM_CODE}`,
}

describe('Platzhalter-Seiten', () => {
  it.each(Object.entries(PLACEHOLDER_PATHS))('%s zeigt Titel und Plan', async (page, path) => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)
    await visit(harness.router, path)
    await settle()

    expect(harness.router.currentRoute.value.name).toBe(PLANNED_ROUTES[page as PlannedPage])
    expect(wrapper.find('h1').exists()).toBe(true)
    expect(wrapper.text()).not.toContain(de.notFound.title)
    wrapper.unmount()
  })

  it('zeigt einen unbekannten Rückblick-Zeitraum als Fehlerseite', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/recap/irgendwann')

    expect(harness.router.currentRoute.value.name).toBe('not-found')
    wrapper.unmount()
  })

  it('lässt Gäste den Raum per Code betreten', async () => {
    const harness = createHarness()
    const wrapper = harness.mount(App)
    await visit(harness.router, `/join/${DEMO_ROOM_CODE}`)

    expect(harness.router.currentRoute.value.name).toBe('join')
    wrapper.unmount()
  })
})
