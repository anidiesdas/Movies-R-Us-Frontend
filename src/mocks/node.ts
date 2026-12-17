import { setupServer } from 'msw/node'

import { handlers } from './handlers'

/** MSW für Vitest */
export const server = setupServer(...handlers)
