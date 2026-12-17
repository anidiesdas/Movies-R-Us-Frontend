import type { ApiClient } from './client'
import type { PasswordChangeRequest, ProfileUpdateRequest, User } from './types'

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
