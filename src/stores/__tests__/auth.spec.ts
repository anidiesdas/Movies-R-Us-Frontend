import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'
import { MOCK_PASSWORD } from '@/mocks/data'
import { server } from '@/mocks/node'
import { isActiveRefreshToken, REUSE_GRACE_MS } from '@/mocks/sessions'
import { BASE, createHarness, db, MOCK_EMAIL, useMockServer } from '@/__tests__/harness'

import { REFRESH_LOCK, REFRESH_TOKEN_KEY, useAuthStore } from '../auth'

useMockServer()

describe('Auth-Store', () => {
  it('registriert ein Konto und merkt sich die Sitzung', async () => {
    const { pinia } = createHarness()
    const auth = useAuthStore(pinia)

    await auth.register({
      email: 'neu@example.org',
      password: 'lang-genug-123',
      username: 'neu.ling',
    })

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.user?.username).toBe('neu.ling')
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).not.toBeNull()
  })

  it('meldet falsche Zugangsdaten als Fehler', async () => {
    const { pinia } = createHarness()
    const auth = useAuthStore(pinia)

    await expect(auth.login({ email: MOCK_EMAIL, password: 'falsch-falsch' })).rejects.toThrow(
      ApiError,
    )
    expect(auth.isAuthenticated).toBe(false)
  })

  it('stellt die Sitzung mit dem gespeicherten Refresh-Token wieder her', async () => {
    const first = createHarness()
    await first.signIn()

    const second = createHarness()
    const auth = useAuthStore(second.pinia)
    const [restored, again] = await Promise.all([auth.restore(), auth.restore()])

    expect(restored).toBe(true)
    expect(again).toBe(true)
    expect(auth.user?.email).toBe(MOCK_EMAIL)
  })

  it('verwirft ein ungültiges Refresh-Token', async () => {
    localStorage.setItem(REFRESH_TOKEN_KEY, 'mock-refresh-999')
    const { pinia } = createHarness()
    const auth = useAuthStore(pinia)

    expect(await auth.restore()).toBe(false)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('meldet ohne gespeichertes Token nicht an', async () => {
    const { pinia } = createHarness()

    expect(await useAuthStore(pinia).refresh()).toBe(false)
  })

  it('speichert das Profil', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.updateProfile({ username: 'ani.k', country: 'AT', streamingServices: [8, 9] })

    expect(auth.user?.country).toBe('AT')
    expect(auth.user?.streamingServices).toEqual([8, 9])
  })

  it('meldet nach dem Passwortwechsel mit dem neuen Passwort an', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.changePassword({ currentPassword: MOCK_PASSWORD, newPassword: 'noch-geheimer-1' })

    expect(auth.isAuthenticated).toBe(true)
    expect(db.accounts[0]?.password).toBe('noch-geheimer-1')
  })

  it('löscht das Konto und beendet die Sitzung', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.deleteAccount(MOCK_PASSWORD)

    expect(auth.isAuthenticated).toBe(false)
    expect(db.accounts.some((account) => account.user.id === 1)).toBe(false)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('meldet ab, auch wenn der Server nicht antwortet', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.logout(true)

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.refreshToken).toBeNull()
  })

  it('widerruft beim Abmelden das Token, das ein anderer Tab zuletzt gespeichert hat', async () => {
    const tabA = createHarness()
    await tabA.signIn()
    const authA = useAuthStore(tabA.pinia)
    await useAuthStore(createHarness().pinia).restore()
    const current = localStorage.getItem(REFRESH_TOKEN_KEY) ?? ''

    await authA.logout()

    expect(isActiveRefreshToken(current)).toBe(false)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })
})

describe('Auth-Store mit mehreren Tabs', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  /** Erfasst, mit welchem Refresh-Token erneuert wurde */
  function recordRefreshTokens(): string[] {
    const sent: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/auth/refresh')) {
        void request
          .clone()
          .json()
          .then((input: { refreshToken: string }) => sent.push(input.refreshToken))
      }
    })
    return sent
  }

  it('refresh nutzt das Token eines anderen Tabs', async () => {
    const tabA = createHarness()
    await tabA.signIn()
    const authA = useAuthStore(tabA.pinia)
    const own = authA.refreshToken
    // Tab B öffnet sich und ersetzt das Token
    const authB = useAuthStore(createHarness().pinia)
    await authB.restore()
    const rotated = localStorage.getItem(REFRESH_TOKEN_KEY)
    const sent = recordRefreshTokens()

    expect(await authA.refresh()).toBe(true)

    expect(rotated).not.toBe(own)
    expect(sent).toEqual([rotated])
    expect(authA.isAuthenticated).toBe(true)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe(authA.refreshToken)
    server.events.removeAllListeners()
  })

  it('beendet auch nach 30 Sekunden keine Sitzungen, wenn ein anderer Tab erneuert hat', async () => {
    const tabA = createHarness()
    await tabA.signIn()
    const authA = useAuthStore(tabA.pinia)
    await useAuthStore(createHarness().pinia).restore()
    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + REUSE_GRACE_MS + 60_000)

    expect(await authA.refresh()).toBe(true)
    expect(isActiveRefreshToken(localStorage.getItem(REFRESH_TOKEN_KEY) ?? '')).toBe(true)
  })

  it('401 löscht ein neueres Token nicht', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)
    let calls = 0
    server.use(
      http.post(`${BASE}/auth/refresh`, () => {
        // Während die Anfrage läuft, speichert ein anderer Tab ein neueres Token
        calls += 1
        localStorage.setItem(REFRESH_TOKEN_KEY, `anderer-tab-${String(calls)}`)
        return HttpResponse.json(
          { status: 401, error: '401', message: 'Bitte melde dich an.', path: '' },
          { status: 401 },
        )
      }),
    )

    expect(await auth.refresh()).toBe(false)
    auth.clear()

    expect(calls).toBe(3)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('anderer-tab-3')
  })

  it('übernimmt nach einem 401 das Token, das ein anderer Tab gerade gespeichert hat', async () => {
    const tabA = createHarness()
    await tabA.signIn()
    const authA = useAuthStore(tabA.pinia)
    const authB = useAuthStore(createHarness().pinia)
    // Beide Tabs lesen dasselbe Token; B ist schneller und ersetzt es, A bekommt 401
    let first = true
    server.use(
      http.post(`${BASE}/auth/refresh`, async () => {
        if (first) {
          first = false
          await authB.refresh()
          return HttpResponse.json(
            { status: 401, error: '401', message: 'Bitte melde dich an.', path: '' },
            { status: 401 },
          )
        }
        return undefined
      }),
    )

    expect(await authA.refresh()).toBe(true)
    expect(authA.isAuthenticated).toBe(true)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe(authA.refreshToken)
  })

  it('erneuert unter einer Web Lock, damit Tabs nacheinander erneuern', async () => {
    const request = vi.fn<(name: string, task: () => Promise<unknown>) => Promise<unknown>>(
      (_name, task) => task(),
    )
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true })
    const { pinia, signIn } = createHarness()
    await signIn()

    expect(await useAuthStore(pinia).refresh()).toBe(true)
    expect(request).toHaveBeenCalledWith(REFRESH_LOCK, expect.any(Function))
    Reflect.deleteProperty(navigator, 'locks')
  })
})

describe('Mock-Backend wie TokenService', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lehnt ein ersetztes Token 30 Sekunden lang still ab', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)
    const old = auth.refreshToken ?? ''
    await auth.refresh()
    const current = auth.refreshToken ?? ''

    localStorage.setItem(REFRESH_TOKEN_KEY, old)
    expect(await useAuthStore(createHarness().pinia).restore()).toBe(false)

    expect(isActiveRefreshToken(current)).toBe(true)
  })

  it('beendet nach 30 Sekunden alle Sitzungen, wenn ein ersetztes Token wiederkommt', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)
    const old = auth.refreshToken ?? ''
    await auth.refresh()
    const current = auth.refreshToken ?? ''
    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + REUSE_GRACE_MS + 1000)

    localStorage.setItem(REFRESH_TOKEN_KEY, old)
    expect(await useAuthStore(createHarness().pinia).restore()).toBe(false)

    expect(isActiveRefreshToken(current)).toBe(false)
  })
})
