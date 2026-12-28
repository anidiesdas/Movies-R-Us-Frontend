import './session'
// Vor den Komponenten wie in `src/main.ts`, sonst gewinnen die globalen Styles gegen sie
import '@/styles/main.css'

import router from '@/router'
import { useSettingsStore } from '@/stores/settings'

import { startInspector } from './inspector'

async function start(): Promise<void> {
  await import('@/main')
  await router.isReady()
  startInspector(router, (theme) => {
    useSettingsStore().setTheme(theme)
  })
}

void start()
