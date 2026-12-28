import './storage'
import '@/styles/main.css'

import { createApp } from 'vue'

import FeedbackShell from './FeedbackShell.vue'

// claude.ai setzt das Design selbst; ohne Vorgabe gilt das des Systems
document.documentElement.dataset.theme ??= window.matchMedia('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light'

createApp(FeedbackShell).mount('#feedback')
