import { EYE_SHAPES, MOUTH_SHAPES, NOSE_SHAPES, SHOE_KEYS } from '@/composables/useAvatar'
import type {
  Avatar,
  Collection,
  Cosmetic,
  Entry,
  Group,
  GroupMovie,
  MovieDetail,
  MovieSummary,
  Provider,
  User,
} from '@/api/types'

/** Beispieldaten der Mocks; Bilder kommen wie im Backend vom TMDB-Bildserver */
const IMAGE = 'https://image.tmdb.org/t/p'

function poster(path: string): string {
  return `${IMAGE}/w500${path}`
}

function backdrop(path: string): string {
  return `${IMAGE}/w1280${path}`
}

export const MOCK_PASSWORD = 'geheim-genug-123'

export const MOCK_MOVIES: MovieDetail[] = [
  {
    tmdbId: 157336,
    title: 'Interstellar',
    originalTitle: 'Interstellar',
    year: 2014,
    releaseDate: '2014-11-05',
    runtime: 169,
    tagline:
      'Die Menschheit wurde auf der Erde geboren. Es war nie vorgesehen, dass sie hier stirbt.',
    overview:
      'Eine Gruppe von Forschern bricht durch ein Wurmloch auf, um eine neue Heimat für die Menschheit zu finden.',
    posterUrl: poster('/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg'),
    backdropUrl: backdrop('/xJHokMbljvjADYdit5fK5VQsXEG.jpg'),
    voteAverage: 8.4,
    voteCount: 37000,
    ageRating: '12',
    originalLanguage: 'en',
    imdbId: 'tt0816692',
    genres: [
      { id: 12, name: 'Abenteuer' },
      { id: 18, name: 'Drama' },
      { id: 878, name: 'Science-Fiction' },
    ],
    directors: [{ id: 525, name: 'Christopher Nolan', role: 'Regie', profileUrl: null }],
    cast: [
      { id: 10297, name: 'Matthew McConaughey', role: 'Cooper', profileUrl: null },
      { id: 1813, name: 'Anne Hathaway', role: 'Brand', profileUrl: null },
      { id: 83002, name: 'Jessica Chastain', role: 'Murph', profileUrl: null },
    ],
    videos: [
      {
        key: 'zSWdZVtXT7E',
        name: 'Offizieller Trailer',
        type: 'Trailer',
        language: 'de',
        official: true,
      },
    ],
    collection: null,
    fetchedAt: '2026-12-17T10:00:00Z',
    stale: false,
  },
  {
    tmdbId: 120,
    title: 'Der Herr der Ringe: Die Gefährten',
    originalTitle: 'The Lord of the Rings: The Fellowship of the Ring',
    year: 2001,
    releaseDate: '2001-12-19',
    runtime: 179,
    tagline: 'Die Reise beginnt.',
    overview: 'Der Hobbit Frodo erbt einen Ring, der ihn auf eine Reise durch Mittelerde führt.',
    posterUrl: poster('/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg'),
    backdropUrl: backdrop('/x2RS3uTcsJJ9IfjNPcgDmukoEcQ.jpg'),
    voteAverage: 8.4,
    voteCount: 26000,
    ageRating: '12',
    originalLanguage: 'en',
    imdbId: 'tt0120737',
    genres: [
      { id: 12, name: 'Abenteuer' },
      { id: 14, name: 'Fantasy' },
    ],
    directors: [{ id: 108, name: 'Peter Jackson', role: 'Regie', profileUrl: null }],
    cast: [{ id: 109, name: 'Elijah Wood', role: 'Frodo', profileUrl: null }],
    videos: [],
    collection: { id: 119, name: 'Der Herr der Ringe – Filmreihe', posterUrl: null },
    fetchedAt: '2026-12-17T10:00:00Z',
    stale: false,
  },
  {
    tmdbId: 129,
    title: 'Chihiros Reise ins Zauberland',
    originalTitle: '千と千尋の神隠し',
    year: 2001,
    releaseDate: '2001-07-20',
    runtime: 125,
    tagline: null,
    overview:
      'Die zehnjährige Chihiro gerät in eine Welt voller Geister und muss ihre Eltern retten.',
    posterUrl: poster('/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg'),
    backdropUrl: backdrop('/6oaL4DP75yABrd5EbC4H2zq5ghc.jpg'),
    voteAverage: 8.5,
    voteCount: 17000,
    ageRating: '12',
    originalLanguage: 'ja',
    imdbId: 'tt0245429',
    genres: [
      { id: 16, name: 'Animation' },
      { id: 10751, name: 'Familie' },
      { id: 14, name: 'Fantasy' },
    ],
    directors: [{ id: 608, name: 'Hayao Miyazaki', role: 'Regie', profileUrl: null }],
    cast: [],
    videos: [],
    collection: null,
    fetchedAt: '2026-12-17T10:00:00Z',
    stale: false,
  },
  {
    tmdbId: 496243,
    title: 'Parasite',
    originalTitle: '기생충',
    year: 2019,
    releaseDate: '2019-05-30',
    runtime: 133,
    tagline: null,
    overview: 'Die arme Familie Kim schleicht sich nach und nach bei den reichen Parks ein.',
    posterUrl: null,
    backdropUrl: null,
    voteAverage: 8.5,
    voteCount: 19000,
    ageRating: '16',
    originalLanguage: 'ko',
    imdbId: 'tt6751668',
    genres: [
      { id: 35, name: 'Komödie' },
      { id: 53, name: 'Thriller' },
      { id: 18, name: 'Drama' },
    ],
    directors: [{ id: 21684, name: 'Bong Joon-ho', role: 'Regie', profileUrl: null }],
    cast: [],
    videos: [],
    collection: null,
    fetchedAt: '2026-12-17T10:00:00Z',
    stale: false,
  },
]

export function toSummary(movie: MovieDetail): MovieSummary {
  return {
    tmdbId: movie.tmdbId,
    title: movie.title,
    originalTitle: movie.originalTitle ?? movie.title,
    year: movie.year,
    releaseDate: movie.releaseDate,
    overview: movie.overview,
    posterUrl: movie.posterUrl,
    backdropUrl: movie.backdropUrl,
    voteAverage: movie.voteAverage,
  }
}

export const MOCK_COLLECTION: Collection = {
  id: 119,
  name: 'Der Herr der Ringe – Filmreihe',
  overview: 'Die Verfilmung der Romane von J. R. R. Tolkien.',
  posterUrl: null,
  backdropUrl: null,
  parts: MOCK_MOVIES.filter((movie) => movie.tmdbId === 120).map(toSummary),
}

export const MOCK_PROVIDERS: Provider[] = [
  { id: 8, name: 'Netflix', logoUrl: `${IMAGE}/original/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg` },
  { id: 337, name: 'Disney Plus', logoUrl: `${IMAGE}/original/97yvRBw1GzX7fXprcF80er19ot.jpg` },
  { id: 9, name: 'Amazon Prime Video', logoUrl: null },
  { id: 2, name: 'Apple TV', logoUrl: null },
]

type MockCosmetic = Omit<Cosmetic, 'unlocked'>

const starter = (key: string, category: Cosmetic['category']): MockCosmetic => ({
  key,
  category,
  rarity: 'COMMON',
  unlockType: 'STARTER',
  unlockValue: null,
  unlockBadge: null,
})

const level = (
  key: string,
  category: Cosmetic['category'],
  rarity: Cosmetic['rarity'],
  unlockValue: number,
): MockCosmetic => ({ key, category, rarity, unlockType: 'LEVEL', unlockValue, unlockBadge: null })

/** Alle Cosmetics wie nach den Backend-Migrationen V7, V10 und V11: Starter-Set, Level- und Abzeichen-Belohnungen */
export const MOCK_COSMETICS: MockCosmetic[] = [
  ...['background_cinema', 'background_night_sky'].map((key) => starter(key, 'BACKGROUND')),
  ...['hair_back_long', 'hair_back_ponytail', 'hair_back_bun'].map((key) =>
    starter(key, 'HAIR_BACK'),
  ),
  ...[1, 2, 3, 4, 5].map((tone) => starter(`body_${String(tone)}`, 'BODY')),
  ...EYE_SHAPES.map((shape) => starter(`eyes_${shape}`, 'FACE')),
  ...MOUTH_SHAPES.map((shape) => starter(`mouth_${shape}`, 'MOUTH')),
  ...NOSE_SHAPES.map((shape) => starter(`nose_${shape}`, 'NOSE')),
  ...[
    'outfit_sweater_blue_jeans',
    'outfit_sweater_light_blue_jeans',
    'outfit_sweater_black_jeans',
    'outfit_sweater_grey_jeans',
    'outfit_hoodie',
    'outfit_tshirt',
    'outfit_cardigan',
    'outfit_usher',
  ].map((key) => starter(key, 'OUTFIT')),
  ...SHOE_KEYS.map((key) => starter(key, 'SHOES')),
  ...['hair_short', 'hair_side_swept', 'hair_curly', 'hair_buzz'].map((key) =>
    starter(key, 'HAIR_FRONT'),
  ),
  starter('glasses_round', 'FACE_ACCESSORY'),
  starter('frame_simple', 'FRAME'),
  level('hair_popcorn_bun', 'HAIR_FRONT', 'COMMON', 5),
  level('frame_gold_reel', 'FRAME', 'RARE', 10),
  level('background_drive_in', 'BACKGROUND', 'RARE', 11),
  level('aura_sparkle', 'AURA', 'COMMON', 15),
  level('headwear_beanie', 'HEADWEAR', 'RARE', 20),
  level('pet_cat', 'PET', 'COMMON', 25),
  level('status_popcorn', 'STATUS', 'RARE', 30),
  ...(
    [
      ['hand_ticket_stub', 'HAND_ITEM', 'COMMON', 'FIRST_MOVIE'],
      ['outfit_usher_vest', 'OUTFIT', 'COMMON', 'MOVIES_10'],
      ['frame_film_strip', 'FRAME', 'RARE', 'MOVIES_50'],
      ['glasses_3d', 'FACE_ACCESSORY', 'RARE', 'MOVIES_100'],
      ['frame_golden_star', 'FRAME', 'LEGENDARY', 'MOVIES_500'],
      ['background_retro_cinema', 'BACKGROUND', 'RARE', 'SIX_DECADES'],
      ['outfit_patchwork_jacket', 'OUTFIT', 'RARE', 'TEN_GENRES'],
      ['hand_popcorn_bucket', 'HAND_ITEM', 'COMMON', 'MARATHON'],
      ['hand_clapperboard', 'HAND_ITEM', 'EPIC', 'COLLECTION_COMPLETE'],
      ['background_starry_night', 'BACKGROUND', 'COMMON', 'ONBOARDING_DONE'],
      ['outfit_cozy_hoodie', 'OUTFIT', 'COMMON', 'FIRST_MOVIE_NIGHT'],
      ['frame_quiz_laurel', 'FRAME', 'EPIC', 'FIRST_QUIZ_WIN'],
    ] as const
  ).map(([key, category, rarity, badge]): MockCosmetic => ({
    key,
    category,
    rarity,
    unlockType: 'BADGE',
    unlockValue: null,
    unlockBadge: badge,
  })),
]

interface MockAccount {
  user: User
  password: string
}

/** Veränderbarer Zustand der Mocks, wird in Tests mit resetMockDb() zurückgesetzt */
export interface MockDb {
  accounts: MockAccount[]
  groups: Group[]
  groupMovies: Map<number, GroupMovie[]>
  /** Filmliste je Person (Schlüssel: User-ID) */
  entries: Map<number, Entry[]>
  /** Erfahrungspunkte, die nicht aus der Filmliste kommen (z. B. erster Avatar) */
  bonusXp: Map<number, number>
  /** Gespeicherte Avatare je Person; fehlt einer, antwortet `GET /api/me/avatar` mit `404` */
  avatars: Map<number, Avatar>
  /** Erhaltene Abzeichen je Person mit Zeitpunkt; bleiben wie im Backend, wenn Einträge verschwinden */
  badges: Map<number, Map<string, string>>
  nextId: number
}

/** Weitere Konten, damit die Nutzersuche etwas findet (z. B. „ani“ findet zwei Namen) */
const OTHER_USERNAMES = ['anime.ani', 'nora.films', 'kino_fan.berlin']

function initialDb(): MockDb {
  const ani: User = {
    id: 1,
    email: 'ani@example.org',
    username: 'ani',
    country: 'DE',
    streamingServices: [8],
    createdAt: '2026-10-01T10:00:00Z',
  }
  const group: Group = {
    id: 3,
    name: 'Filmclub Lichtenberg',
    inviteCode: 'K7MX2PQA',
    scoringMode: 'ALL_MOVIES',
    myRole: 'ADMIN',
    members: [
      { userId: 1, username: 'ani', role: 'ADMIN', joinedAt: '2026-10-01T10:00:00Z' },
      { userId: 2, username: 'mika.k', role: 'MEMBER', joinedAt: '2026-10-05T18:00:00Z' },
    ],
    createdAt: '2026-10-01T10:00:00Z',
  }
  const shelf: GroupMovie[] = [
    {
      tmdbId: 129,
      addedByUserId: 1,
      addedByUsername: 'ani',
      addedAt: '2026-11-01T19:00:00Z',
      movie: toSummary(MOCK_MOVIES[2] as MovieDetail),
    },
  ]
  const entries: Entry[] = [
    {
      id: 11,
      tmdbId: 129,
      status: 'WATCHED',
      rating: 4.5,
      watchedOn: '2026-11-21',
      rewatchCount: 0,
      tags: ['kino'],
      version: 0,
      createdAt: '2026-11-21T22:40:00Z',
      updatedAt: '2026-11-21T22:40:00Z',
      movie: toSummary(MOCK_MOVIES[2] as MovieDetail),
    },
    {
      id: 12,
      tmdbId: 496243,
      status: 'WATCHLIST',
      rating: null,
      watchedOn: null,
      rewatchCount: 0,
      tags: [],
      version: 0,
      createdAt: '2026-12-02T18:05:00Z',
      updatedAt: '2026-12-02T18:05:00Z',
      movie: toSummary(MOCK_MOVIES[3] as MovieDetail),
    },
  ]
  return {
    accounts: [
      { user: ani, password: MOCK_PASSWORD },
      ...OTHER_USERNAMES.map((username, index) => ({
        user: {
          id: 4 + index,
          email: `${username.replace(/[._]/g, '-')}@example.org`,
          username,
          country: 'DE',
          streamingServices: [],
          createdAt: '2026-11-01T12:00:00Z',
        },
        password: MOCK_PASSWORD,
      })),
    ],
    groups: [group],
    groupMovies: new Map([[group.id, shelf]]),
    entries: new Map([[ani.id, entries]]),
    bonusXp: new Map(),
    avatars: new Map(),
    badges: new Map(),
    nextId: 100,
  }
}

export const db: MockDb = initialDb()

export function resetMockDb(): void {
  Object.assign(db, initialDb())
}
