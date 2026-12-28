import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import * as authApi from '@/api/auth'
import { ApiError } from '@/api/errors'
import { useApiClient } from '@/api/injection'
import type {
  AuthTokens,
  LoginRequest,
  PasswordChangeRequest,
  ProfileUpdateRequest,
  RegisterRequest,
  User,
} from '@/api/types'
import * as userApi from '@/api/user'

/** Schlüssel im localStorage; das Zugriffstoken liegt nur im Speicher */
export const REFRESH_TOKEN_KEY = 'moviesrus.refreshToken'

/** Name der Web-Lock, unter der immer nur ein Tab die Sitzung erneuert */
export const REFRESH_LOCK = 'moviesrus.refresh'

/**
 * Wie oft eine Erneuerung es mit einem Token versucht, das ein anderer Tab inzwischen gespeichert
 * hat. Nur ohne Web Locks nötig, wenn zwei Tabs gleichzeitig erneuern.
 */
const MAX_REFRESH_ATTEMPTS = 3

function storedRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

/**
 * Führt eine Erneuerung so aus, dass in allen Tabs des Browsers immer nur eine gleichzeitig läuft.
 * Ohne Web Locks (ältere Browser, jsdom) läuft sie direkt; dann fängt `refresh()` den Wettlauf ab.
 * Genauso, wenn der Browser sie sperrt (`SecurityError`, z. B. in einem Rahmen ohne eigene Herkunft
 * wie im Feedback-Modus); die Aufgabe läuft dabei nie zweimal.
 */
async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  if (!('locks' in navigator) || typeof navigator.locks.request !== 'function') {
    return task()
  }
  // Objekt statt `let`, weil TypeScript die Zuweisung im Rückruf nicht sieht
  const run = { started: false }
  try {
    return await navigator.locks.request(REFRESH_LOCK, () => {
      run.started = true
      return task()
    })
  } catch (error) {
    if (!run.started && error instanceof DOMException && error.name === 'SecurityError') {
      return task()
    }
    throw error
  }
}

/**
 * Sitzung und Profil der angemeldeten Person.
 *
 * Das Zugriffstoken (60 Minuten) liegt nur im Speicher, das Refresh-Token im localStorage, damit die
 * Anmeldung einen Neustart des Browsers übersteht. Alle Tabs teilen sich dieses eine Refresh-Token:
 * Das Backend ersetzt es bei jeder Erneuerung und hält ein schon ersetztes Token für gestohlen.
 * Deshalb liest jede Erneuerung das Token erst direkt vor dem Senden, und Tabs erneuern nacheinander.
 */
export const useAuthStore = defineStore('auth', () => {
  const client = useApiClient()

  const accessToken = ref<string | null>(null)
  /** Refresh-Token, das dieser Tab zuletzt gesendet oder bekommen hat */
  const refreshToken = ref<string | null>(storedRefreshToken())
  const user = ref<User | null>(null)
  let restoring: Promise<boolean> | null = null
  /**
   * Zählt hoch, wenn die Sitzung dieses Tabs von außen endet: Ein anderer Tab hat abgemeldet, oder im
   * selben Browser ist inzwischen jemand anderes angemeldet. Die App vergisst dann die eigenen Daten.
   */
  const endedElsewhere = ref(0)

  const isAuthenticated = computed(() => accessToken.value !== null && user.value !== null)

  function apply(tokens: AuthTokens): void {
    accessToken.value = tokens.accessToken
    refreshToken.value = tokens.refreshToken
    user.value = tokens.user
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  }

  /**
   * Beendet die Sitzung in diesem Tab. Das gespeicherte Refresh-Token wird nur gelöscht, wenn es
   * noch das eigene ist; hat ein anderer Tab inzwischen ein neueres gespeichert, bleibt es erhalten.
   */
  function clear(): void {
    if (storedRefreshToken() === refreshToken.value) {
      localStorage.removeItem(REFRESH_TOKEN_KEY)
    }
    accessToken.value = null
    refreshToken.value = null
    user.value = null
  }

  /** Beendet die Sitzung nur in diesem Tab; das gespeicherte Token gehört dann nicht mehr zu ihm */
  function endHere(): void {
    accessToken.value = null
    refreshToken.value = null
    user.value = null
    endedElsewhere.value += 1
  }

  /**
   * Reagiert auf Änderungen des localStorage aus anderen Tabs (`storage`-Ereignis): Ist das
   * Refresh-Token weg, hat ein anderer Tab abgemeldet, und dieser Tab meldet sofort mit ab, statt bis
   * zum Ablauf des Zugriffstokens weiter private Daten zu zeigen.
   */
  function handleStorageEvent(event: StorageEvent): void {
    if (event.storageArea !== null && event.storageArea !== localStorage) {
      return
    }
    const removed =
      event.key === null || (event.key === REFRESH_TOKEN_KEY && event.newValue === null)
    if (removed && user.value !== null) {
      endHere()
    }
  }

  async function register(request: RegisterRequest): Promise<void> {
    apply(await authApi.register(client, request))
  }

  async function login(request: LoginRequest): Promise<void> {
    apply(await authApi.login(client, request))
  }

  /**
   * Erneuert die Sitzung; liefert `false`, wenn sie nicht mehr gültig ist. Gesendet wird immer das
   * Token, das gerade im localStorage steht, damit kein Tab ein schon ersetztes Token schickt.
   * Lehnt das Backend ab, während ein anderer Tab schon ein neueres gespeichert hat, wird mit diesem
   * weiter erneuert, statt abzumelden.
   */
  function refresh(): Promise<boolean> {
    return withRefreshLock(async () => {
      for (let attempt = 0; attempt < MAX_REFRESH_ATTEMPTS; attempt += 1) {
        const token = storedRefreshToken()
        if (!token) {
          return false
        }
        refreshToken.value = token
        try {
          const tokens = await authApi.refresh(client, token)
          const previous = user.value?.id
          if (previous !== undefined && tokens.user.id !== previous) {
            // Im selben Browser hat sich jemand anderes angemeldet: dessen Sitzung weiterführen, aber
            // nicht still in diesem Tab übernehmen, sonst landen Daten im falschen Konto
            localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
            endHere()
            return false
          }
          apply(tokens)
          return true
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 401)) {
            return false
          }
          if (storedRefreshToken() === token) {
            clear()
            return false
          }
        }
      }
      return false
    })
  }

  /** Stellt die Sitzung beim Start der App wieder her; mehrfache Aufrufe teilen sich eine Anfrage */
  function restore(): Promise<boolean> {
    if (isAuthenticated.value) {
      return Promise.resolve(true)
    }
    restoring ??= refresh().finally(() => {
      restoring = null
    })
    return restoring
  }

  /**
   * Meldet ab, unter derselben Web Lock wie die Erneuerung: Sonst könnte ein anderer Tab das Token
   * gerade ersetzen, das Abmelden widerriefe nichts mehr, und die Sitzung lebte weiter. Ohne Gefahr
   * einer Verklemmung, weil Anfragen an `auth/` nie selbst eine Erneuerung auslösen.
   */
  function logout(allDevices = false): Promise<void> {
    return withRefreshLock(async () => {
      // Das aktuelle Token aller Tabs, nicht ein von einem anderen Tab schon ersetztes
      const token = storedRefreshToken() ?? refreshToken.value
      refreshToken.value = token
      try {
        if (token) {
          await authApi.logout(client, token, allDevices)
        }
      } finally {
        clear()
      }
    })
  }

  async function updateProfile(request: ProfileUpdateRequest): Promise<void> {
    user.value = await userApi.updateProfile(client, request)
  }

  /** Ändert das Passwort; das Backend beendet alle Sitzungen, daher meldet sich die App neu an */
  async function changePassword(request: PasswordChangeRequest): Promise<void> {
    const email = user.value?.email
    await userApi.changePassword(client, request)
    if (email) {
      await login({ email, password: request.newPassword })
    }
  }

  async function deleteAccount(password: string): Promise<void> {
    await userApi.deleteAccount(client, password)
    // Erst nach der Anfrage sperren: Ein 401 darin erneuert selbst unter der Lock
    await withRefreshLock(() => {
      refreshToken.value = storedRefreshToken()
      clear()
      return Promise.resolve()
    })
  }

  return {
    accessToken,
    refreshToken,
    user,
    endedElsewhere,
    isAuthenticated,
    register,
    login,
    refresh,
    restore,
    logout,
    clear,
    handleStorageEvent,
    updateProfile,
    changePassword,
    deleteAccount,
  }
})
