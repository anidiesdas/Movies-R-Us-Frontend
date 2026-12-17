import './styles/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { createApiClient } from './api/client'
import { API_CLIENT, APP_CONFIG } from './api/injection'
import { loadConfig } from './config'
import { useAuthStore } from './stores/auth'
import { useGroupsStore } from './stores/groups'

async function start(): Promise<void> {
  const config = loadConfig()

  if (config.useMocks) {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
  }

  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)

  // Der Client braucht den Auth-Store erst bei der ersten Anfrage, daher erst dann auflösen
  const auth = () => app.runWithContext(() => useAuthStore(pinia))

  app.provide(APP_CONFIG, config)
  app.provide(
    API_CLIENT,
    createApiClient({
      baseUrl: config.apiBaseUrl,
      getAccessToken: () => auth().accessToken,
      refreshSession: () => auth().refresh(),
      onSessionExpired: () => {
        auth().clear()
        app.runWithContext(() => useGroupsStore(pinia)).reset()
        const current = router.currentRoute.value
        if (!current.meta.public) {
          void router.push({
            name: 'login',
            query: { expired: '1', redirect: current.fullPath },
          })
        }
      },
    }),
  )

  app.use(router)
  app.mount('#app')
}

void start()
