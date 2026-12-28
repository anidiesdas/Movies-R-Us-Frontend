import { setupWorker } from 'msw/browser'

import { loadDemoData } from './demo'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)

// Playwright rechnet mit den wenigen festen Daten; sonst zeigt die App volle Listen
if (import.meta.env.MODE !== 'e2e') {
  loadDemoData()
}
