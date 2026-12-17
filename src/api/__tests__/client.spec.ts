import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { createApiClient } from '../client'
import { ApiError, NETWORK_ERROR_MESSAGE } from '../errors'
import { fetchStatus } from '../status'
import { server } from '@/mocks/node'

const BASE = `${window.location.origin}/api`

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  server.resetHandlers()
})
afterAll(() => {
  server.close()
})

describe('createApiClient', () => {
  it('nutzt die Basis-URL aus der Konfiguration', async () => {
    const client = createApiClient({ baseUrl: BASE })

    const status = await fetchStatus(client)

    expect(status.version).toBe('mock')
  })

  it('sendet das Zugriffstoken als Bearer-Header', async () => {
    let header: string | null = null
    server.use(
      http.get(`${BASE}/status`, ({ request }) => {
        header = request.headers.get('Authorization')
        return HttpResponse.json({ name: 'x', version: '1', time: '' })
      }),
    )
    const client = createApiClient({ baseUrl: BASE, getAccessToken: () => 'abc' })

    await fetchStatus(client)

    expect(header).toBe('Bearer abc')
  })

  it('wandelt das Fehlerformat des Backends in einen ApiError', async () => {
    server.use(
      http.get(`${BASE}/status`, () =>
        HttpResponse.json(
          {
            status: 400,
            error: 'BAD_REQUEST',
            message: 'Eingabe ungültig.',
            path: '/api/status',
            fields: [{ field: 'q', message: 'zu kurz' }],
          },
          { status: 400 },
        ),
      ),
    )
    const client = createApiClient({ baseUrl: BASE })

    const error = await fetchStatus(client).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, message: 'Eingabe ungültig.' })
    expect((error as ApiError).fields).toHaveLength(1)
  })

  it('meldet einen Netzwerkfehler verständlich', async () => {
    server.use(http.get(`${BASE}/status`, () => HttpResponse.error()))
    const client = createApiClient({ baseUrl: BASE })

    const error = await fetchStatus(client).catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 0, message: NETWORK_ERROR_MESSAGE })
  })
})
