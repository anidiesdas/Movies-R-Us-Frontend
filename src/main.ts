import './styles/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { createApiClient } from './api/client'
import { API_CLIENT, APP_CONFIG } from './api/injection'
import { loadConfig } from './config'

async function start(): Promise<void> {
  const config = loadConfig()

  if (config.useMocks) {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
  }

  const app = createApp(App)

  // Einmal bereitstellen, überall per useApiClient() / useAppConfig() nutzen
  app.provide(APP_CONFIG, config)
  app.provide(API_CLIENT, createApiClient({ baseUrl: config.apiBaseUrl }))

  app.use(createPinia())
  app.use(router)
  app.mount('#app')
}

void start()
