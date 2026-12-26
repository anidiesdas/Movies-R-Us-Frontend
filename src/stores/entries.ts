import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import * as entryApi from '@/api/entry'
import { useApiClient } from '@/api/injection'
import type { Entry, EntryStatus } from '@/api/types'
import { t } from '@/i18n'
import { useProgressStore } from '@/stores/progress'

/** So viele Einträge holt eine Anfrage; das Backend erlaubt höchstens 100 */
const PAGE_SIZE = 100

/** Änderbare Felder eines Eintrags; `version` ergänzt der Store selbst */
export interface EntryChanges {
  status: EntryStatus
  rating?: number | null
  watchedOn?: string | null
  tags?: string[]
}

/** Kennzahlen der eigenen Liste, aus den geladenen Einträgen berechnet */
export interface EntryStats {
  watched: number
  watchedThisYear: number
  watchlist: number
  averageRating: number | null
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : t.common.unknownError
}

/** Zeitpunkt, nach dem die Liste sortiert ist: gesehen, sonst gespeichert (wie im Backend) */
function sortTime(entry: Entry): number {
  return new Date(entry.watchedOn ?? entry.createdAt).getTime()
}

/** Eigene Filmliste: gesehen, Watchlist und abgebrochen, jeweils mit Zeitpunkt */
export const useEntriesStore = defineStore('entries', () => {
  const client = useApiClient()
  const progress = useProgressStore()

  const items = ref<Entry[]>([])
  const loaded = ref(false)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const sorted = computed(() =>
    [...items.value].sort((a, b) => sortTime(b) - sortTime(a) || b.id - a.id),
  )
  const watched = computed(() => sorted.value.filter((entry) => entry.status === 'WATCHED'))
  const watchlist = computed(() => sorted.value.filter((entry) => entry.status === 'WATCHLIST'))
  const dropped = computed(() => sorted.value.filter((entry) => entry.status === 'DROPPED'))
  /** Gesehen, aber noch ohne Sterne: der Reiter „Unbewertet“ in „Meine Filme“ */
  const unrated = computed(() => watched.value.filter((entry) => entry.rating === null))

  const stats = computed<EntryStats>(() => {
    const year = new Date().getFullYear()
    const ratings = watched.value
      .map((entry) => entry.rating)
      .filter((rating): rating is number => rating !== null)
    return {
      watched: watched.value.length,
      watchedThisYear: watched.value.filter(
        (entry) => new Date(entry.watchedOn ?? entry.createdAt).getFullYear() === year,
      ).length,
      watchlist: watchlist.value.length,
      averageRating:
        ratings.length === 0
          ? null
          : ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length,
    }
  })

  function byMovie(tmdbId: number): Entry | undefined {
    return items.value.find((entry) => entry.tmdbId === tmdbId)
  }

  function upsert(entry: Entry): void {
    items.value = byMovie(entry.tmdbId)
      ? items.value.map((candidate) => (candidate.tmdbId === entry.tmdbId ? entry : candidate))
      : [entry, ...items.value]
  }

  /** Lädt die ganze Liste, Seite für Seite */
  async function loadAll(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const all: Entry[] = []
      for (let page = 0; ; page++) {
        const result = await entryApi.fetchEntries(client, { page, size: PAGE_SIZE })
        all.push(...result.items)
        if (all.length >= result.total || result.items.length === 0) {
          break
        }
      }
      items.value = all
      loaded.value = true
    } catch (caught) {
      error.value = messageOf(caught)
    } finally {
      loading.value = false
    }
  }

  /** Lädt nur den Eintrag zu einem Film, z. B. für die Detailansicht */
  async function loadForMovie(tmdbId: number): Promise<Entry | undefined> {
    const result = await entryApi.fetchEntries(client, { tmdbId })
    const entry = result.items[0]
    if (entry) {
      upsert(entry)
    } else {
      items.value = items.value.filter((candidate) => candidate.tmdbId !== tmdbId)
    }
    return entry
  }

  async function add(tmdbId: number, changes: EntryChanges): Promise<Entry> {
    const entry = await entryApi.createEntry(client, {
      tmdbId,
      status: changes.status,
      rating: changes.rating ?? undefined,
      watchedOn: changes.watchedOn ?? undefined,
      tags: changes.tags,
    })
    upsert(entry)
    void progress.refresh()
    return entry
  }

  /**
   * Ändert einen Eintrag. Nicht angegebene Felder bleiben, wie sie sind; Bewertung und
   * Zeitpunkt gibt es nur bei gesehenen Filmen (sonst antwortet das Backend mit 400).
   */
  async function update(entry: Entry, changes: EntryChanges): Promise<Entry> {
    const watched = changes.status === 'WATCHED'
    const rating = changes.rating === undefined ? entry.rating : changes.rating
    const watchedOn = changes.watchedOn === undefined ? entry.watchedOn : changes.watchedOn
    const updated = await entryApi.updateEntry(client, entry.id, {
      status: changes.status,
      rating: watched ? (rating ?? undefined) : undefined,
      watchedOn: watched ? (watchedOn ?? undefined) : undefined,
      tags: changes.tags ?? entry.tags,
      version: entry.version,
    })
    upsert(updated)
    void progress.refresh()
    return updated
  }

  /**
   * Film nochmal gesehen: zählt `rewatchCount` hoch und bringt 2 XP. Die Version verhindert, dass
   * ein doppelter Klick zweimal zählt (dann `409`).
   */
  async function rewatch(entry: Entry, watchedOn?: string): Promise<Entry> {
    const updated = await entryApi.rewatchEntry(client, entry.id, {
      watchedOn,
      version: entry.version,
    })
    upsert(updated)
    void progress.refresh()
    return updated
  }

  /** Löscht den Eintrag; das Backend zieht die Punkte dafür wieder ab */
  async function remove(entry: Entry): Promise<void> {
    await entryApi.deleteEntry(client, entry.id)
    items.value = items.value.filter((candidate) => candidate.id !== entry.id)
    void progress.refresh()
  }

  function reset(): void {
    items.value = []
    loaded.value = false
    error.value = null
  }

  return {
    items,
    loaded,
    loading,
    error,
    watched,
    watchlist,
    dropped,
    unrated,
    stats,
    byMovie,
    loadAll,
    loadForMovie,
    add,
    update,
    rewatch,
    remove,
    reset,
  }
})
