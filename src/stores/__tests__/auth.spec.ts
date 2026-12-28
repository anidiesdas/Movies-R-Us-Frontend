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
      firstName: ' Neu ',
      lastName: 'Ling',
      birthDate: '2001-03-04',
    })

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.user?.username).toBe('neu.ling')
    expect(auth.user).toMatchObject({ firstName: 'Neu', lastName: 'Ling', birthDate: '2001-03-04' })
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

    await auth.updateProfile({
      username: 'ani.k',
      country: 'AT',
      streamingServices: [8, 9],
      firstName: 'Ani',
      lastName: 'Kino',
      birthDate: '2002-05-17',
    })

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
    // Auch wenn eine Erwartung fehlschlägt, wirken Listener und Web Locks nicht in andere Tests
    server.events.removeAllListeners()
    Reflect.deleteProperty(navigator, 'locks')
  })

  /** Erfasst, mit welchem Refresh-Token erneuert wurde; der Body wird gelesen, bevor der Handler antwortet */
  function recordRefreshTokens(): string[] {
    const sent: string[] = []
    server.use(
      http.post(`${BASE}/auth/refresh`, async ({ request }) => {
        const input = (await request.clone().json()) as { refreshToken: string }
        sent.push(input.refreshToken)
        return undefined
      }),
    )
    return sent
  }

  /** Web Lock, die wie im Browser eine Aufgabe nach der anderen ausführt */
  function installSerialLocks(): string[] {
    const names: string[] = []
    let queue: Promise<unknown> = Promise.resolve()
    const request = (name: string, task: () => Promise<unknown>) => {
      names.push(name)
      const run = queue.then(task)
      queue = run.catch(() => undefined)
      return run
    }
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true })
    return names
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
  })

  it('erneuert ohne Web Lock, wenn der Browser sie sperrt (Rahmen ohne eigene Herkunft)', async () => {
    const request = vi.fn<() => Promise<unknown>>(() =>
      Promise.reject(new DOMException('Access to the Locks API is denied', 'SecurityError')),
    )
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true })
    const { pinia, signIn } = createHarness()
    await signIn()
    const sent = recordRefreshTokens()

    expect(await useAuthStore(pinia).refresh()).toBe(true)
    expect(request).toHaveBeenCalled()
    expect(sent).toHaveLength(1)
  })

  it('übernimmt nicht still das Konto einer anderen Person', async () => {
    const tabA = createHarness()
    await tabA.signIn()
    const authA = useAuthStore(tabA.pinia)
    // Tab A wurde abgemeldet, in Tab C meldet sich jemand anderes an
    const authC = useAuthStore(createHarness().pinia)
    await authC.login({ email: 'anime-ani@example.org', password: MOCK_PASSWORD })
    const before = authA.endedElsewhere

    expect(await authA.refresh()).toBe(false)

    expect(authA.isAuthenticated).toBe(false)
    expect(authA.user).toBeNull()
    expect(authA.endedElsewhere).toBe(before + 1)
    // Die Sitzung der anderen Person läuft mit dem ersetzten Token weiter
    const stored = localStorage.getItem(REFRESH_TOKEN_KEY) ?? ''
    expect(isActiveRefreshToken(stored)).toBe(true)
    expect(await authC.refresh()).toBe(true)
    expect(authC.user?.username).toBe('anime.ani')
  })

  it('meldet unter derselben Web Lock ab wie die Erneuerung', async () => {
    const names = installSerialLocks()
    const tabA = createHarness()
    await tabA.signIn()
    const authA = useAuthStore(tabA.pinia)
    const authB = useAuthStore(createHarness().pinia)

    // Tab B erneuert, Tab A meldet gleichzeitig ab: das Abmelden wartet und widerruft das neue Token
    await Promise.all([authB.restore(), authA.logout()])

    expect(names).toEqual([REFRESH_LOCK, REFRESH_LOCK])
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
    expect(isActiveRefreshToken(authB.refreshToken ?? '')).toBe(false)
  })

  it('meldet sofort ab, wenn ein anderer Tab das Refresh-Token entfernt', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)
    const before = auth.endedElsewhere

    auth.handleStorageEvent(
      new StorageEvent('storage', {
        key: 'moviesrus.theme',
        newValue: 'dark',
        storageArea: localStorage,
      }),
    )
    expect(auth.isAuthenticated).toBe(true)

    auth.handleStorageEvent(
      new StorageEvent('storage', {
        key: REFRESH_TOKEN_KEY,
        newValue: null,
        storageArea: localStorage,
      }),
    )

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.endedElsewhere).toBe(before + 1)
  })

  it('bleibt angemeldet, wenn ein anderer Tab das Token nur ersetzt', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    auth.handleStorageEvent(
      new StorageEvent('storage', {
        key: REFRESH_TOKEN_KEY,
        newValue: 'neueres-token',
        storageArea: localStorage,
      }),
    )

    expect(auth.isAuthenticated).toBe(true)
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
