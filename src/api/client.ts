import axios, { type AxiosInstance, isAxiosError } from 'axios'

import { ApiError, type ErrorResponse, NETWORK_ERROR_MESSAGE } from './errors'

/** HTTP-Client der App; außerhalb von src/api/ nur diesen Typ verwenden, nie Axios direkt */
export type ApiClient = AxiosInstance

export interface ApiClientOptions {
  /** Basis-URL, z. B. `/api` */
  baseUrl: string
  /** Liefert das aktuelle Zugriffstoken oder `null`, wenn niemand angemeldet ist */
  getAccessToken?: () => string | null
}

function isErrorResponse(data: unknown): data is ErrorResponse {
  return typeof data === 'object' && data !== null && 'status' in data && 'message' in data
}

/**
 * Erstellt den einzigen HTTP-Client der App. Basis-URL, Token und Fehlerformat werden
 * hier einmal festgelegt, damit kein API-Modul Host oder Header selbst kennen muss.
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const client = axios.create({
    baseURL: options.baseUrl,
    headers: { Accept: 'application/json' },
    timeout: 15_000,
  })

  client.interceptors.request.use((config) => {
    const token = options.getAccessToken?.()
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (isAxiosError(error) && error.response) {
        const data: unknown = error.response.data
        if (isErrorResponse(data)) {
          return Promise.reject(new ApiError(data.status, data.message, data.fields ?? []))
        }
        return Promise.reject(new ApiError(error.response.status, NETWORK_ERROR_MESSAGE))
      }
      return Promise.reject(new ApiError(0, NETWORK_ERROR_MESSAGE))
    },
  )

  return client
}
