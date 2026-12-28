import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import * as adminApi from '@/api/admin'
import { ApiError } from '@/api/errors'
import { useApiClient } from '@/api/injection'
import type {
  AdminBadgeCategory,
  AdminCosmetic,
  AdminMilestone,
  BadgeCategoryRequest,
  CosmeticCategory,
  CosmeticCreateRequest,
  CosmeticUpdateRequest,
  LoginRequest,
  MilestoneCreateRequest,
  MilestoneUpdateRequest,
} from '@/api/types'

/** Schlüssel im sessionStorage: Die Verwaltung bleibt nur in diesem Tab angemeldet */
export const ADMIN_STORAGE_KEY = 'moviesrus.admin'

interface StoredSession {
  token: string
  expiresAt: string
}

function readSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(ADMIN_STORAGE_KEY)
    const session = raw ? (JSON.parse(raw) as Partial<StoredSession>) : null
    return session?.token && session.expiresAt ? (session as StoredSession) : null
  } catch {
    return null
  }
}

function writeSession(session: StoredSession | null): void {
  try {
    if (session) {
      sessionStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(session))
    } else {
      sessionStorage.removeItem(ADMIN_STORAGE_KEY)
    }
  } catch {
    // Privater Modus: gilt bis zum Neuladen
  }
}

/** Bewegt ein Element um einen Platz; liefert die neue Reihenfolge der Schlüssel oder `null` */
export function moved(keys: string[], key: string, direction: -1 | 1): string[] | null {
  const from = keys.indexOf(key)
  const to = from + direction
  if (from < 0 || to < 0 || to >= keys.length) {
    return null
  }
  const next = [...keys]
  next.splice(from, 1)
  next.splice(to, 0, key)
  return next
}

/**
 * Verwaltung für Meilensteine, Abzeichen und Cosmetics. Das Token ist kein Konto: Es hat kein
 * Refresh-Token und gilt 60 Minuten. Antwortet das Backend mit `401` oder `403`, ist die Sitzung
 * vorbei (`expired`), und die Seite schickt zur Anmeldung der Verwaltung.
 */
export const useAdminStore = defineStore('admin', () => {
  const client = useApiClient()

  const session = ref<StoredSession | null>(readSession())
  const expired = ref(false)
  const milestones = ref<AdminMilestone[]>([])
  /** Kategorien der Abzeichen in der Reihenfolge der Anzeige */
  const categories = ref<AdminBadgeCategory[]>([])
  const cosmetics = ref<AdminCosmetic[]>([])

  const isAuthenticated = computed(
    () => session.value !== null && Date.parse(session.value.expiresAt) > Date.now(),
  )

  /** Teile je Ebene in der Reihenfolge, die der Avatar-Editor zeigt */
  const cosmeticsByCategory = computed(() => {
    const groups = new Map<CosmeticCategory, AdminCosmetic[]>()
    for (const cosmetic of cosmetics.value) {
      groups.set(cosmetic.category, [...(groups.get(cosmetic.category) ?? []), cosmetic])
    }
    return groups
  })

  function token(): string {
    if (!session.value || !isAuthenticated.value) {
      expired.value = session.value !== null
      throw new ApiError(401, 'Bitte melde dich in der Verwaltung an.')
    }
    return session.value.token
  }

  /** Führt eine Anfrage aus; bei `401` oder `403` ist die Sitzung der Verwaltung zu Ende */
  async function call<T>(request: (token: string) => Promise<T>): Promise<T> {
    try {
      return await request(token())
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        expired.value = true
        logout()
      }
      throw error
    }
  }

  async function login(request: LoginRequest): Promise<void> {
    const result = await adminApi.login(client, request)
    session.value = { token: result.accessToken, expiresAt: result.accessTokenExpiresAt }
    expired.value = false
    writeSession(session.value)
  }

  function logout(): void {
    session.value = null
    milestones.value = []
    categories.value = []
    cosmetics.value = []
    writeSession(null)
  }

  async function load(): Promise<void> {
    const [nextMilestones, nextCategories, nextCosmetics] = await call((auth) =>
      Promise.all([
        adminApi.fetchMilestones(client, auth),
        adminApi.fetchCategories(client, auth),
        adminApi.fetchCosmetics(client, auth),
      ]),
    )
    categories.value = nextCategories
    milestones.value = nextMilestones
    cosmetics.value = nextCosmetics
  }

  function replaceMilestone(next: AdminMilestone): void {
    const index = milestones.value.findIndex((milestone) => milestone.key === next.key)
    milestones.value =
      index < 0
        ? [...milestones.value, next]
        : milestones.value.map((milestone, position) => (position === index ? next : milestone))
  }

  function replaceCosmetic(next: AdminCosmetic): void {
    const index = cosmetics.value.findIndex((cosmetic) => cosmetic.key === next.key)
    cosmetics.value =
      index < 0
        ? [...cosmetics.value, next]
        : cosmetics.value.map((cosmetic, position) => (position === index ? next : cosmetic))
  }

  async function createMilestone(request: MilestoneCreateRequest): Promise<AdminMilestone> {
    const created = await call((auth) => adminApi.createMilestone(client, auth, request))
    replaceMilestone(created)
    return created
  }

  async function updateMilestone(
    key: string,
    request: MilestoneUpdateRequest,
  ): Promise<AdminMilestone> {
    const updated = await call((auth) => adminApi.updateMilestone(client, auth, key, request))
    replaceMilestone(updated)
    return updated
  }

  async function deleteMilestone(key: string): Promise<void> {
    await call((auth) => adminApi.deleteMilestone(client, auth, key))
    milestones.value = milestones.value.filter((milestone) => milestone.key !== key)
  }

  async function moveMilestone(key: string, direction: -1 | 1): Promise<void> {
    const keys = moved(
      milestones.value.map((milestone) => milestone.key),
      key,
      direction,
    )
    if (keys) {
      milestones.value = await call((auth) => adminApi.reorderMilestones(client, auth, keys))
    }
  }

  async function uploadMilestoneIcon(key: string, file: Blob): Promise<void> {
    replaceMilestone(await call((auth) => adminApi.uploadMilestoneImage(client, auth, key, file)))
  }

  async function removeMilestoneIcon(key: string): Promise<void> {
    await call((auth) => adminApi.deleteMilestoneImage(client, auth, key))
    const milestone = milestones.value.find((candidate) => candidate.key === key)
    if (milestone) {
      replaceMilestone({ ...milestone, imageUrl: null })
    }
  }

  async function createCategory(request: BadgeCategoryRequest): Promise<void> {
    const created = await call((auth) => adminApi.createCategory(client, auth, request))
    categories.value = [...categories.value, created]
  }

  async function updateCategory(key: string, request: BadgeCategoryRequest): Promise<void> {
    const updated = await call((auth) => adminApi.updateCategory(client, auth, key, request))
    categories.value = categories.value.map((category) =>
      category.key === key ? updated : category,
    )
  }

  async function deleteCategory(key: string): Promise<void> {
    await call((auth) => adminApi.deleteCategory(client, auth, key))
    categories.value = categories.value.filter((category) => category.key !== key)
  }

  async function moveCategory(key: string, direction: -1 | 1): Promise<void> {
    const keys = moved(
      categories.value.map((category) => category.key),
      key,
      direction,
    )
    if (keys) {
      categories.value = await call((auth) => adminApi.reorderCategories(client, auth, keys))
    }
  }

  async function createCosmetic(request: CosmeticCreateRequest): Promise<AdminCosmetic> {
    const created = await call((auth) => adminApi.createCosmetic(client, auth, request))
    // Neue Teile stehen am Ende ihrer Ebene; die Liste vom Backend hat die richtige Reihenfolge
    cosmetics.value = await call((auth) => adminApi.fetchCosmetics(client, auth))
    await refreshMilestones()
    return created
  }

  async function updateCosmetic(
    key: string,
    request: CosmeticUpdateRequest,
  ): Promise<AdminCosmetic> {
    const updated = await call((auth) => adminApi.updateCosmetic(client, auth, key, request))
    replaceCosmetic(updated)
    await refreshMilestones()
    return updated
  }

  /** Belohnungen der Meilensteine folgen den Cosmetics, darum nach jeder Änderung neu laden */
  async function refreshMilestones(): Promise<void> {
    milestones.value = await call((auth) => adminApi.fetchMilestones(client, auth))
  }

  async function moveCosmetic(key: string, direction: -1 | 1): Promise<void> {
    const cosmetic = cosmetics.value.find((candidate) => candidate.key === key)
    if (!cosmetic) {
      return
    }
    const siblings = cosmeticsByCategory.value.get(cosmetic.category) ?? []
    const keys = moved(
      siblings.map((sibling) => sibling.key),
      key,
      direction,
    )
    if (keys) {
      cosmetics.value = await call((auth) =>
        adminApi.reorderCosmetics(client, auth, cosmetic.category, keys),
      )
    }
  }

  async function uploadImage(key: string, file: Blob): Promise<void> {
    replaceCosmetic(await call((auth) => adminApi.uploadCosmeticImage(client, auth, key, file)))
  }

  async function removeImage(key: string): Promise<void> {
    await call((auth) => adminApi.deleteCosmeticImage(client, auth, key))
    const cosmetic = cosmetics.value.find((candidate) => candidate.key === key)
    if (cosmetic) {
      replaceCosmetic({ ...cosmetic, imageUrl: null })
    }
  }

  return {
    session,
    expired,
    milestones,
    categories,
    cosmetics,
    isAuthenticated,
    cosmeticsByCategory,
    login,
    logout,
    load,
    createMilestone,
    updateMilestone,
    deleteMilestone,
    moveMilestone,
    uploadMilestoneIcon,
    removeMilestoneIcon,
    createCategory,
    updateCategory,
    deleteCategory,
    moveCategory,
    createCosmetic,
    updateCosmetic,
    moveCosmetic,
    uploadImage,
    removeImage,
  }
})
