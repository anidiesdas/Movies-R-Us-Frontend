import type { ApiClient } from './client'
import type { Progress } from './types'

/** Eigene Erfahrungspunkte, Level und Platz auf dem Spielfeld */
export async function fetchProgress(client: ApiClient): Promise<Progress> {
  const response = await client.get<Progress>('/me/progress')
  return response.data
}
