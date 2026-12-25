import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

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

  it('wandelt Antworten ohne Fehlerformat in eine allgemeine Meldung', async () => {
    server.use(http.get(`${BASE}/status`, () => new HttpResponse('kaputt', { status: 502 })))
    const client = createApiClient({ baseUrl: BASE })

    const error = await fetchStatus(client).catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 502, message: NETWORK_ERROR_MESSAGE })
  })
})

describe('Erneuerung der Sitzung', () => {
  function protectedStatus(validToken: string) {
    server.use(
      http.get(`${BASE}/status`, ({ request }) =>
        request.headers.get('Authorization') === `Bearer ${validToken}`
          ? HttpResponse.json({ name: 'x', version: 'neu', time: '' })
          : HttpResponse.json(
              { status: 401, error: '401', message: 'Bitte anmelden.', path: '' },
              { status: 401 },
            ),
      ),
    )
  }

  it('erneuert bei 401 einmal für alle parallelen Anfragen und wiederholt sie', async () => {
    protectedStatus('neu')
    let token = 'alt'
    const refreshSession = vi.fn<() => Promise<boolean>>(async () => {
      await Promise.resolve()
      token = 'neu'
      return true
    })
    const client = createApiClient({ baseUrl: BASE, getAccessToken: () => token, refreshSession })

    const results = await Promise.all([fetchStatus(client), fetchStatus(client)])

    expect(results.map((status) => status.version)).toEqual(['neu', 'neu'])
    expect(refreshSession).toHaveBeenCalledTimes(1)
  })

  it('meldet eine abgelaufene Sitzung, wenn die Erneuerung scheitert', async () => {
    protectedStatus('neu')
    const onSessionExpired = vi.fn<() => void>()
    const client = createApiClient({
      baseUrl: BASE,
      getAccessToken: () => 'alt',
      refreshSession: () => Promise.reject(new Error('weg')),
      onSessionExpired,
    })

    const error = await fetchStatus(client).catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 401 })
    expect(onSessionExpired).toHaveBeenCalledOnce()
  })

  it('erneuert nicht bei Anfragen an die Anmeldung', async () => {
    const refreshSession = vi.fn<() => Promise<boolean>>(() => Promise.resolve(true))
    const client = createApiClient({ baseUrl: BASE, refreshSession })

    const error = await client
      .post('/auth/login', { email: 'x@example.org', password: 'falsch-falsch' })
      .catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 401 })
    expect(refreshSession).not.toHaveBeenCalled()
  })

  it('lässt das Token der Verwaltung stehen und erneuert dort keine Sitzung', async () => {
    let header: string | null = null
    server.use(
      http.get(`${BASE}/admin/milestones`, ({ request }) => {
        header = request.headers.get('Authorization')
        return HttpResponse.json(
          { status: 401, error: '401', message: 'Bitte anmelden.', path: '' },
          { status: 401 },
        )
      }),
    )
    const refreshSession = vi.fn<() => Promise<boolean>>(() => Promise.resolve(true))
    const client = createApiClient({
      baseUrl: BASE,
      getAccessToken: () => 'nutzer',
      refreshSession,
    })

    const error = await client
      .get('/admin/milestones', { headers: { Authorization: 'Bearer verwaltung' } })
      .catch((e: unknown) => e)

    expect(header).toBe('Bearer verwaltung')
    expect(error).toMatchObject({ status: 401 })
    expect(refreshSession).not.toHaveBeenCalled()
  })
})
