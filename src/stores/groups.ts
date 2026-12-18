import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { useApiClient } from '@/api/injection'
import { ApiError } from '@/api/errors'
import * as groupApi from '@/api/group'
import type { Group, GroupMovie, ScoringMode } from '@/api/types'
import { de } from '@/i18n/de'

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : de.common.unknownError
}

/** Eigene Gruppen und die gerade geöffnete Gruppe mit ihren Filmen */
export const useGroupsStore = defineStore('groups', () => {
  const client = useApiClient()

  const groups = ref<Group[]>([])
  const loaded = ref(false)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const current = ref<Group | null>(null)
  const currentMovies = ref<GroupMovie[]>([])
  const currentError = ref<string | null>(null)
  /** HTTP-Status des letzten Fehlers beim Öffnen, z. B. 404 für eine fremde oder gelöschte Gruppe */
  const currentStatus = ref<number | null>(null)
  const currentLoading = ref(false)

  const isAdmin = computed(() => current.value?.myRole === 'ADMIN')

  function upsert(group: Group): void {
    const index = groups.value.findIndex((candidate) => candidate.id === group.id)
    if (index === -1) {
      groups.value = [...groups.value, group]
    } else {
      groups.value = groups.value.map((candidate) =>
        candidate.id === group.id ? group : candidate,
      )
    }
    if (current.value?.id === group.id) {
      current.value = group
    }
  }

  async function loadGroups(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      groups.value = await groupApi.fetchGroups(client)
      loaded.value = true
    } catch (caught) {
      error.value = messageOf(caught)
    } finally {
      loading.value = false
    }
  }

  async function create(name: string): Promise<Group> {
    const group = await groupApi.createGroup(client, name)
    upsert(group)
    return group
  }

  async function join(inviteCode: string): Promise<Group> {
    const group = await groupApi.joinGroup(client, inviteCode)
    upsert(group)
    return group
  }

  async function open(groupId: number): Promise<void> {
    currentLoading.value = true
    currentError.value = null
    currentStatus.value = null
    if (current.value?.id !== groupId) {
      current.value = null
      currentMovies.value = []
    }
    try {
      const [group, movies] = await Promise.all([
        groupApi.fetchGroup(client, groupId),
        groupApi.fetchGroupMovies(client, groupId),
      ])
      current.value = group
      currentMovies.value = movies
    } catch (caught) {
      currentError.value = messageOf(caught)
      currentStatus.value = caught instanceof ApiError ? caught.status : null
    } finally {
      currentLoading.value = false
    }
  }

  async function updateScoringMode(scoringMode: ScoringMode): Promise<void> {
    if (!current.value) {
      return
    }
    upsert(await groupApi.updateSettings(client, current.value.id, scoringMode))
  }

  /** Entfernt ein Mitglied; ist es die eigene Person, verlässt sie die Gruppe */
  async function removeMember(userId: number, isSelf: boolean): Promise<void> {
    if (!current.value) {
      return
    }
    const groupId = current.value.id
    await groupApi.removeMember(client, groupId, userId)
    if (isSelf) {
      groups.value = groups.value.filter((group) => group.id !== groupId)
      current.value = null
      currentMovies.value = []
    } else {
      upsert(await groupApi.fetchGroup(client, groupId))
    }
  }

  async function addMovie(tmdbId: number): Promise<void> {
    if (current.value) {
      await addMovieTo(current.value.id, tmdbId)
    }
  }

  /** Fügt einen Film einer beliebigen eigenen Gruppe hinzu, z. B. aus der Detailansicht */
  async function addMovieTo(groupId: number, tmdbId: number): Promise<void> {
    const added = await groupApi.addGroupMovie(client, groupId, tmdbId)
    if (current.value?.id === groupId) {
      currentMovies.value = [added, ...currentMovies.value]
    }
  }

  async function removeMovie(tmdbId: number): Promise<void> {
    if (!current.value) {
      return
    }
    await groupApi.removeGroupMovie(client, current.value.id, tmdbId)
    currentMovies.value = currentMovies.value.filter((movie) => movie.tmdbId !== tmdbId)
  }

  function reset(): void {
    groups.value = []
    loaded.value = false
    current.value = null
    currentMovies.value = []
  }

  return {
    groups,
    loaded,
    loading,
    error,
    current,
    currentMovies,
    currentError,
    currentStatus,
    currentLoading,
    isAdmin,
    loadGroups,
    create,
    join,
    open,
    updateScoringMode,
    removeMember,
    addMovie,
    addMovieTo,
    removeMovie,
    reset,
  }
})
