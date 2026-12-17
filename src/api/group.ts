import type { ApiClient } from './client'
import type { Group, GroupMovie, ScoringMode } from './types'

function groupPath(groupId: number): string {
  return `/groups/${String(groupId)}`
}

export async function fetchGroups(client: ApiClient): Promise<Group[]> {
  const response = await client.get<Group[]>('/groups')
  return response.data
}

export async function fetchGroup(client: ApiClient, groupId: number): Promise<Group> {
  const response = await client.get<Group>(groupPath(groupId))
  return response.data
}

export async function createGroup(client: ApiClient, name: string): Promise<Group> {
  const response = await client.post<Group>('/groups', { name })
  return response.data
}

export async function joinGroup(client: ApiClient, inviteCode: string): Promise<Group> {
  const response = await client.post<Group>('/groups/join', { inviteCode })
  return response.data
}

export async function removeMember(
  client: ApiClient,
  groupId: number,
  userId: number,
): Promise<void> {
  await client.delete(`${groupPath(groupId)}/members/${String(userId)}`)
}

export async function updateSettings(
  client: ApiClient,
  groupId: number,
  scoringMode: ScoringMode,
): Promise<Group> {
  const response = await client.put<Group>(`${groupPath(groupId)}/settings`, { scoringMode })
  return response.data
}

export async function fetchGroupMovies(client: ApiClient, groupId: number): Promise<GroupMovie[]> {
  const response = await client.get<GroupMovie[]>(`${groupPath(groupId)}/movies`)
  return response.data
}

export async function addGroupMovie(
  client: ApiClient,
  groupId: number,
  tmdbId: number,
): Promise<GroupMovie> {
  const response = await client.post<GroupMovie>(`${groupPath(groupId)}/movies`, { tmdbId })
  return response.data
}

export async function removeGroupMovie(
  client: ApiClient,
  groupId: number,
  tmdbId: number,
): Promise<void> {
  await client.delete(`${groupPath(groupId)}/movies/${String(tmdbId)}`)
}
