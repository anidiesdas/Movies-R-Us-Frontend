/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend für den Dev-Proxy, nur in `vite.config.ts` gelesen */
  readonly VITE_API_PROXY_TARGET?: string
  /** Basis-URL der REST-API; Standard `/api` (über Dev-Proxy bzw. nginx) */
  readonly VITE_API_BASE_URL?: string
  /** `'true'` startet Mock Service Worker statt echtem Backend */
  readonly VITE_USE_MOCKS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
