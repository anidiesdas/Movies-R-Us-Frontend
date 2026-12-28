import { beforeAll, describe, expect, it } from 'vitest'

import { db, MOCK_MOVIES } from '../data'
import { loadDemoData } from '../demo'
import { titleLines } from '../demo/images'
import { progressOf } from '../handlers'

const ANI = 1

describe('Vorführdaten', () => {
  beforeAll(() => {
    loadDemoData()
  })

  it('füllen Filmliste und Watchlist mit verschiedenen Bewertungen', () => {
    const entries = db.entries.get(ANI) ?? []
    const watched = entries.filter((entry) => entry.status === 'WATCHED')

    expect(watched.length).toBeGreaterThanOrEqual(40)
    expect(new Set(watched.map((entry) => entry.rating)).size).toBeGreaterThanOrEqual(10)
    expect(entries.filter((entry) => entry.status === 'WATCHLIST').length).toBeGreaterThanOrEqual(
      10,
    )
    expect(new Set(entries.map((entry) => entry.tmdbId)).size).toBe(entries.length)
  })

  it('zeigen in jeder Reihe der Startseite 20 verschiedene Filme', () => {
    const lists = Object.values(db.movieLists)

    expect(lists).toHaveLength(5)
    for (const ids of lists) {
      expect(new Set(ids).size).toBe(20)
    }
  })

  it('haben nur vollständige Filme mit eindeutiger ID', () => {
    expect(new Set(MOCK_MOVIES.map((movie) => movie.tmdbId)).size).toBe(MOCK_MOVIES.length)
    const incomplete = MOCK_MOVIES.filter(
      (movie) =>
        !movie.overview ||
        !movie.runtime ||
        movie.genres.length === 0 ||
        movie.genres.some((genre) => genre.id === 0),
    )

    expect(incomplete.map((movie) => movie.title)).toEqual([])
  })

  it('legen fünf Gruppen mit Mitgliedern und unterschiedlichen Filmen an', () => {
    expect(db.groups).toHaveLength(5)
    const shelves = db.groups.map((group) => db.groupMovies.get(group.id) ?? [])

    expect(db.groups.every((group) => group.members.length >= 3)).toBe(true)
    expect(shelves.every((shelf) => shelf.length >= 5)).toBe(true)
    expect(new Set(shelves.map((shelf) => shelf[0]?.tmdbId)).size).toBeGreaterThan(3)
  })

  it('bringen Avatare, Abzeichen und Level mit', () => {
    const avatars = db.avatars.get(ANI) ?? []
    expect(avatars).toHaveLength(6)
    expect(avatars.filter((avatar) => avatar.active)).toHaveLength(1)
    expect(db.badges.get(ANI)?.size).toBeGreaterThan(10)
    expect(db.pins.get(ANI)).toHaveLength(3)
    expect(progressOf(ANI).level).toBeGreaterThan(5)
  })

  it('brechen lange Titel für das Poster um', () => {
    expect(titleLines('Der Herr der Ringe')).toEqual(['Der Herr der', 'Ringe'])
  })
})
