import type { ApiClient } from './client'
import type { PasswordChangeRequest, ProfileUpdateRequest, User, UserSummary } from './types'

export async function fetchProfile(client: ApiClient): Promise<User> {
  const response = await client.get<User>('/me')
  return response.data
}

export async function updateProfile(
  client: ApiClient,
  request: ProfileUpdateRequest,
): Promise<User> {
  const response = await client.put<User>('/me', request)
  return response.data
}

export async function changePassword(
  client: ApiClient,
  request: PasswordChangeRequest,
): Promise<void> {
  await client.put('/me/password', request)
}

export async function deleteAccount(client: ApiClient, password: string): Promise<void> {
  await client.delete('/me', { data: { password } })
}

export interface UsernameAvailability {
  username: string
  available: boolean
}

/** Ob ein Nutzername frei ist; öffentlich, damit die Registrierung es beim Tippen zeigen kann */
export async function checkUsername(
  client: ApiClient,
  username: string,
): Promise<UsernameAvailability> {
  const response = await client.get<UsernameAvailability>('/users/username-available', {
    params: { username },
  })
  return response.data
}

/** Personen dieser App nach Nutzernamen suchen; nur angemeldet, höchstens 20 Treffer */
export async function searchUsers(client: ApiClient, query: string): Promise<UserSummary[]> {
  const response = await client.get<UserSummary[]>('/users/search', { params: { q: query } })
  return response.data
}
