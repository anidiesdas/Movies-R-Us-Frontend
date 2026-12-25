import { reactive, ref } from 'vue'
import { defineStore } from 'pinia'

import * as catalogApi from '@/api/catalog'
import { ApiError } from '@/api/errors'
import { useApiClient } from '@/api/injection'
import type {
  Collection,
  MovieDetail,
  MovieListType,
  MovieSummary,
  Provider,
  Providers,
} from '@/api/types'
import { t } from '@/i18n'

/** Ein geladener Wert mit Lade- und Fehlerzustand */
export interface Loadable<T> {
  data: T | null
  loading: boolean
  error: string | null
  status: number | null
}

function emptyLoadable<T>(): Loadable<T> {
  return { data: null, loading: false, error: null, status: null }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : t.common.unknownError
}

/** Mindestlänge der Suche, wie im Backend */
export const MIN_QUERY_LENGTH = 2

/**
 * Filme, Listen der Startseite, Anbieter und Suche. Filmdetails bleiben im Speicher, damit der Weg
 * zurück zur Startseite und wieder zum Film ohne neue Anfrage geht.
 */
export const useCatalogStore = defineStore('catalog', () => {
  const client = useApiClient()

  const lists = reactive<Partial<Record<MovieListType, Loadable<MovieSummary[]>>>>({})
  const movies = reactive(new Map<number, Loadable<MovieDetail>>())
  const providers = reactive(new Map<string, Loadable<Providers>>())
  const collections = reactive(new Map<number, Loadable<Collection>>())
  const providerCatalogs = reactive(new Map<string, Provider[]>())

  const searchQuery = ref('')
  const searchResults = ref<MovieSummary[]>([])
  const searchTotal = ref(0)
  const searchPage = ref(0)
  const searchLoading = ref(false)
  const searchError = ref<string | null>(null)
  let searchRun = 0

  async function load<T>(target: Loadable<T>, request: () => Promise<T>): Promise<void> {
    target.loading = true
    target.error = null
    target.status = null
    try {
      target.data = await request()
    } catch (error) {
      target.error = messageOf(error)
      target.status = error instanceof ApiError ? error.status : null
    } finally {
      target.loading = false
    }
  }

  function list(type: MovieListType): Loadable<MovieSummary[]> {
    lists[type] ??= emptyLoadable()
    return lists[type]
  }

  async function loadList(type: MovieListType): Promise<void> {
    const entry = list(type)
    if (entry.data !== null || entry.loading) {
      return
    }
    await load(entry, () => catalogApi.fetchMovieList(client, type))
  }

  function movie(tmdbId: number): Loadable<MovieDetail> {
    if (!movies.has(tmdbId)) {
      movies.set(tmdbId, emptyLoadable())
    }
    return movies.get(tmdbId) as Loadable<MovieDetail>
  }

  async function loadMovie(tmdbId: number): Promise<void> {
    const entry = movie(tmdbId)
    if ((entry.data !== null && !entry.data.stale) || entry.loading) {
      return
    }
    await load(entry, () => catalogApi.fetchMovie(client, tmdbId))
  }

  function providersFor(tmdbId: number, country: string): Loadable<Providers> {
    const key = `${String(tmdbId)}:${country}`
    if (!providers.has(key)) {
      providers.set(key, emptyLoadable())
    }
    return providers.get(key) as Loadable<Providers>
  }

  async function loadProviders(tmdbId: number, country: string): Promise<void> {
    const entry = providersFor(tmdbId, country)
    if (entry.data !== null || entry.loading) {
      return
    }
    await load(entry, () => catalogApi.fetchProviders(client, tmdbId, country))
  }

  function collection(id: number): Loadable<Collection> {
    if (!collections.has(id)) {
      collections.set(id, emptyLoadable())
    }
    return collections.get(id) as Loadable<Collection>
  }

  async function loadCollection(id: number): Promise<void> {
    const entry = collection(id)
    if (entry.data !== null || entry.loading) {
      return
    }
    await load(entry, () => catalogApi.fetchCollection(client, id))
  }

  async function loadProviderCatalog(country: string): Promise<Provider[]> {
    const cached = providerCatalogs.get(country)
    if (cached) {
      return cached
    }
    const result = await catalogApi.fetchProviderCatalog(client, country)
    providerCatalogs.set(country, result)
    return result
  }

  /** Sucht Filme; spätere Eingaben verwerfen ältere Antworten */
  async function search(query: string): Promise<void> {
    const trimmed = query.trim()
    const run = ++searchRun
    searchQuery.value = trimmed
    searchPage.value = 0
    searchError.value = null
    if (trimmed.length < MIN_QUERY_LENGTH) {
      searchResults.value = []
      searchTotal.value = 0
      searchLoading.value = false
      return
    }
    searchLoading.value = true
    try {
      const page = await catalogApi.searchMovies(client, trimmed, 0)
      if (run === searchRun) {
        searchResults.value = page.items
        searchTotal.value = page.total
      }
    } catch (error) {
      if (run === searchRun) {
        searchError.value = messageOf(error)
      }
    } finally {
      if (run === searchRun) {
        searchLoading.value = false
      }
    }
  }

  async function loadMoreResults(): Promise<void> {
    if (searchLoading.value || searchResults.value.length >= searchTotal.value) {
      return
    }
    const run = searchRun
    searchLoading.value = true
    try {
      const page = await catalogApi.searchMovies(client, searchQuery.value, searchPage.value + 1)
      if (run === searchRun) {
        searchPage.value = page.page
        searchResults.value = [...searchResults.value, ...page.items]
      }
    } catch (error) {
      searchError.value = messageOf(error)
    } finally {
      searchLoading.value = false
    }
  }

  /**
   * Erste Trefferseite einer Filmsuche, ohne die Suche der Startseite zu verändern; z. B. für
   * „Film hinzufügen“ in einer Gruppe. Unter zwei Zeichen ohne Anfrage.
   */
  async function findMovies(query: string): Promise<MovieSummary[]> {
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) {
      return []
    }
    return (await catalogApi.searchMovies(client, trimmed, 0)).items
  }

  function clearSearch(): void {
    void search('')
  }

  return {
    lists,
    searchQuery,
    searchResults,
    searchTotal,
    searchLoading,
    searchError,
    list,
    loadList,
    movie,
    loadMovie,
    providersFor,
    loadProviders,
    collection,
    loadCollection,
    loadProviderCatalog,
    search,
    loadMoreResults,
    findMovies,
    clearSearch,
  }
})
