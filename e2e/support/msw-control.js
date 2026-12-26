/**
 * Steuert die Mocks im Browser für Fehlerfälle in E2E-Tests. Playwright sieht Anfragen nicht, die
 * der Service Worker von MSW beantwortet (`page.route` greift dort nicht); deshalb laden die Tests
 * diese Datei über den Vite-Server in die Seite und legen Handler vor die normalen Mocks.
 * Läuft nur im Browser, nie in Node.
 */
import { http, HttpResponse } from 'msw'
import { worker } from '/src/mocks/browser.ts'

/**
 * Antwortet auf `method path` mit einem Fehler: Status im Fehlerformat des Backends oder
 * `'network'` für einen Netzwerkabbruch. `times` begrenzt, wie oft (Standard: immer).
 */
export function fail({ method, path, status, message, times }) {
  let left = times ?? Number.POSITIVE_INFINITY
  worker.use(
    http[method](path, () => {
      if (left <= 0) {
        return undefined
      }
      left -= 1
      return status === 'network'
        ? HttpResponse.error()
        : HttpResponse.json({ status, error: String(status), message, path: '' }, { status })
    }),
  )
}

/** Entfernt alle Fehler-Handler; danach antworten wieder die normalen Mocks */
export function heal() {
  worker.resetHandlers()
}
