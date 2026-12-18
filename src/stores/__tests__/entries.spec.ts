import { describe, expect, it } from 'vitest'

import type { ApiError } from '@/api/errors'
import { createHarness, db, useMockServer } from '@/__tests__/harness'

import { useEntriesStore } from '../entries'

useMockServer()

async function signedInStore() {
  const harness = createHarness()
  await harness.signIn()
  return useEntriesStore(harness.pinia)
}

describe('Filmlisten-Store', () => {
  it('lädt die Liste, trennt nach Status und rechnet die Zahlen aus', async () => {
    const entries = await signedInStore()

    await entries.loadAll()

    expect(entries.watched.map((entry) => entry.tmdbId)).toEqual([129])
    expect(entries.watchlist.map((entry) => entry.tmdbId)).toEqual([496243])
    expect(entries.stats).toMatchObject({ watched: 1, watchlist: 1, averageRating: 4.5 })
  })

  it('speichert gesehene Filme mit Datum und Uhrzeit', async () => {
    const entries = await signedInStore()

    const entry = await entries.add(157336, {
      status: 'WATCHED',
      watchedAt: '2026-12-01T19:30:00.000Z',
      rating: 4,
    })

    expect(entry.watchedAt).toBe('2026-12-01T19:30:00.000Z')
    expect(entry.createdAt).toBeTruthy()
    expect(entries.byMovie(157336)?.rating).toBe(4)
  })

  it('meldet doppelte Filme mit 409', async () => {
    const entries = await signedInStore()

    await expect(entries.add(129, { status: 'WATCHLIST' })).rejects.toMatchObject({
      status: 409,
    } satisfies Partial<ApiError>)
  })

  it('wechselt von der Watchlist auf gesehen im selben Eintrag', async () => {
    const entries = await signedInStore()
    await entries.loadAll()
    const onWatchlist = entries.byMovie(496243)
    if (!onWatchlist) {
      throw new Error('Watchlist-Eintrag fehlt')
    }

    const updated = await entries.update(onWatchlist, { status: 'WATCHED' })

    expect(updated.id).toBe(onWatchlist.id)
    expect(updated.watchedAt).not.toBeNull()
    expect(entries.watchlist).toHaveLength(0)
    expect(entries.watched).toHaveLength(2)
  })

  it('lehnt Bewertungen auf der Watchlist ab', async () => {
    const entries = await signedInStore()

    await expect(entries.add(157336, { status: 'WATCHLIST', rating: 3 })).rejects.toMatchObject({
      status: 400,
    })
  })

  it('lädt nur den Eintrag eines Films und löscht ihn', async () => {
    const entries = await signedInStore()

    const entry = await entries.loadForMovie(129)
    expect(entry?.id).toBe(11)
    await entries.remove(entry as NonNullable<typeof entry>)

    expect(entries.byMovie(129)).toBeUndefined()
    expect(db.entries.get(1)?.some((candidate) => candidate.id === 11)).toBe(false)
  })
})
