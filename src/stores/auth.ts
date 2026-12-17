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

/**
 * Sitzung und Profil der angemeldeten Person.
 *
 * Das Zugriffstoken (60 Minuten) liegt nur im Speicher, das Refresh-Token im localStorage, damit die
 * Anmeldung einen Neustart des Browsers übersteht.
 */
export const useAuthStore = defineStore('auth', () => {
  const client = useApiClient()

  const accessToken = ref<string | null>(null)
  const refreshToken = ref<string | null>(localStorage.getItem(REFRESH_TOKEN_KEY))
  const user = ref<User | null>(null)
  let restoring: Promise<boolean> | null = null

  const isAuthenticated = computed(() => accessToken.value !== null && user.value !== null)

  function apply(tokens: AuthTokens): void {
    accessToken.value = tokens.accessToken
    refreshToken.value = tokens.refreshToken
    user.value = tokens.user
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  }

  function clear(): void {
    accessToken.value = null
    refreshToken.value = null
    user.value = null
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }

  async function register(request: RegisterRequest): Promise<void> {
    apply(await authApi.register(client, request))
  }

  async function login(request: LoginRequest): Promise<void> {
    apply(await authApi.login(client, request))
  }

  /** Erneuert die Sitzung; liefert `false`, wenn sie nicht mehr gültig ist */
  async function refresh(): Promise<boolean> {
    const token = refreshToken.value
    if (!token) {
      return false
    }
    try {
      apply(await authApi.refresh(client, token))
      return true
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clear()
      }
      return false
    }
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
    const token = refreshToken.value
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
