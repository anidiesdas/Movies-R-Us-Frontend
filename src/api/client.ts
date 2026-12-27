import axios, { type AxiosInstance, type InternalAxiosRequestConfig, isAxiosError } from 'axios'

import { ApiError, type ErrorResponse, NETWORK_ERROR_MESSAGE } from './errors'

/** HTTP-Client der App; außerhalb von src/api/ nur diesen Typ verwenden, nie Axios direkt */
export type ApiClient = AxiosInstance

export interface ApiClientOptions {
  /** Basis-URL, z. B. `/api` */
  baseUrl: string
  /** Liefert das aktuelle Zugriffstoken oder `null`, wenn niemand angemeldet ist */
  getAccessToken?: () => string | null
  /**
   * Erneuert die Sitzung nach einem `401`. Liefert `true`, wenn es ein neues Zugriffstoken gibt;
   * dann wiederholt der Client die Anfrage einmal.
   */
  refreshSession?: () => Promise<boolean>
  /** Wird aufgerufen, wenn die Sitzung nicht erneuert werden konnte */
  onSessionExpired?: () => void
}

/**
 * Anfragen an diese Pfade lösen bei `401` keine Erneuerung aus: Anmeldung (sonst Endlosschleife) und
 * Verwaltung (eigenes Token ohne Refresh-Token)
 */
const AUTH_PATH = /^\/?(auth|admin)\//

/** Verwaltung: eigenes Token statt des Tokens der angemeldeten Person */
const ADMIN_PATH = /^\/?admin\//

function isErrorResponse(data: unknown): data is ErrorResponse {
  return typeof data === 'object' && data !== null && 'status' in data && 'message' in data
}

function toApiError(error: unknown): ApiError {
  if (isAxiosError(error) && error.response) {
    const data: unknown = error.response.data
    if (isErrorResponse(data)) {
      return new ApiError(data.status, data.message, data.fields ?? [])
    }
    return new ApiError(error.response.status, NETWORK_ERROR_MESSAGE)
  }
  return new ApiError(0, NETWORK_ERROR_MESSAGE)
}

/**
 * Erstellt den einzigen HTTP-Client der App. Basis-URL, Token, Erneuerung der Sitzung und
 * Fehlerformat werden hier einmal festgelegt, damit kein API-Modul Host oder Header selbst kennt.
 *
 * Mehrere gleichzeitige `401` lösen nur **eine** Erneuerung aus (single flight); alle warten auf
 * dasselbe Ergebnis und werden danach einmal wiederholt. Kommt ein `401` erst an, nachdem das Token
 * schon erneuert wurde, wird die Anfrage ohne zweite Erneuerung mit dem neuen Token wiederholt.
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const client = axios.create({
    baseURL: options.baseUrl,
    headers: { Accept: 'application/json' },
    timeout: 15_000,
  })
  const retried = new WeakSet<InternalAxiosRequestConfig>()
  /** Token, mit dem eine Anfrage gesendet wurde; so erkennt der Client bereits erneuerte Tokens */
  const sentWith = new WeakMap<InternalAxiosRequestConfig, string>()
  let refreshing: Promise<boolean> | null = null

  function refreshOnce(refreshSession: () => Promise<boolean>): Promise<boolean> {
    refreshing ??= refreshSession()
      .catch(() => false)
      .finally(() => {
        refreshing = null
      })
    return refreshing
  }

  client.interceptors.request.use((config) => {
    const token = options.getAccessToken?.()
    // Die Verwaltung schickt ihr eigenes Token mit; das der angemeldeten Person gehört nicht dazu
    if (token && !ADMIN_PATH.test(config.url ?? '')) {
      config.headers.set('Authorization', `Bearer ${token}`)
      sentWith.set(config, token)
    }
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      const config = isAxiosError(error) ? error.config : undefined
      const unauthorized = isAxiosError(error) && error.response?.status === 401
      const isAuthCall = AUTH_PATH.test(config?.url ?? '')
      if (unauthorized && config && !isAuthCall && !retried.has(config) && options.refreshSession) {
        retried.add(config)
        const current = options.getAccessToken?.() ?? null
        const alreadyRenewed = current !== null && current !== sentWith.get(config)
        if (alreadyRenewed || (await refreshOnce(options.refreshSession))) {
          return client.request(config)
        }
        options.onSessionExpired?.()
      }
      return Promise.reject(toApiError(error))
    },
  )

  return client
}
