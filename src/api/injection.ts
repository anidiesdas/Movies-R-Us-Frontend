import { inject, type InjectionKey } from 'vue'

import type { AppConfig } from '@/config'

import type { ApiClient } from './client'

/** Injection-Token für den HTTP-Client, bereitgestellt in main.ts */
export const API_CLIENT: InjectionKey<ApiClient> = Symbol('api-client')

/** Injection-Token für die Konfiguration, bereitgestellt in main.ts */
export const APP_CONFIG: InjectionKey<AppConfig> = Symbol('app-config')

function required<T>(key: InjectionKey<T>, name: string): T {
  const value = inject(key)
  if (value === undefined) {
    throw new Error(`${name} wurde nicht bereitgestellt (app.provide in main.ts fehlt).`)
  }
  return value
}

/** Holt den HTTP-Client in Komponenten, Composables und Pinia-Stores */
export function useApiClient(): ApiClient {
  return required(API_CLIENT, 'API_CLIENT')
}

/** Holt die Konfiguration in Komponenten, Composables und Pinia-Stores */
export function useAppConfig(): AppConfig {
  return required(APP_CONFIG, 'APP_CONFIG')
}
