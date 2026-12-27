import type { ApiClient } from './client'
import type { TasteProfile } from './types'

/** Eigenes Geschmacksprofil; das Backend berechnet es bei jedem Abruf aus der Filmliste neu */
export async function fetchTasteProfile(client: ApiClient): Promise<TasteProfile> {
  const response = await client.get<TasteProfile>('/me/taste-profile')
  return response.data
}
