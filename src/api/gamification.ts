import type { ApiClient } from './client'
import { ApiError } from './errors'
import type { Avatar, AvatarParts, Badge, Cosmetic, Progress } from './types'
import type { FaceSettings } from '@/composables/useAvatar'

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

/** Avatar speichern; der erste bringt einmalig XP (`xpAwarded`) */
export async function saveAvatar(
  client: ApiClient,
  parts: AvatarParts,
  face: FaceSettings,
): Promise<Avatar> {
  const response = await client.put<Avatar>('/me/avatar', { parts, face })
  return response.data
}

/** Alle Teile mit Freischaltstatus für die angemeldete Person */
export async function fetchCosmetics(client: ApiClient): Promise<Cosmetic[]> {
  const response = await client.get<Cosmetic[]>('/cosmetics')
  return response.data
}
