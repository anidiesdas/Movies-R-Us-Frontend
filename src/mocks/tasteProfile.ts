import type { Entry, MovieDetail, TasteBasis, TasteItem, TasteProfile } from '@/api/types'

import { db, MOCK_MOVIES } from './data'

/**
 * Geschmacksprofil wie `TasteProfileService` und `TasteMath` im Backend: Jeder Eintrag gibt
 * jedem Merkmal seines Films einen Beitrag, ältere zählen weniger (Halbwertszeit 180 Tage).
 */
const HALF_LIFE_DAYS = 180
const WATCHED_UNRATED = 0.3
const REWATCH_BONUS = 0.25
const MAX_REWATCHES = 4
const WATCHLIST = 0.5
/** Bewertung in Punkten (0–10): Beitrag `(Punkte − 5) / 5`, 10 Punkte ergeben `+1`, 0 Punkte `−1` */
const NEUTRAL_RATING = 5
const RATING_DIVISOR = 5
const MAX_GENRES = 10
const MAX_KEYWORDS = 10
/** Stichwörter je Film wie `moviesrus.taste.keywords-per-movie`; zufällig gleich groß wie die Grenze */
const KEYWORDS_PER_MOVIE = 10
const MAX_PEOPLE = 6
const CAST_PER_MOVIE = 3
const MS_PER_DAY = 86_400_000
const MIN_WEIGHT = 0.005
const TIME_ZONE = 'Europe/Berlin'

/** Stichwörter der Beispielfilme; TMDB liefert sie englisch, die Mocks haben sonst keine */
const MOCK_KEYWORDS: Record<number, [number, string][]> = {
  157336: [
    [9882, 'space'],
    [3801, 'space travel'],
    [4379, 'time travel'],
    [10_084, 'rescue'],
  ],
  120: [
    [818, 'based on novel or book'],
    [1721, 'fight'],
    [10_364, 'mission'],
  ],
  129: [
    [616, 'witch'],
    [1415, 'spirit'],
    [10_084, 'rescue'],
    [210_024, 'anime'],
  ],
  496243: [
    [10_235, 'family relationships'],
    [5565, 'class differences'],
    [3149, 'dark comedy'],
  ],
}

type Category = 'genres' | 'decades' | 'keywords' | 'directors' | 'actors'
type Weights = Record<Category, Map<string, { name: string; weight: number }>>

function valueOf(entry: Entry): number {
  switch (entry.status) {
    case 'WATCHED': {
      const base =
        entry.rating === null ? WATCHED_UNRATED : (entry.rating - NEUTRAL_RATING) / RATING_DIVISOR
      return base + REWATCH_BONUS * Math.min(entry.rewatchCount, MAX_REWATCHES)
    }
    case 'WATCHLIST':
      return WATCHLIST
    case 'DROPPED':
      // Abgebrochene Filme werden nicht getrackt und zählen nicht
      return 0
  }
}

/** Tag im Format `2026-12-26` in Berlin */
function dayOf(date: Date): string {
  return date.toLocaleDateString('sv-SE', { timeZone: TIME_ZONE })
}

function decay(entry: Entry, today: string): number {
  const day = entry.watchedOn ?? dayOf(new Date(entry.createdAt))
  const days = Math.max(0, (Date.parse(today) - Date.parse(day)) / MS_PER_DAY)
  return 0.5 ** (days / HALF_LIFE_DAYS)
}

function features(movie: MovieDetail): Record<Category, [string, string][]> {
  const decade = movie.year === null ? [] : [String(Math.floor(movie.year / 10) * 10)]
  return {
    genres: movie.genres.map((genre) => [String(genre.id), genre.name]),
    decades: decade.map((key) => [key, key]),
    keywords: (MOCK_KEYWORDS[movie.tmdbId] ?? [])
      .slice(0, KEYWORDS_PER_MOVIE)
      .map(([id, name]) => [String(id), name]),
    directors: movie.directors.map((person) => [String(person.id), person.name]),
    actors: movie.cast.slice(0, CAST_PER_MOVIE).map((person) => [String(person.id), person.name]),
  }
}

/**
 * Zwei Stellen wie `BigDecimal.setScale(2, HALF_UP)` im Backend: ab ,5 vom Nullpunkt weg
 * (−0,125 → −0,13). Gerundet wird die Dezimalschreibweise, damit 1,005 nicht zu 1,00 wird.
 */
export function round(value: number): number {
  const size = Math.abs(value)
  if (size < 1e-6) {
    return 0
  }
  return (Math.sign(value) * Math.round(Number(`${String(size)}e2`))) / 100
}

/** Gleich starke Merkmale stehen wie im Backend nach ihrem Schlüssel (Zeichen für Zeichen) */
function byKey(a: string, b: string): number {
  if (a === b) {
    return 0
  }
  return a < b ? -1 : 1
}

/** Stärkste Merkmale nach Betrag, dann von „mag“ bis „mag nicht“ sortiert */
function top(weights: Weights[Category], limit: number): TasteItem[] {
  const items = [...weights.entries()]
    .filter(([, item]) => Math.abs(item.weight) >= MIN_WEIGHT)
    .sort((a, b) => Math.abs(b[1].weight) - Math.abs(a[1].weight) || byKey(a[0], b[0]))
    .slice(0, limit)
  const max = Math.max(0, ...items.map(([, item]) => Math.abs(item.weight)))
  return items
    .sort((a, b) => b[1].weight - a[1].weight || byKey(a[0], b[0]))
    .map(([key, item]) => ({
      key,
      name: item.name,
      weight: round(item.weight),
      affinity: max === 0 ? 0 : round(item.weight / max),
    }))
}

/** Profil wie `GET /api/me/taste-profile`; `now` legt fest, ab wann ältere Einträge weniger zählen */
export function tasteProfileOf(userId: number, now: Date = new Date()): TasteProfile {
  const entries = db.entries.get(userId) ?? []
  const today = dayOf(now)
  const weights: Weights = {
    genres: new Map(),
    decades: new Map(),
    keywords: new Map(),
    directors: new Map(),
    actors: new Map(),
  }
  const basedOn: TasteBasis = { rated: 0, unrated: 0, watchlist: 0 }
  for (const entry of entries.filter((candidate) => candidate.status !== 'DROPPED')) {
    if (entry.status === 'WATCHED') {
      if (entry.rating === null) {
        basedOn.unrated += 1
      } else {
        basedOn.rated += 1
      }
    } else {
      basedOn.watchlist += 1
    }
    const movie = MOCK_MOVIES.find((candidate) => candidate.tmdbId === entry.tmdbId)
    if (!movie) {
      continue
    }
    const contribution = valueOf(entry) * decay(entry, today)
    const movieFeatures = features(movie)
    for (const category of Object.keys(weights) as Category[]) {
      for (const [key, name] of movieFeatures[category]) {
        const current = weights[category].get(key)?.weight ?? 0
        weights[category].set(key, { name, weight: current + contribution })
      }
    }
  }
  return {
    updatedAt: now.toISOString(),
    basedOn,
    genres: top(weights.genres, MAX_GENRES),
    decades: top(weights.decades, MAX_GENRES),
    keywords: top(weights.keywords, MAX_KEYWORDS),
    directors: top(weights.directors, MAX_PEOPLE),
    actors: top(weights.actors, MAX_PEOPLE),
  }
}
