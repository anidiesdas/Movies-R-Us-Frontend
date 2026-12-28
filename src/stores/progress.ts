import { ref } from 'vue'
import { defineStore } from 'pinia'

import * as gamificationApi from '@/api/gamification'
import { useApiClient } from '@/api/injection'
import type { Badge, BadgeCategories, Progress } from '@/api/types'

/**
 * XP für die erste Bewertung eines Films wie `moviesrus.xp.entry-rated` im Backend. Das Backend
 * schreibt sie je Film nur einmal gut; was wirklich dazukam, meldet `XpToast`.
 */
export const RATING_XP = 4

/** So lange bleibt die Meldung „+10 XP“ sichtbar */
const GAIN_VISIBLE_MS = 3500

/**
 * Eigene Erfahrungspunkte, Level und Abzeichen; merkt sich, was die letzte Aktion brachte
 * (Punkte, ein neues Level, neue Abzeichen)
 */
export const useProgressStore = defineStore('progress', () => {
  const client = useApiClient()

  const progress = ref<Progress | null>(null)
  const badges = ref<Badge[] | null>(null)
  /** Kategorien der Abzeichen und Anzahl der versteckten */
  const categories = ref<BadgeCategories | null>(null)
  /** Punkte der letzten Aktion, solange die Meldung sichtbar ist */
  const lastGain = ref<number | null>(null)
  /** Neues Level, wenn die letzte Aktion eins gebracht hat */
  const levelUp = ref<number | null>(null)
  /** Abzeichen, die die letzte Aktion gebracht hat */
  const newBadges = ref<Badge[]>([])
  let hideTimer: ReturnType<typeof setTimeout> | undefined

  async function load(): Promise<Progress> {
    progress.value = await gamificationApi.fetchProgress(client)
    return progress.value
  }

  async function loadBadges(): Promise<Badge[]> {
    badges.value = await gamificationApi.fetchBadges(client)
    return badges.value
  }

  async function loadCategories(): Promise<void> {
    categories.value = await gamificationApi.fetchBadgeCategories(client)
  }

  /** Pinnt Abzeichen im Profil an; die Liste ersetzt die bisherige Auswahl */
  async function pinBadges(keys: string[]): Promise<void> {
    badges.value = await gamificationApi.savePins(client, keys)
  }

  /**
   * Lädt Fortschritt und Abzeichen neu und zeigt kurz an, was sich geändert hat. Fehler bleiben
   * still, weil die eigentliche Aktion schon geklappt hat.
   */
  async function refresh(): Promise<void> {
    const before = progress.value
    const earnedBefore = earnedKeys(badges.value)
    try {
      // Erst die Abzeichen: Beim Abruf verleiht das Backend neue, und die bringen XP
      const list = await loadBadges()
      const after = await load()
      if (before === null) {
        return
      }
      const gain = after.xp - before.xp
      const fresh =
        earnedBefore === null
          ? []
          : list.filter((badge) => badge.earned && !earnedBefore.has(badge.key))
      if (gain > 0 || fresh.length > 0) {
        lastGain.value = gain > 0 ? gain : null
        levelUp.value = after.level > before.level ? after.level : null
        newBadges.value = fresh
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
    newBadges.value = []
  }

  function reset(): void {
    progress.value = null
    badges.value = null
    dismiss()
  }

  return {
    progress,
    badges,
    categories,
    lastGain,
    levelUp,
    newBadges,
    load,
    loadBadges,
    loadCategories,
    pinBadges,
    refresh,
    dismiss,
    reset,
  }
})

function earnedKeys(list: Badge[] | null): Set<string> | null {
  return list === null
    ? null
    : new Set(list.filter((badge) => badge.earned).map((badge) => badge.key))
}
