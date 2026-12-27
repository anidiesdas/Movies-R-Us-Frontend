import { describe, expect, it } from 'vitest'

import type { Entry } from '@/api/types'
import { round, tasteProfileOf } from '@/mocks/tasteProfile'
import { createHarness, db, useMockServer } from '@/__tests__/harness'

import { useTasteStore } from '../taste'

useMockServer()

/** Ein Tag nach dem Eintragen von Parasite: beide Einträge zählen fast voll */
const NOW = new Date('2026-12-03T12:00:00Z')

function ownEntries(): Entry[] {
  return db.entries.get(1) ?? []
}

describe('Geschmacks-Store', () => {
  it('lädt das eigene Profil und vergisst es beim Zurücksetzen', async () => {
    const harness = createHarness()
    await harness.signIn()
    const taste = useTasteStore(harness.pinia)

    const profile = await taste.load()

    expect(profile.basedOn).toEqual({ rated: 1, unrated: 0, watchlist: 1 })
    expect(taste.profile?.genres.length).toBeGreaterThan(0)
    taste.reset()
    expect(taste.profile).toBeNull()
  })

  it('rechnet in den Mocks wie das Backend: Bewertung vor Watchlist, Merkmale aus dem Film', () => {
    const profile = tasteProfileOf(1, NOW)

    // Chihiro mit 9 Punkten zählt (9 − 5) / 5 = 0,8, Parasite auf der Watchlist 0,5
    expect(profile.genres[0]?.affinity).toBe(1)
    expect(profile.genres.slice(0, 3).map((genre) => genre.name)).toEqual(
      expect.arrayContaining(['Animation', 'Familie', 'Fantasy']),
    )
    const drama = profile.genres.find((genre) => genre.name === 'Drama')
    // 0,5 / 0,8 = 0,63, Chihiro ist zwölf Tage älter und zählt etwas weniger: 0,65
    expect(drama?.affinity).toBe(0.65)
    expect(profile.decades.map((decade) => decade.key)).toEqual(['2000', '2010'])
    expect(profile.directors[0]?.name).toBe('Hayao Miyazaki')
    expect(profile.keywords.map((keyword) => keyword.name)).toContain('witch')
  })

  it('lässt Abgebrochenes ganz weg und zählt erneutes Sehen dazu', () => {
    const [chihiro] = ownEntries()
    if (!chihiro) {
      throw new Error('Beispieleintrag fehlt')
    }
    db.entries.set(1, [
      { ...chihiro, rating: null, rewatchCount: 2 },
      { ...chihiro, id: 99, tmdbId: 157336, status: 'DROPPED', rating: null, watchedOn: null },
    ])

    const profile = tasteProfileOf(1, NOW)

    // Abgebrochene Filme werden nicht getrackt: Interstellar zählt weder in basedOn noch als Merkmal
    expect(profile.basedOn).toEqual({ rated: 0, unrated: 1, watchlist: 0 })
    expect(profile.genres.map((genre) => genre.name)).not.toContain('Science-Fiction')
    expect(profile.actors.map((actor) => actor.name)).not.toContain('Anne Hathaway')
    // Chihiro ohne Bewertung, zweimal erneut gesehen: 0,3 + 2 × 0,25 = 0,8, alles positiv
    expect(profile.genres.every((genre) => genre.affinity > 0)).toBe(true)
  })

  it.each([
    [10, 1],
    [9, 0.8],
    [7.5, 0.5],
    [2, -0.6],
    [0, -1],
  ])('rechnet %s Punkte als Beitrag %s, also (Punkte − 5) / 5', (rating, expected) => {
    const [chihiro] = ownEntries()
    if (!chihiro) {
      throw new Error('Beispieleintrag fehlt')
    }
    db.entries.set(1, [{ ...chihiro, rating }])

    // am Tag des Schauens zählt der Beitrag voll, jedes Genre von Chihiro bekommt ihn ganz
    const profile = tasteProfileOf(1, new Date(`${chihiro.watchedOn ?? ''}T12:00:00Z`))

    expect(profile.genres.map((genre) => genre.weight)).toEqual(profile.genres.map(() => expected))
  })

  it('lässt 5 Punkte neutral: der Film ändert das Profil nicht', () => {
    const [chihiro] = ownEntries()
    if (!chihiro) {
      throw new Error('Beispieleintrag fehlt')
    }
    db.entries.set(1, [{ ...chihiro, rating: 5 }])

    const profile = tasteProfileOf(1, NOW)

    expect(profile.basedOn.rated).toBe(1)
    expect(profile.genres).toEqual([])
  })

  it.each([
    [-0.125, -0.13],
    [0.125, 0.13],
    [1.005, 1.01],
    [0.654, 0.65],
    [0, 0],
  ])('rundet %d wie das Backend (HALF_UP) auf %d', (value, expected) => {
    expect(round(value)).toBe(expected)
  })
})
