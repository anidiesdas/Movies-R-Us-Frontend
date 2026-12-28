import type { ApiClient } from './client'
import type { Avatar, Badge, BadgeCategories, Cosmetic, Progress } from './types'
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

/** Aktiven Avatar speichern (ohne Avatar den ersten): Teile, Haut-, Haar- und Augenfarbe, Gesicht; der erste bringt einmalig XP (`xpAwarded`) */
export async function saveAvatar(client: ApiClient, draft: AvatarDraft): Promise<Avatar> {
  const response = await client.put<Avatar>('/me/avatar', draft)
  return response.data
}

/** Alle eigenen Avatare, ältester zuerst; genau einer ist aktiv (`active`) und das Profilbild */
export async function fetchAvatars(client: ApiClient): Promise<Avatar[]> {
  const response = await client.get<Avatar[]>('/me/avatars')
  return response.data
}

/** Weiteren Avatar speichern; er wird das Profilbild. Höchstens 20 je Person (sonst `409`) */
export async function createAvatar(client: ApiClient, draft: AvatarDraft): Promise<Avatar> {
  const response = await client.post<Avatar>('/me/avatars', draft)
  return response.data
}

/** Eigenen Avatar ändern; er wird dabei das Profilbild */
export async function updateAvatar(
  client: ApiClient,
  id: number,
  draft: AvatarDraft,
): Promise<Avatar> {
  const response = await client.put<Avatar>(`/me/avatars/${String(id)}`, draft)
  return response.data
}

/** Avatar zum Profilbild machen */
export async function activateAvatar(client: ApiClient, id: number): Promise<Avatar> {
  const response = await client.post<Avatar>(`/me/avatars/${String(id)}/activate`)
  return response.data
}

/** Eigene Avatare löschen, alle oder keiner; der aktive lässt sich nicht löschen (`409`) */
export async function deleteAvatars(client: ApiClient, ids: readonly number[]): Promise<void> {
  const query = new URLSearchParams(ids.map((id) => ['ids', String(id)]))
  await client.delete(`/me/avatars?${query.toString()}`)
}

/** Alle Teile mit Freischaltstatus für die angemeldete Person */
export async function fetchCosmetics(client: ApiClient): Promise<Cosmetic[]> {
  const response = await client.get<Cosmetic[]>('/cosmetics')
  return response.data
}
