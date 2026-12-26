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
 */
function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  if ('locks' in navigator && typeof navigator.locks.request === 'function') {
    return navigator.locks.request(REFRESH_LOCK, task)
  }
  return task()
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
          apply(await authApi.refresh(client, token))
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

  async function logout(allDevices = false): Promise<void> {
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
    refreshToken.value = storedRefreshToken()
    clear()
  }

  return {
    accessToken,
    refreshToken,
    user,
    isAuthenticated,
    register,
    login,
    refresh,
    restore,
    logout,
    clear,
    updateProfile,
    changePassword,
    deleteAccount,
  }
})
