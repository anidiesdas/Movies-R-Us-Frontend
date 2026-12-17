import type { ApiClient } from './client'

/** Antwort von `GET /api/status` */
export interface ServerStatus {
  name: string
  version: string
  time: string
}

export async function fetchStatus(client: ApiClient): Promise<ServerStatus> {
  const response = await client.get<ServerStatus>('/status')
  return response.data
}
