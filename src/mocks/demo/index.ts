import type {
  Avatar,
  AvatarParts,
  Entry,
  EntryStatus,
  Group,
  GroupMovie,
  HairColor,
  Member,
  MovieDetail,
  Person,
  ScoringMode,
} from '@/api/types'
import { DEFAULT_PARTS, faceOf } from '@/composables/useAvatar'
import { toDay } from '@/composables/useFormat'

import {
  db,
  MOCK_COLLECTION,
  MOCK_COLLECTIONS,
  MOCK_MOVIES,
  MOCK_PASSWORD,
  MOCK_PROVIDERS,
  toSummary,
} from '../data'
import { progressOf } from '../handlers'

import { backdropImage, logoImage, portraitImage, posterImage } from './images'
import { DEMO_MILESTONES } from './milestones'
import { DEMO_MOVIE_LINES } from './movies'

/**
 * Vorführdaten: eine volle App wie nach Monaten im Betrieb, für die Entwicklung mit Mocks und für den
 * Feedback-Modus. Unit- und E2E-Tests laufen weiter mit den wenigen festen Daten aus `data.ts`.
 */

const ANI = 1
const DAY = 86_400_000
const FIRST_MOVIE_ID = 900_001
const LIST_SIZE = 20

/** TMDB-IDs der Genres */
const GENRES: Record<string, number> = {
  Abenteuer: 12,
  Fantasy: 14,
  Animation: 16,
  Drama: 18,
  Horror: 27,
  Action: 28,
  Komödie: 35,
  Geschichte: 36,
  Western: 37,
  Thriller: 53,
  Krimi: 80,
  Dokumentarfilm: 99,
  'Science-Fiction': 878,
  Mystery: 9648,
  Musik: 10402,
  Liebesfilm: 10749,
  Familie: 10751,
  Kriegsfilm: 10752,
}

/** Weitere Personen für Gruppen und die Nutzersuche; `mika.k` steht schon in `data.ts` als Mitglied */
const USERNAMES = [
  'mika.k',
  'lena_schaut',
  'popcorn.paul',
  'yusuf.film',
  'emma.im.kino',
  'jonas_w',
  'sofia.reel',
  'kinokater',
  'theo.technicolor',
  'marie_m',
  'ben.binge',
  'zoe.zelluloid',
]
const FIRST_USER_ID = 20

/** Weitere Streaming-Dienste mit den IDs von TMDB */
const PROVIDERS: [number, string][] = [
  [30, 'WOW'],
  [298, 'RTL+'],
  [304, 'Joyn'],
  [531, 'Paramount Plus'],
  [11, 'MUBI'],
  [219, 'ARD Mediathek'],
  [3, 'Google Play Movies'],
  [10, 'Amazon Video'],
]

type Mark = 'W' | 'L' | 'N' | 'U'

interface DemoMovie {
  mark: Mark
  rating: number | null
  tags: string[]
  movie: MovieDetail
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY)
}

/** Feste ID je Name, damit eine Person in allen Filmen dieselbe ist */
function personId(name: string): number {
  return Array.from(name).reduce((sum, letter) => (sum * 33 + letter.charCodeAt(0)) % 9_999_991, 5)
}

function person(name: string, role: string): Person {
  return { id: personId(name), name, role, profileUrl: portraitImage(name) }
}

const names = (value: string): string[] => value.split(',').filter(Boolean)

function parseMovie(line: string, index: number): DemoMovie {
  const [
    head = '',
    title = '',
    original = '',
    releaseDate = '',
    runtime = '',
    vote = '',
    age = '',
    originalLanguage = 'en',
    genres = '',
    director = '',
    cast = '',
    overview = '',
  ] = line.split('|')
  const [mark = 'L', ...rest] = head.trim().split(' ')
  const rating = mark === 'W' && rest[0] !== '-' ? Number(rest.shift()) : null
  const tags = names(rest.filter((word) => word !== '-').join(' '))
  const genreNames = names(genres)
  const voteAverage = Number(vote)
  return {
    mark: mark as Mark,
    rating,
    tags,
    movie: {
      tmdbId: FIRST_MOVIE_ID + index,
      title,
      originalTitle: original || title,
      year: Number(releaseDate.slice(0, 4)),
      releaseDate,
      runtime: Number(runtime),
      tagline: null,
      overview,
      posterUrl: posterImage(title, genreNames),
      backdropUrl: backdropImage(title),
      voteAverage: voteAverage || null,
      voteCount: voteAverage ? 800 + index * 317 : 0,
      ageRating: age === '-' ? null : age,
      originalLanguage,
      imdbId: null,
      genres: genreNames.map((name) => ({ id: GENRES[name] ?? 0, name })),
      directors: names(director).map((name) => person(name, 'Regie')),
      cast: names(cast).map((name) => person(name, 'Besetzung')),
      // Platzhalter: überall derselbe Trailer wie bei „Interstellar“
      videos: MOCK_MOVIES[0]?.videos ?? [],
      collection: null,
      fetchedAt: new Date().toISOString(),
      stale: false,
    },
  }
}

const STATUS: Partial<Record<Mark, EntryStatus>> = { W: 'WATCHED', L: 'WATCHLIST' }

function entryOf({ mark, rating, tags, movie }: DemoMovie, index: number, days: number): Entry {
  const watched = mark === 'W'
  const at = daysAgo(days)
  return {
    id: 1000 + index,
    tmdbId: movie.tmdbId,
    status: STATUS[mark] ?? 'WATCHLIST',
    rating,
    watchedOn: watched ? toDay(at) : null,
    // Jeder achte Film lief schon öfter, die Lieblingsfilme zweimal
    rewatchCount: watched ? (tags.includes('lieblingsfilm') ? 2 : Number(index % 8 === 3)) : 0,
    tags,
    version: 0,
    createdAt: at.toISOString(),
    updatedAt: at.toISOString(),
    movie: toSummary(movie),
  }
}

/** Filme, die schon in `data.ts` stehen, mit gezeichneten Bildern; Parasite bleibt ohne Poster */
function baseMovies(): DemoMovie[] {
  const marks: [Mark, number | null, string[]][] = [
    ['W', 10, ['imax', 'lieblingsfilm']],
    ['W', 10, ['lieblingsfilm']],
    ['W', 9, ['kino', 'animation']],
    ['L', null, []],
  ]
  return MOCK_MOVIES.slice(0, marks.length).map((movie, index) => {
    if (movie.posterUrl !== null) {
      movie.posterUrl = posterImage(
        movie.title,
        movie.genres.map((genre) => genre.name),
      )
      movie.backdropUrl = backdropImage(movie.title)
    }
    movie.directors = movie.directors.map((entry) => ({
      ...entry,
      id: personId(entry.name),
      profileUrl: portraitImage(entry.name),
    }))
    movie.cast = movie.cast.map((entry) => ({ ...entry, profileUrl: portraitImage(entry.name) }))
    const [mark, rating, tags] = marks[index] ?? ['L', null, []]
    return { mark, rating, tags, movie }
  })
}

/** Macht aus Filmen mit gleichem Titelanfang eine Filmreihe */
function addCollection(id: number, name: string, titleStart: string): void {
  const parts = MOCK_MOVIES.filter((movie) => movie.title.startsWith(titleStart))
  const collection =
    id === MOCK_COLLECTION.id
      ? MOCK_COLLECTION
      : { id, name, overview: null, posterUrl: null, backdropUrl: null, parts: [] }
  collection.posterUrl = parts[0]?.posterUrl ?? null
  collection.backdropUrl = parts[0]?.backdropUrl ?? null
  collection.parts = parts.map(toSummary)
  if (!MOCK_COLLECTIONS.includes(collection)) {
    MOCK_COLLECTIONS.push(collection)
  }
  for (const part of parts) {
    part.collection = { id, name, posterUrl: collection.posterUrl }
  }
}

function addEntries(movies: DemoMovie[]): void {
  const listed = movies.filter((movie) => STATUS[movie.mark])
  let watched = 0
  const entries = listed.map((movie, index) => {
    if (movie.movie.title.startsWith('Der Herr der Ringe')) {
      // Alle drei Teile an einem Tag, dafür gibt es „Marathon“ und „In einem Rutsch“
      return entryOf(movie, index, 12)
    }
    // Gesehene Filme verteilen sich über gut zehn Monate, die übrigen über die letzten Wochen
    return entryOf(movie, index, movie.mark === 'W' ? 2 + watched++ * 8 : 1 + index)
  })
  // Drei Filme, die gerade erst anlaufen oder noch kommen, stehen auch auf der Watchlist
  for (const [offset, movie] of movies
    .filter(({ mark }) => mark === 'N' || mark === 'U')
    .filter((_, index) => index % 13 === 1)
    .entries()) {
    entries.push(entryOf({ ...movie, mark: 'L' }, listed.length + offset, offset + 1))
  }
  db.entries.set(ANI, entries)
}

function addLists(movies: DemoMovie[]): void {
  const ids = (marks: Mark[]) =>
    movies.filter(({ mark }) => marks.includes(mark)).map(({ movie }) => movie.tmdbId)
  const now = ids(['N'])
  const known = ids(['W', 'L'])
  db.movieLists = {
    'now-playing': now.slice(0, LIST_SIZE),
    upcoming: ids(['U']).slice(0, LIST_SIZE),
    // Angesagt ist eine Mischung aus neuen und bekannten Filmen
    trending: now.flatMap((id, index) => [id, known[index * 2] ?? id]).slice(0, LIST_SIZE),
    'top-rated': [...movies]
      .sort((a, b) => (b.movie.voteAverage ?? 0) - (a.movie.voteAverage ?? 0))
      .slice(0, LIST_SIZE)
      .map(({ movie }) => movie.tmdbId),
    popular: [...known.slice(5, 15), ...now.slice(5, 15)],
  }
}

function addAccounts(): void {
  const ani = db.accounts.find((account) => account.user.id === ANI)
  if (ani) {
    ani.user.createdAt = daysAgo(330).toISOString()
    ani.user.streamingServices = [8, 337, 219]
  }
  USERNAMES.forEach((username, index) => {
    db.accounts.push({
      user: {
        id: FIRST_USER_ID + index,
        email: `${username.replace(/[._]/g, '-')}@example.org`,
        username,
        // Andere Personen zeigt die App nur mit Nutzernamen, Stammdaten haben sie keine
        firstName: null,
        lastName: null,
        birthDate: null,
        country: ['DE', 'AT', 'CH'][index % 3] ?? 'DE',
        streamingServices: [],
        createdAt: daysAgo(300 - index * 20).toISOString(),
      },
      password: MOCK_PASSWORD,
    })
  })
}

interface DemoGroup {
  name: string
  inviteCode: string
  scoringMode: ScoringMode
  admin: boolean
  /** Von welcher Person an und wie viele aus `USERNAMES` dabei sind */
  from: number
  count: number
  genres: string[]
  movies: number
}

const GROUPS: DemoGroup[] = [
  {
    name: 'Filmclub Lichtenberg',
    inviteCode: 'K7MX2PQA',
    scoringMode: 'ALL_MOVIES',
    admin: true,
    from: 0,
    count: 5,
    genres: ['Drama', 'Krimi'],
    movies: 12,
  },
  {
    name: 'Horror am Freitag',
    inviteCode: 'BU4HNACH',
    scoringMode: 'GROUP_MOVIES',
    admin: false,
    from: 3,
    count: 4,
    genres: ['Horror'],
    movies: 8,
  },
  {
    name: 'Familienkino',
    inviteCode: 'NEM5DRYX',
    scoringMode: 'ALL_MOVIES',
    admin: true,
    from: 8,
    count: 2,
    genres: ['Familie'],
    movies: 10,
  },
  {
    name: 'WG Sofakino',
    inviteCode: 'S8FAWG42',
    scoringMode: 'GROUP_MOVIES',
    admin: false,
    from: 6,
    count: 3,
    genres: ['Komödie'],
    movies: 6,
  },
  {
    name: 'Sci-Fi-Runde der HTW',
    inviteCode: 'HTW9SCFZ',
    scoringMode: 'ALL_MOVIES',
    admin: false,
    from: 0,
    count: 12,
    genres: ['Science-Fiction'],
    movies: 15,
  },
]

function addGroups(movies: DemoMovie[]): void {
  db.groups = []
  db.groupMovies.clear()
  GROUPS.forEach((demo, index) => {
    const others = USERNAMES.slice(demo.from, demo.from + demo.count).map(
      (username, offset): Member => ({
        userId: FIRST_USER_ID + demo.from + offset,
        username,
        role: !demo.admin && offset === 0 ? 'ADMIN' : 'MEMBER',
        joinedAt: daysAgo(200 - index * 30 - offset * 6).toISOString(),
      }),
    )
    const ani: Member = {
      userId: ANI,
      username: 'ani',
      role: demo.admin ? 'ADMIN' : 'MEMBER',
      joinedAt: daysAgo(demo.admin ? 205 - index * 30 : 150 - index * 25).toISOString(),
    }
    const group: Group = {
      // Die erste Gruppe behält die ID aus `data.ts`, damit Links auf `/groups/3` weiter gehen
      id: 3 + index,
      name: demo.name,
      inviteCode: demo.inviteCode,
      scoringMode: demo.scoringMode,
      myRole: ani.role,
      members: demo.admin ? [ani, ...others] : [...others, ani],
      createdAt: daysAgo(206 - index * 30).toISOString(),
    }
    const shelf = movies
      .filter(({ mark }) => mark !== 'U')
      .filter(({ movie }) => movie.genres.some((genre) => demo.genres.includes(genre.name)))
      .slice(0, demo.movies)
      .map(({ movie }, position): GroupMovie => {
        // Filme fügen nur Admins hinzu
        const admin = demo.admin ? ani : (others[0] ?? ani)
        return {
          tmdbId: movie.tmdbId,
          addedByUserId: admin.userId,
          addedByUsername: admin.username,
          addedAt: daysAgo(3 + position * 7).toISOString(),
          movie: toSummary(movie),
        }
      })
    db.groups.push(group)
    db.groupMovies.set(group.id, shelf)
  })
}

const AVATAR_PARTS: AvatarParts = {
  ...DEFAULT_PARTS,
  BACKGROUND: 'background_graffiti',
  FACE: 'eyes_sparkle',
  MOUTH: 'mouth_smile',
  HAIR_FRONT: 'hair_curls_medium',
  OUTFIT: 'outfit_sweater_light_blue_jeans',
  SHOES: 'shoes_boot_wheat',
  FACE_ACCESSORY: 'glasses_clear_square',
}

const LOOKS: [string, HairColor, AvatarParts][] = [
  [
    'Premierenabend',
    'BLACK',
    { HAIR_FRONT: 'hair_bun', OUTFIT: 'outfit_dress_red', SHOES: 'shoes_loafer_black' },
  ],
  [
    'Sofatag',
    'CHESTNUT',
    {
      HAIR_FRONT: 'hair_messy',
      OUTFIT: 'outfit_sweater_grey_jeans',
      SHOES: 'shoes_fluffy',
    },
  ],
  [
    'Bienenkostüm',
    'BLOND',
    { HAIR_FRONT: 'hair_pigtails', OUTFIT: 'outfit_bee', SHOES: 'shoes_fluffy' },
  ],
  [
    'Oscar-Gala',
    'SILVER',
    {
      HAIR_FRONT: 'hair_pompadour',
      OUTFIT: 'outfit_suit_navy',
      SHOES: 'shoes_loafer_brown',
      FACE_ACCESSORY: 'glasses_round',
    },
  ],
  [
    'Skatepark',
    'TEAL',
    {
      HAIR_FRONT: 'hair_layered',
      OUTFIT: 'outfit_tshirt_black_jeans',
      SHOES: 'shoes_slip_on_checker_pink',
      FACE_ACCESSORY: 'glasses_visor',
    },
  ],
]

/** Ein aktiver Avatar als Profilbild und fünf weitere, die sich nur in Frisur, Kleidung und Zubehör unterscheiden */
function addAvatar(): void {
  const base = {
    skinTone: 'SKIN_3',
    eyeColor: 'DARK_GREEN',
    face: faceOf({ eyeSize: 3, browHeight: 3 }),
    xpAwarded: 0,
  } as const
  const active: Avatar = {
    ...base,
    id: 500,
    active: true,
    parts: AVATAR_PARTS,
    hairColor: 'DARK_BROWN',
    updatedAt: daysAgo(20).toISOString(),
  }
  const others = LOOKS.map(([, hairColor, parts], index): Avatar => ({
    ...base,
    id: 501 + index,
    active: false,
    parts: { ...AVATAR_PARTS, ...parts },
    hairColor,
    updatedAt: daysAgo(5 + index * 14).toISOString(),
  }))
  db.avatars.set(ANI, [active, ...others])
  db.bonusXp.set(ANI, 25)
}

/** Stand der eigenen Regeln (`SPECIAL`), soweit er sich aus den Vorführdaten ergibt */
function specialProgress(): Record<string, number> {
  const entries = db.entries.get(ANI) ?? []
  const watched = entries.filter((entry) => entry.status === 'WATCHED')
  const seen = watched.flatMap(
    (entry) => MOCK_MOVIES.find((movie) => movie.tmdbId === entry.tmdbId) ?? [],
  )
  const count = (matches: (movie: MovieDetail) => boolean) => seen.filter(matches).length
  const genre = (name: string) =>
    count((movie) => movie.genres.some((candidate) => candidate.name === name))
  const decade = (start: number) =>
    count((movie) => movie.year !== null && movie.year >= start && movie.year < start + 10)
  const series = (titleStart: string) => count((movie) => movie.title.startsWith(titleStart))
  const best = (people: (movie: MovieDetail) => Person[]) => {
    const perPerson = new Map<number, number>()
    for (const { id } of seen.flatMap(people)) {
      perPerson.set(id, (perPerson.get(id) ?? 0) + 1)
    }
    return Math.max(0, ...perPerson.values())
  }
  const hours = Math.floor(seen.reduce((sum, movie) => sum + (movie.runtime ?? 0), 0) / 60)
  return {
    WATCHLIST_10: entries.filter((entry) => entry.status === 'WATCHLIST').length,
    HOURS_24: hours,
    HOURS_168: hours,
    WEEKEND_5: 3,
    EVERY_MONTH: new Set(watched.map((entry) => entry.watchedOn?.slice(0, 7))).size,
    LONG_MOVIE: count((movie) => (movie.runtime ?? 0) >= 180),
    BEFORE_1930: count((movie) => (movie.year ?? 2000) < 1930),
    EIGHTIES_20: decade(1980),
    NINETIES_20: decade(1990),
    COMEDY_25: genre('Komödie'),
    ACTION_25: genre('Action'),
    DRAMA_25: genre('Drama'),
    HORROR_25: genre('Horror'),
    SCIFI_25: genre('Science-Fiction'),
    CRIME_25: genre('Krimi'),
    THRILLER_25: genre('Thriller'),
    WESTERN_25: genre('Western'),
    ROMANCE_25: genre('Liebesfilm'),
    ANIMATION_25: genre('Animation'),
    FANTASY_25: genre('Fantasy'),
    DOCUMENTARY_25: genre('Dokumentarfilm'),
    LORD_OF_THE_RINGS: series('Der Herr der Ringe'),
    MIDDLE_EARTH: series('Der Herr der Ringe'),
    BACK_TO_THE_FUTURE: series('Zurück in die Zukunft'),
    GODFATHER: series('Der Pate'),
    SPIDER_MAN: series('Spider-Man'),
    SERIES_IN_ONE_DAY: 3,
    DIRECTOR_10: best((movie) => movie.directors),
    ACTOR_10: best((movie) => movie.cast),
    FOREIGN_LANGUAGE_5: count((movie) => !['de', 'en'].includes(movie.originalLanguage)),
    COUNTRIES_10: 6,
    TEN_POINTS_10: watched.filter((entry) => entry.rating === 10).length,
    GROUP_FOUNDED: 1,
    GROUP_OF_5: 5,
    FIGHT_CLUB: series('Fight Club'),
    TITANIC: series('Titanic'),
  }
}

/** Verleiht alles, was die Daten hergeben, und verteilt die Zeitpunkte über die letzten Monate */
function addBadges(): void {
  db.milestones = DEMO_MILESTONES.map((milestone) => ({ ...milestone }))
  db.special.set(ANI, specialProgress())
  progressOf(ANI)
  const earned = [...(db.badges.get(ANI)?.keys() ?? [])]
  db.badges.set(
    ANI,
    new Map(
      earned.map((key, index) => [
        key,
        daysAgo(4 + ((earned.length - index) * 300) / earned.length).toISOString(),
      ]),
    ),
  )
  db.pins.set(
    ANI,
    ['LORD_OF_THE_RINGS', 'BACK_TO_THE_FUTURE', 'MARATHON'].filter((key) => earned.includes(key)),
  )
  // Auch andere haben schon Abzeichen, damit die Verwaltung zeigt, wie oft jedes erreicht wurde
  USERNAMES.forEach((_, person) => {
    const keys = DEMO_MILESTONES.slice(0, 30).filter((_, index) => index % (person + 2) === 0)
    db.badges.set(
      FIRST_USER_ID + person,
      new Map(keys.map(({ key }) => [key, daysAgo(30 + person).toISOString()])),
    )
  })
}

let loaded = false

/** Füllt die Mocks einmal mit den Vorführdaten */
export function loadDemoData(): void {
  if (loaded) {
    return
  }
  loaded = true
  const movies = [
    ...baseMovies(),
    ...DEMO_MOVIE_LINES.trim()
      .split('\n')
      .map((line, index) => parseMovie(line, index)),
  ]
  MOCK_MOVIES.push(
    ...movies.map(({ movie }) => movie).filter((movie) => !MOCK_MOVIES.includes(movie)),
  )
  addCollection(MOCK_COLLECTION.id, MOCK_COLLECTION.name, 'Der Herr der Ringe')
  addCollection(264, 'Zurück in die Zukunft – Filmreihe', 'Zurück in die Zukunft')
  addCollection(726_871, 'Dune – Filmreihe', 'Dune')
  MOCK_PROVIDERS.push(...PROVIDERS.map(([id, name]) => ({ id, name, logoUrl: null })))
  for (const provider of MOCK_PROVIDERS) {
    provider.logoUrl = logoImage(provider.name)
  }
  addLists(movies)
  addAccounts()
  addEntries(movies)
  addGroups(movies)
  addAvatar()
  addBadges()
}
