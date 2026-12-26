import { ref } from 'vue'
import { defineStore } from 'pinia'

import * as catalogApi from '@/api/catalog'
import { useApiClient } from '@/api/injection'
import type { PersonSummary, UserSummary } from '@/api/types'
import * as userApi from '@/api/user'
import { t } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { MIN_QUERY_LENGTH } from '@/stores/catalog'

/** Bereiche der Suche: Filme (Katalog-Store), Personen von TMDB und Nutzer dieser App */
export const SEARCH_SCOPES = ['movies', 'people', 'users'] as const
export type SearchScope = (typeof SEARCH_SCOPES)[number]

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : t.common.unknownError
}

/**
 * Personen- und Nutzersuche der Startseite. Die Filmsuche bleibt im Katalog-Store; hier liegen
 * der Text des Suchfelds in der Kopfzeile und der gewählte Bereich, damit beides beim Zurückkehren
 * auf die Startseite erhalten bleibt.
 */
export const useSearchStore = defineStore('search', () => {
  const client = useApiClient()
  const auth = useAuthStore()

  const scope = ref<SearchScope>('movies')
  const query = ref('')
  /** Text im Suchfeld der Kopfzeile; die Startseite sucht damit und zeigt die Treffer */
  const input = ref('')

  const people = ref<PersonSummary[]>([])
  const peopleTotal = ref(0)
  const peoplePage = ref(0)
  const peopleLoading = ref(false)
  const peopleError = ref<string | null>(null)

  const users = ref<UserSummary[]>([])
  const usersLoading = ref(false)
  const usersError = ref<string | null>(null)

  /** Spätere Eingaben verwerfen ältere Antworten */
  let run = 0

  async function searchPeople(term: string, current: number): Promise<void> {
    peopleLoading.value = true
    try {
      const page = await catalogApi.searchPeople(client, term, 0)
      if (current === run) {
        people.value = page.items
        peopleTotal.value = page.total
        peoplePage.value = page.page
      }
    } catch (error) {
      if (current === run) {
        peopleError.value = messageOf(error)
      }
    } finally {
      if (current === run) {
        peopleLoading.value = false
      }
    }
  }

  async function searchUsers(term: string, current: number): Promise<void> {
    usersLoading.value = true
    try {
      const found = await userApi.searchUsers(client, term)
      if (current === run) {
        users.value = found
      }
    } catch (error) {
      if (current === run) {
        usersError.value = messageOf(error)
      }
    } finally {
      if (current === run) {
        usersLoading.value = false
      }
    }
  }

  /** Sucht Personen und, wenn angemeldet, Nutzer; unter zwei Zeichen ohne Anfrage */
  async function search(input: string): Promise<void> {
    const term = input.trim()
    const current = ++run
    query.value = term
    people.value = []
    peopleTotal.value = 0
    peoplePage.value = 0
    peopleError.value = null
    users.value = []
    usersError.value = null
    if (term.length < MIN_QUERY_LENGTH) {
      peopleLoading.value = false
      usersLoading.value = false
      return
    }
    await Promise.all([
      searchPeople(term, current),
      auth.isAuthenticated ? searchUsers(term, current) : Promise.resolve(),
    ])
  }

  async function loadMorePeople(): Promise<void> {
    if (peopleLoading.value || people.value.length >= peopleTotal.value) {
      return
    }
    const current = run
    peopleLoading.value = true
    try {
      const page = await catalogApi.searchPeople(client, query.value, peoplePage.value + 1)
      if (current === run) {
        peoplePage.value = page.page
        people.value = [...people.value, ...page.items]
      }
    } catch (error) {
      if (current === run) {
        peopleError.value = messageOf(error)
      }
    } finally {
      if (current === run) {
        peopleLoading.value = false
      }
    }
  }

  /** Vergisst Treffer und Bereich, z. B. beim Abmelden */
  function reset(): void {
    run++
    scope.value = 'movies'
    query.value = ''
    input.value = ''
    people.value = []
    peopleTotal.value = 0
    peoplePage.value = 0
    peopleLoading.value = false
    peopleError.value = null
    users.value = []
    usersLoading.value = false
    usersError.value = null
  }

  return {
    scope,
    query,
    input,
    people,
    peopleTotal,
    peopleLoading,
    peopleError,
    users,
    usersLoading,
    usersError,
    search,
    loadMorePeople,
    reset,
  }
})
