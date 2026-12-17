import { createApp, type Component } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, type Pinia } from 'pinia'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { createMemoryHistory, type Router } from 'vue-router'

import { type ApiClient, createApiClient } from '@/api/client'
import { API_CLIENT, APP_CONFIG } from '@/api/injection'
import { db, MOCK_PASSWORD, resetMockDb } from '@/mocks/data'
import { server } from '@/mocks/node'
import { createAppRouter } from '@/router'
import { useAuthStore } from '@/stores/auth'

// jsdom kennt modale Dialoge noch nicht; für die Tests reicht das open-Attribut
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
}

/** Basis-URL der Tests; die Mock-Handler passen zu jeder Basis */
export const BASE = `${window.location.origin}/api`

export const MOCK_EMAIL = 'ani@example.org'

/** Startet den MSW-Server für eine Testdatei und setzt die Mock-Daten nach jedem Test zurück */
export function useMockServer(): void {
  beforeAll(() => {
    server.listen({ onUnhandledFrame: 'error' })
  })
  afterEach(() => {
    server.resetHandlers()
    resetMockDb()
    localStorage.clear()
  })
  afterAll(() => {
    server.close()
  })
}

export interface Harness {
  pinia: Pinia
  client: ApiClient
  router: Router
  /** Meldet die Beispielperson aus den Mocks an */
  signIn: () => Promise<void>
  mount: (component: Component, props?: Record<string, unknown>) => VueWrapper
}

/**
 * Baut App-Kontext wie in main.ts: echter HTTP-Client gegen MSW, Pinia, Router mit
 * Memory-History. Stores lassen sich außerhalb von Komponenten nutzen.
 */
export function createHarness(): Harness {
  const pinia = createPinia()
  const auth = () => useAuthStore(pinia)
  const client = createApiClient({
    baseUrl: BASE,
    getAccessToken: () => auth().accessToken,
    refreshSession: () => auth().refresh(),
    onSessionExpired: () => {
      auth().clear()
    },
  })
  const config = { apiBaseUrl: BASE, useMocks: true }

  // Hilfs-App, damit Stores per inject an den Client kommen
  const host = createApp({})
  host.provide(API_CLIENT, client)
  host.provide(APP_CONFIG, config)
  host.use(pinia)

  const router = createAppRouter(createMemoryHistory())
  window.scrollTo = () => undefined

  return {
    pinia,
    client,
    router,
    signIn: () => auth().login({ email: MOCK_EMAIL, password: MOCK_PASSWORD }),
    mount: (component, props = {}) =>
      mount(component, {
        props,
        attachTo: document.body,
        global: {
          plugins: [pinia, router],
          provide: { [API_CLIENT as symbol]: client, [APP_CONFIG as symbol]: config },
        },
      }),
  }
}

/** Navigiert und wartet, bis alle Mock-Antworten verarbeitet sind */
export async function visit(router: Router, path: string): Promise<void> {
  await router.push(path)
  await router.isReady()
  await settle()
}

/** Wartet auf Promises, Mock-Antworten, nachgeladene Views und Vue-Updates */
export async function settle(rounds = 8): Promise<void> {
  for (let round = 0; round < rounds; round += 1) {
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
}

/** Wartet, bis eine Bedingung erfüllt ist, z. B. ein Seitenwechsel mit nachgeladener View */
export async function until(condition: () => boolean, timeoutMs = 3000): Promise<void> {
  const start = Date.now()
  while (!condition()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('Bedingung wurde nicht rechtzeitig erfüllt')
    }
    await settle(1)
  }
  await settle()
}

export { db }
