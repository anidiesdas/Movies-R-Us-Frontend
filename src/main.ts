import './styles/main.css'

import { createApp, watch } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { createApiClient } from './api/client'
import { API_CLIENT, APP_CONFIG } from './api/injection'
import { loadConfig } from './config'
import { useAuthStore } from './stores/auth'
import { useAvatarStore } from './stores/avatar'
import { useEntriesStore } from './stores/entries'
import { useGroupsStore } from './stores/groups'
import { useProgressStore } from './stores/progress'
import { useSearchStore } from './stores/search'
import { useSettingsStore } from './stores/settings'

async function start(): Promise<void> {
  const config = loadConfig()

  if (config.useMocks) {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
  }

  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  useSettingsStore(pinia).init()

  // Der Client braucht den Auth-Store erst bei der ersten Anfrage, daher erst dann auflösen
  const auth = () => app.runWithContext(() => useAuthStore(pinia))

  /** Vergisst eigene Daten im Speicher wie `useSignOut` und führt geschützte Seiten zur Anmeldung */
  function endSession(expired: boolean): void {
    app.runWithContext(() => {
      useGroupsStore(pinia).reset()
      useEntriesStore(pinia).reset()
      useProgressStore(pinia).reset()
      useAvatarStore(pinia).reset()
      useSearchStore(pinia).reset()
    })
    const current = router.currentRoute.value
    if (!current.meta.public) {
      void router.push({
        name: 'login',
        query: expired ? { expired: '1', redirect: current.fullPath } : {},
      })
    }
  }

  app.provide(APP_CONFIG, config)
  app.provide(
    API_CLIENT,
    createApiClient({
      baseUrl: config.apiBaseUrl,
      getAccessToken: () => auth().accessToken,
      refreshSession: () => auth().refresh(),
      onSessionExpired: () => {
        auth().clear()
        endSession(true)
      },
    }),
  )

  // Abmelden in einem anderen Tab oder ein anderes Konto im selben Browser beendet die Sitzung hier
  window.addEventListener('storage', (event) => {
    auth().handleStorageEvent(event)
  })
  watch(
    () => auth().endedElsewhere,
    () => {
      endSession(false)
    },
  )

  app.use(router)
  app.mount('#app')
}

void start()
