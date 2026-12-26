import { ref } from 'vue'
import { defineStore } from 'pinia'

import { ApiError } from '@/api/errors'
import { useApiClient } from '@/api/injection'
import * as socialApi from '@/api/social'
import type { ProfileComment, UserProfile } from '@/api/types'
import { t } from '@/i18n'

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : t.common.unknownError
}

/** Geöffnete Profilseite mit Kommentaren, dazu Freundschaftsanfragen und Kommentare schreiben */
export const useSocialStore = defineStore('social', () => {
  const client = useApiClient()

  const profile = ref<UserProfile | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  /** HTTP-Status des letzten Fehlers, z. B. 404 für einen unbekannten Nutzernamen */
  const status = ref<number | null>(null)

  const comments = ref<ProfileComment[]>([])
  const commentsTotal = ref(0)
  const commentsPage = ref(0)
  const commentsLoading = ref(false)

  /** Läuft gerade eine Freundschaftsaktion; sperrt den Knopf gegen doppelte Klicks */
  const friendBusy = ref(false)
  const friendError = ref<string | null>(null)

  let run = 0

  async function load(username: string): Promise<void> {
    const current = ++run
    loading.value = true
    error.value = null
    status.value = null
    friendError.value = null
    if (profile.value?.username !== username) {
      profile.value = null
      comments.value = []
    }
    try {
      const [loaded, page] = await Promise.all([
        socialApi.fetchUserProfile(client, username),
        socialApi.fetchComments(client, username),
      ])
      if (current !== run) {
        return
      }
      profile.value = loaded
      comments.value = page.items
      commentsTotal.value = page.total
      commentsPage.value = 0
    } catch (caught) {
      if (current === run) {
        error.value = messageOf(caught)
        status.value = caught instanceof ApiError ? caught.status : null
        profile.value = null
      }
    } finally {
      if (current === run) {
        loading.value = false
      }
    }
  }

  /** Lädt das Profil still neu, z. B. nach einer Freundschaftsaktion (Zahlen und Freunde) */
  async function refresh(): Promise<void> {
    if (!profile.value) {
      return
    }
    const current = run
    const loaded = await socialApi.fetchUserProfile(client, profile.value.username)
    if (current === run) {
      profile.value = loaded
    }
  }

  async function loadMoreComments(): Promise<void> {
    if (!profile.value || commentsLoading.value) {
      return
    }
    commentsLoading.value = true
    try {
      const page = await socialApi.fetchComments(
        client,
        profile.value.username,
        commentsPage.value + 1,
      )
      const known = new Set(comments.value.map((comment) => comment.id))
      comments.value = [...comments.value, ...page.items.filter((item) => !known.has(item.id))]
      commentsTotal.value = page.total
      commentsPage.value = page.page
    } finally {
      commentsLoading.value = false
    }
  }

  async function addComment(body: string): Promise<void> {
    if (!profile.value) {
      return
    }
    const created = await socialApi.createComment(client, profile.value.username, body)
    comments.value = [created, ...comments.value]
    commentsTotal.value += 1
    profile.value.counts.comments += 1
  }

  async function removeComment(commentId: number): Promise<void> {
    if (!profile.value) {
      return
    }
    await socialApi.deleteComment(client, profile.value.username, commentId)
    comments.value = comments.value.filter((comment) => comment.id !== commentId)
    commentsTotal.value = Math.max(0, commentsTotal.value - 1)
    profile.value.counts.comments = Math.max(0, profile.value.counts.comments - 1)
  }

  async function friendAction(action: () => Promise<unknown>): Promise<void> {
    if (friendBusy.value) {
      return
    }
    friendBusy.value = true
    friendError.value = null
    try {
      await action()
      await refresh()
    } catch (caught) {
      friendError.value = messageOf(caught)
      // Hat sich die Beziehung inzwischen anders geändert (409), zeigt das Profil den neuen Stand
      await refresh().catch(() => undefined)
    } finally {
      friendBusy.value = false
    }
  }

  /** Fragt die Person des Profils an oder nimmt ihre Anfrage an */
  function addFriend(): Promise<void> {
    const username = profile.value?.username
    return username
      ? friendAction(() => socialApi.requestFriend(client, username))
      : Promise.resolve()
  }

  /** Beendet die Freundschaft, lehnt die Anfrage ab oder zieht die eigene zurück */
  function removeFriend(): Promise<void> {
    const id = profile.value?.id
    return id === undefined
      ? Promise.resolve()
      : friendAction(() => socialApi.removeFriend(client, id))
  }

  function reset(): void {
    run++
    profile.value = null
    loading.value = false
    error.value = null
    status.value = null
    comments.value = []
    commentsTotal.value = 0
    commentsPage.value = 0
    friendBusy.value = false
    friendError.value = null
  }

  return {
    profile,
    loading,
    error,
    status,
    comments,
    commentsTotal,
    commentsLoading,
    friendBusy,
    friendError,
    load,
    loadMoreComments,
    addComment,
    removeComment,
    addFriend,
    removeFriend,
    reset,
  }
})
