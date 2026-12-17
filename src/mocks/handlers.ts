import { http, HttpResponse } from 'msw'

import type { ServerStatus } from '@/api/status'

/** Pfade relativ zur Basis-URL, damit sie zu jedem VITE_API_BASE_URL passen */
export const handlers = [
  http.get('*/status', () =>
    HttpResponse.json<ServerStatus>({
      name: 'Movies "R" Us (Mock)',
      version: 'mock',
      time: new Date().toISOString(),
    }),
  ),
]
