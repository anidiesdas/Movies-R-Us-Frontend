import type { ApiClient } from './client'
import { ApiError } from './errors'
import type {
  Avatar,
  AvatarLook,
  AvatarLookRequest,
  Badge,
  BadgeCategories,
  Cosmetic,
  Progress,
} from './types'
import type { AvatarDraft } from '@/composables/useAvatar'

/** Eigene Erfahrungspunkte, Level und Platz auf dem Spielfeld */
export async function fetchProgress(client: ApiClient): Promise<Progress> {
  const response = await client.get<Progress>('/me/progress')
  return response.data
}

/** Alle Abzeichen mit Ziel und Fortschritt; erreichte verleiht das Backend dabei */
export async function fetchBadges(client: ApiClient): Promise<Badge[]> {
  const response = await client.get<Badge[]>('/me/badges')
  return response.data
}

/** Kategorien und Anzahl der versteckten Abzeichen; welche das sind, verrät das Backend nicht */
export async function fetchBadgeCategories(client: ApiClient): Promise<BadgeCategories> {
  const response = await client.get<BadgeCategories>('/me/badges/categories')
  return response.data
}

/** Abzeichen im Profil anpinnen; `keys` ersetzt die bisherige Auswahl, Antwort wie `fetchBadges` */
export async function savePins(client: ApiClient, keys: string[]): Promise<Badge[]> {
  const response = await client.put<Badge[]>('/me/badges/pins', { keys })
  return response.data
}

/** Eigener Avatar; `null`, solange noch keiner gespeichert ist (Backend antwortet `404`) */
export async function fetchAvatar(client: ApiClient): Promise<Avatar | null> {
  try {
    const response = await client.get<Avatar>('/me/avatar')
    return response.data
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null
    }
    throw error
  }
}

/** Avatar speichern: Teile, Haut-, Haar- und Augenfarbe, Gesicht; der erste bringt einmalig XP (`xpAwarded`) */
export async function saveAvatar(client: ApiClient, draft: AvatarDraft): Promise<Avatar> {
  const response = await client.put<Avatar>('/me/avatar', draft)
  return response.data
}

/** Gespeicherte Outfits, neueste zuerst */
export async function fetchLooks(client: ApiClient): Promise<AvatarLook[]> {
  const response = await client.get<AvatarLook[]>('/me/avatar/looks')
  return response.data
}

/** Outfit speichern; höchstens 20 je Person (sonst `409`) */
export async function createLook(client: ApiClient, look: AvatarLookRequest): Promise<AvatarLook> {
  const response = await client.post<AvatarLook>('/me/avatar/looks', look)
  return response.data
}

/** Eigenes Outfit löschen */
export async function deleteLook(client: ApiClient, id: number): Promise<void> {
  await client.delete(`/me/avatar/looks/${String(id)}`)
}

/** Alle Teile mit Freischaltstatus für die angemeldete Person */
export async function fetchCosmetics(client: ApiClient): Promise<Cosmetic[]> {
  const response = await client.get<Cosmetic[]>('/cosmetics')
  return response.data
}
