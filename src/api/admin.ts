import type { ApiClient } from './client'
import type {
  AdminCosmetic,
  AdminMilestone,
  AdminToken,
  CosmeticCategory,
  CosmeticCreateRequest,
  CosmeticUpdateRequest,
  LoginRequest,
  MilestoneCreateRequest,
  MilestoneUpdateRequest,
} from './types'

/**
 * Verwaltung für Meilensteine, Abzeichen und Cosmetics (`/api/admin/...`). Jede Anfrage trägt das
 * Token der Verwaltung selbst; das Token einer angemeldeten Person bleibt davon unberührt.
 */
function auth(token: string) {
  return { headers: { Authorization: `Bearer ${token}` } }
}

/** Anmelden mit `ADMIN_EMAIL` und dem Passwort zu `ADMIN_PASSWORD_HASH` aus dem Backend */
export async function login(client: ApiClient, request: LoginRequest): Promise<AdminToken> {
  const response = await client.post<AdminToken>('/admin/auth/login', request)
  return response.data
}

export async function fetchMilestones(client: ApiClient, token: string): Promise<AdminMilestone[]> {
  const response = await client.get<AdminMilestone[]>('/admin/milestones', auth(token))
  return response.data
}

export async function createMilestone(
  client: ApiClient,
  token: string,
  request: MilestoneCreateRequest,
): Promise<AdminMilestone> {
  const response = await client.post<AdminMilestone>('/admin/milestones', request, auth(token))
  return response.data
}

export async function updateMilestone(
  client: ApiClient,
  token: string,
  key: string,
  request: MilestoneUpdateRequest,
): Promise<AdminMilestone> {
  const response = await client.put<AdminMilestone>(
    `/admin/milestones/${encodeURIComponent(key)}`,
    request,
    auth(token),
  )
  return response.data
}

/** Nur für Meilensteine, die niemand erreicht hat und an denen kein Teil hängt (sonst `409`) */
export async function deleteMilestone(
  client: ApiClient,
  token: string,
  key: string,
): Promise<void> {
  await client.delete(`/admin/milestones/${encodeURIComponent(key)}`, auth(token))
}

/** Neue Reihenfolge mit allen Schlüsseln */
export async function reorderMilestones(
  client: ApiClient,
  token: string,
  keys: string[],
): Promise<AdminMilestone[]> {
  const response = await client.put<AdminMilestone[]>(
    '/admin/milestones/order',
    { keys },
    auth(token),
  )
  return response.data
}

export async function fetchCosmetics(client: ApiClient, token: string): Promise<AdminCosmetic[]> {
  const response = await client.get<AdminCosmetic[]>('/admin/cosmetics', auth(token))
  return response.data
}

export async function createCosmetic(
  client: ApiClient,
  token: string,
  request: CosmeticCreateRequest,
): Promise<AdminCosmetic> {
  const response = await client.post<AdminCosmetic>('/admin/cosmetics', request, auth(token))
  return response.data
}

export async function updateCosmetic(
  client: ApiClient,
  token: string,
  key: string,
  request: CosmeticUpdateRequest,
): Promise<AdminCosmetic> {
  const response = await client.put<AdminCosmetic>(
    `/admin/cosmetics/${encodeURIComponent(key)}`,
    request,
    auth(token),
  )
  return response.data
}

/** Neue Reihenfolge einer Ebene mit allen ihren Schlüsseln; liefert alle Cosmetics */
export async function reorderCosmetics(
  client: ApiClient,
  token: string,
  category: CosmeticCategory,
  keys: string[],
): Promise<AdminCosmetic[]> {
  const response = await client.put<AdminCosmetic[]>(
    '/admin/cosmetics/order',
    { category, keys },
    auth(token),
  )
  return response.data
}

/** Lädt ein Bild roh hoch (WebP oder PNG, höchstens 2 MB) */
export async function uploadCosmeticImage(
  client: ApiClient,
  token: string,
  key: string,
  file: Blob,
): Promise<AdminCosmetic> {
  const response = await client.put<AdminCosmetic>(
    `/admin/cosmetics/${encodeURIComponent(key)}/image`,
    file,
    {
      headers: { ...auth(token).headers, 'Content-Type': file.type || 'application/octet-stream' },
    },
  )
  return response.data
}

export async function deleteCosmeticImage(
  client: ApiClient,
  token: string,
  key: string,
): Promise<void> {
  await client.delete(`/admin/cosmetics/${encodeURIComponent(key)}/image`, auth(token))
}
