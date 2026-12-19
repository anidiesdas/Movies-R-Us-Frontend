import type { ApiClient } from './client'
import type {
  CollectionWatched,
  CollectionWatchedRequest,
  Entry,
  EntryCreateRequest,
  EntryRewatchRequest,
  EntryStatus,
  EntryUpdateRequest,
  Page,
} from './types'

const ENTRIES = '/me/entries'

export interface EntryQuery {
  status?: EntryStatus
  tmdbId?: number
  page?: number
  size?: number
}

export async function fetchEntries(
  client: ApiClient,
  query: EntryQuery = {},
): Promise<Page<Entry>> {
  const response = await client.get<Page<Entry>>(ENTRIES, { params: query })
  return response.data
}

export async function createEntry(client: ApiClient, request: EntryCreateRequest): Promise<Entry> {
  const response = await client.post<Entry>(ENTRIES, request)
  return response.data
}

export async function updateEntry(
  client: ApiClient,
  id: number,
  request: EntryUpdateRequest,
): Promise<Entry> {
  const response = await client.put<Entry>(`${ENTRIES}/${String(id)}`, request)
  return response.data
}

export async function deleteEntry(client: ApiClient, id: number): Promise<void> {
  await client.delete(`${ENTRIES}/${String(id)}`)
}

/** Schon gesehenen Film nochmal gesehen; braucht die zuletzt gelesene Version */
export async function rewatchEntry(
  client: ApiClient,
  id: number,
  request: EntryRewatchRequest,
): Promise<Entry> {
  const response = await client.post<Entry>(`${ENTRIES}/${String(id)}/rewatch`, request)
  return response.data
}

/** Alle erschienenen Teile einer Filmreihe als gesehen markieren */
export async function markCollectionWatched(
  client: ApiClient,
  request: CollectionWatchedRequest,
): Promise<CollectionWatched> {
  const response = await client.post<CollectionWatched>(`${ENTRIES}/collection`, request)
  return response.data
}
