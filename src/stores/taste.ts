import { ref } from 'vue'
import { defineStore } from 'pinia'

import * as discoveryApi from '@/api/discovery'
import { useApiClient } from '@/api/injection'
import type { TasteProfile } from '@/api/types'

/** Eigenes Geschmacksprofil; privat, deshalb nur für die angemeldete Person */
export const useTasteStore = defineStore('taste', () => {
  const client = useApiClient()

  const profile = ref<TasteProfile | null>(null)

  async function load(): Promise<TasteProfile> {
    profile.value = await discoveryApi.fetchTasteProfile(client)
    return profile.value
  }

  /** Beim Abmelden vergessen, damit die nächste Person nichts davon sieht */
  function reset(): void {
    profile.value = null
  }

  return { profile, load, reset }
})
