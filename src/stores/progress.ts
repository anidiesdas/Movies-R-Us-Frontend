import { ref } from 'vue'
import { defineStore } from 'pinia'

import * as gamificationApi from '@/api/gamification'
import { useApiClient } from '@/api/injection'
import type { Progress } from '@/api/types'

/** So lange bleibt die Meldung „+10 XP“ sichtbar */
const GAIN_VISIBLE_MS = 3500

/** Eigene Erfahrungspunkte und Level; merkt sich, wie viele Punkte die letzte Aktion brachte */
export const useProgressStore = defineStore('progress', () => {
  const client = useApiClient()

  const progress = ref<Progress | null>(null)
  /** Punkte der letzten Aktion, solange die Meldung sichtbar ist */
  const lastGain = ref<number | null>(null)
  /** Neues Level, wenn die letzte Aktion eins gebracht hat */
  const levelUp = ref<number | null>(null)
  let hideTimer: ReturnType<typeof setTimeout> | undefined

  async function load(): Promise<Progress> {
    progress.value = await gamificationApi.fetchProgress(client)
    return progress.value
  }

  /**
   * Lädt den Fortschritt neu und zeigt kurz an, was sich geändert hat. Fehler bleiben still,
   * weil die eigentliche Aktion schon geklappt hat.
   */
  async function refresh(): Promise<void> {
    const before = progress.value
    try {
      const after = await load()
      if (before === null) {
        return
      }
      const gain = after.xp - before.xp
      if (gain > 0) {
        lastGain.value = gain
        levelUp.value = after.level > before.level ? after.level : null
        clearTimeout(hideTimer)
        hideTimer = setTimeout(dismiss, GAIN_VISIBLE_MS)
      }
    } catch {
      // Fortschritt ist Beiwerk: lieber keine Meldung als eine Fehlermeldung
    }
  }

  function dismiss(): void {
    lastGain.value = null
    levelUp.value = null
  }

  function reset(): void {
    progress.value = null
    dismiss()
  }

  return { progress, lastGain, levelUp, load, refresh, dismiss, reset }
})
