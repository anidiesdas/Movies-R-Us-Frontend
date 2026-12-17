/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend für den Dev-Proxy, nur in `vite.config.ts` gelesen */
  readonly VITE_API_PROXY_TARGET?: string
  /** `'true'` startet Mock Service Worker statt echtem Backend */
  readonly VITE_USE_MOCKS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
