import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import * as gamificationApi from '@/api/gamification'
import { useApiClient } from '@/api/injection'
import type { Avatar, AvatarParts, Cosmetic, CosmeticCategory } from '@/api/types'
import { useProgressStore } from '@/stores/progress'

/** Kategorien in der Reihenfolge des Editors; alle außer Zubehör sind Pflicht */
export const AVATAR_CATEGORIES: CosmeticCategory[] = [
  'BASE',
  'SKIN_TONE',
  'HAIR',
  'OUTFIT',
  'ACCESSORY',
  'BACKGROUND',
  'FRAME',
]
export const OPTIONAL_CATEGORIES: CosmeticCategory[] = ['ACCESSORY']

/** Eigener Avatar und die Teile, aus denen er sich zusammensetzen lässt */
export const useAvatarStore = defineStore('avatar', () => {
  const client = useApiClient()
  const progress = useProgressStore()

  const avatar = ref<Avatar | null>(null)
  /** `true`, sobald feststeht, ob es einen Avatar gibt (auch wenn keiner existiert) */
  const loaded = ref(false)
  const cosmetics = ref<Cosmetic[]>([])

  const parts = computed<AvatarParts | null>(() => avatar.value?.parts ?? null)

  /** Teile je Kategorie, freigeschaltete zuerst, sonst in der Reihenfolge des Backends */
  const byCategory = computed(() => {
    const groups = new Map<CosmeticCategory, Cosmetic[]>()
    for (const cosmetic of cosmetics.value) {
      groups.set(cosmetic.category, [...(groups.get(cosmetic.category) ?? []), cosmetic])
    }
    for (const [category, list] of groups) {
      groups.set(
        category,
        [...list].sort((a, b) => Number(b.unlocked) - Number(a.unlocked)),
      )
    }
    return groups
  })

  async function load(): Promise<Avatar | null> {
    avatar.value = await gamificationApi.fetchAvatar(client)
    loaded.value = true
    return avatar.value
  }

  /** Lädt den Avatar einmal; Fehler bleiben still, dann zeigt die App weiter die Initialen */
  async function ensureLoaded(): Promise<void> {
    if (loaded.value) {
      return
    }
    try {
      await load()
    } catch {
      // Avatar ist Beiwerk: ohne ihn zeigt die App die Initialen
    }
  }

  async function loadCosmetics(): Promise<Cosmetic[]> {
    cosmetics.value = await gamificationApi.fetchCosmetics(client)
    return cosmetics.value
  }

  /** Speichert den Avatar; liefert die XP, die das Speichern gebracht hat (nur beim ersten Mal) */
  async function save(next: AvatarParts): Promise<number> {
    avatar.value = await gamificationApi.saveAvatar(client, next)
    loaded.value = true
    if (avatar.value.xpAwarded > 0) {
      await progress.refresh()
    }
    return avatar.value.xpAwarded
  }

  function reset(): void {
    avatar.value = null
    loaded.value = false
    cosmetics.value = []
  }

  return {
    avatar,
    loaded,
    cosmetics,
    parts,
    byCategory,
    load,
    ensureLoaded,
    loadCosmetics,
    save,
    reset,
  }
})
