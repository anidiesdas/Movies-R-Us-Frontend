/**
 * Laufzeit-Konfiguration der App. Nur hier werden Umgebungsvariablen gelesen;
 * alle anderen Dateien bekommen die Werte per Injektion (siehe src/api/injection.ts).
 */
export interface AppConfig {
  /** Basis-URL der REST-API, relativ (`/api`, über Proxy) oder absolut */
  apiBaseUrl: string
  /** Antworten aus MSW-Mocks statt vom Backend */
  useMocks: boolean
}

export function loadConfig(env: ImportMetaEnv = import.meta.env): AppConfig {
  return {
    apiBaseUrl: env.VITE_API_BASE_URL || '/api',
    useMocks: env.VITE_USE_MOCKS === 'true',
  }
}
