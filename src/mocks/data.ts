import { LAYERS } from '@/composables/useAvatar'
import type {
  AdminCosmetic,
  AdminMilestone,
  Avatar,
  AvatarLook,
  BadgeCategory,
  Collection,
  CosmeticCategory,
  CosmeticPlacement,
  Entry,
  Group,
  GroupMovie,
  HairLength,
  HairShape,
  HairTexture,
  HairTraits,
  MovieDetail,
  MovieSummary,
  MilestoneType,
  Provider,
  Rarity,
  User,
} from '@/api/types'
import { de } from '@/i18n/de'
import { en } from '@/i18n/en'

/** Beispieldaten der Mocks; Bilder kommen wie im Backend vom TMDB-Bildserver */
const IMAGE = 'https://image.tmdb.org/t/p'

function poster(path: string): string {
  return `${IMAGE}/w500${path}`
}

function backdrop(path: string): string {
  return `${IMAGE}/w1280${path}`
}

export const MOCK_PASSWORD = 'geheim-genug-123'

/** Zugang zur Verwaltung in den Mocks, wie im Testprofil des Backends; kein echtes Passwort */
export const MOCK_ADMIN_EMAIL = 'admin@example.org'
export const MOCK_ADMIN_PASSWORD = 'admin-nur-fuer-tests-123'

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

/** Meilenstein wie in der Tabelle `milestones`; mit Gruppe und Namen ist er ein Abzeichen */
export type MockMilestone = Omit<AdminMilestone, 'available' | 'reachedBy' | 'rewards'>
/** Cosmetic wie in der Tabelle `cosmetics`, mit Bild aus der Verwaltung */
export type MockCosmetic = AdminCosmetic

const badge = (
  key: string,
  type: MilestoneType,
  target: number,
  badgeCategory: BadgeCategory,
  nameDe: string,
  nameEn: string,
): MockMilestone => ({
  key,
  type,
  target,
  badgeCategory,
  nameDe,
  nameEn,
  enabled: true,
  sortOrder: 0,
})

/** Meilensteine wie nach `V12__verwaltung.sql`: zwölf Abzeichen, dann die Level der Belohnungen */
function initialMilestones(): MockMilestone[] {
  const badges = [
    badge('FIRST_MOVIE', 'MOVIES_WATCHED', 1, 'MOVIES', 'Erster Film', 'First movie'),
    badge('MOVIES_10', 'MOVIES_WATCHED', 10, 'MOVIES', '10 Filme', '10 movies'),
    badge('MOVIES_50', 'MOVIES_WATCHED', 50, 'MOVIES', '50 Filme', '50 movies'),
    badge('MOVIES_100', 'MOVIES_WATCHED', 100, 'MOVIES', '100 Filme', '100 movies'),
    badge('MOVIES_500', 'MOVIES_WATCHED', 500, 'MOVIES', '500 Filme', '500 movies'),
    badge('SIX_DECADES', 'DECADES_WATCHED', 6, 'VARIETY', 'Zeitreise', 'Time traveller'),
    badge('TEN_GENRES', 'GENRES_WATCHED', 10, 'VARIETY', 'Allesgucker', 'Omnivore'),
    badge('MARATHON', 'MOVIES_ON_ONE_DAY', 3, 'MOMENTS', 'Marathon', 'Marathon'),
    badge(
      'COLLECTION_COMPLETE',
      'COLLECTIONS_COMPLETED',
      1,
      'MOMENTS',
      'Reihe komplett',
      'Series complete',
    ),
    badge(
      'ONBOARDING_DONE',
      'ONBOARDING_FINISHED',
      1,
      'MOMENTS',
      'Gut gestartet',
      'Off to a good start',
    ),
    badge(
      'FIRST_MOVIE_NIGHT',
      'MOVIE_NIGHTS_JOINED',
      1,
      'SOCIAL',
      'Erster Filmabend',
      'First movie night',
    ),
    badge('FIRST_QUIZ_WIN', 'QUIZZES_WON', 1, 'SOCIAL', 'Posterprofi', 'Poster pro'),
  ].map((milestone, index) => ({ ...milestone, sortOrder: (index + 1) * 10 }))
  const levels = [5, 10, 11, 15, 20, 25, 30, 35, 40, 45, 100].map((level): MockMilestone => ({
    key: `LEVEL_${String(level)}`,
    type: 'LEVEL_REACHED',
    target: level,
    badgeCategory: null,
    nameDe: null,
    nameEn: null,
    enabled: true,
    sortOrder: 1000 + level,
  }))
  return [...badges, ...levels]
}

/** Platzhalter-Haare ohne Bild; V13 und V14 schalten sie aus, wer sie trägt, behält sie */
const DISABLED_HAIR = ['hair_short', 'hair_side_swept', 'hair_curly', 'hair_buzz']
/** Haare hinten gibt es seit V17 nicht mehr */
const DISABLED_HAIR_BACK = ['hair_back_long', 'hair_back_ponytail', 'hair_back_bun']
/** Outfits wie in V15: Jeans in vier Farben, Platzhalter ohne Bild ausgeschaltet */
const JEANS = ['blue', 'light_blue', 'grey', 'black']
const DISABLED_OUTFITS = ['outfit_hoodie', 'outfit_tshirt', 'outfit_cardigan', 'outfit_usher']
/** Schuhe wie in V15 und V20: Platzhalter ohne Bild und die Laufschuhe sind ausgeschaltet */
const DISABLED_SHOES = [
  'shoes_sneaker_black',
  'shoes_sneaker_green',
  'shoes_red_sneaker',
  ...['blue', 'green', 'black'].map((color) => `shoes_runner_${color}`),
]
/** Kurze Frisuren, kurze Locken und der Dutt sperren die Haare hinten (V15, V20) */
const SHORT_HAIR =
  /^hair_(crew_cut|curls_tight|swept_up|pompadour|quiff|messy|shaggy|curls_short|bun)$/
/**
 * Zwanzig Frisuren nach Haarlänge, kurze zuerst, mit den Merkmalen zum Filtern wie `sort_order` und
 * `hair_*` in V20: Länge, Struktur (Dreadlocks ohne) und offen oder hochgesteckt
 */
const HAIR_STYLES: [string, HairLength, HairTexture | null, HairShape][] = [
  ['crew_cut', 'SHORT', 'STRAIGHT', 'OPEN'],
  ['curls_tight', 'SHORT', 'CURLY', 'OPEN'],
  ['swept_up', 'SHORT', 'STRAIGHT', 'OPEN'],
  ['pompadour', 'SHORT', 'STRAIGHT', 'OPEN'],
  ['quiff', 'SHORT', 'STRAIGHT', 'OPEN'],
  ['messy', 'SHORT', 'STRAIGHT', 'OPEN'],
  ['shaggy', 'SHORT', 'STRAIGHT', 'OPEN'],
  ['curls_short', 'MEDIUM', 'CURLY', 'OPEN'],
  ['bun', 'MEDIUM', 'STRAIGHT', 'UPDO'],
  ['afro', 'MEDIUM', 'CURLY', 'OPEN'],
  ['bob', 'MEDIUM', 'STRAIGHT', 'OPEN'],
  ['shoulder', 'MEDIUM', 'STRAIGHT', 'OPEN'],
  ['curls_medium', 'MEDIUM', 'CURLY', 'OPEN'],
  ['medium', 'MEDIUM', 'STRAIGHT', 'OPEN'],
  ['layered', 'MEDIUM', 'STRAIGHT', 'OPEN'],
  ['locs', 'MEDIUM', null, 'OPEN'],
  ['curls_long', 'LONG', 'CURLY', 'OPEN'],
  ['pigtails', 'LONG', 'STRAIGHT', 'UPDO'],
  ['straight', 'LONG', 'STRAIGHT', 'OPEN'],
  ['wavy', 'LONG', 'WAVY', 'OPEN'],
]
const HAIR_TRAITS = new Map<string, HairTraits>(
  HAIR_STYLES.map(([style, length, texture, shape]) => [
    `hair_${style}`,
    { length, texture, shape },
  ]),
)

/** Zehn Augenpaare in der Reihenfolge des Design-Bogens */
const EYE_SHAPES = [
  'annoyed',
  'lashes',
  'happy',
  'wink',
  'sparkle',
  'sleepy',
  'bored',
  'wide',
  'skeptical',
  'fierce',
]
/** Zehn Münder in der Reihenfolge des Design-Teams, wie `sort_order` in V15 */
const MOUTH_SHAPES = [
  'smile',
  'wide',
  'smirk',
  'neutral',
  'surprised',
  'wavy',
  'dimple',
  'laugh',
  'grimace',
  'sad',
]

/** Zehn Augenbrauen in der Reihenfolge des Design-Teams, wie `sort_order` in V15 */
const BROW_SHAPES = [
  'block',
  'soft',
  'thin',
  'angry',
  'raised',
  'worried',
  'stern',
  'flat',
  'skeptical',
  'bushy',
]

type CosmeticSeed = [key: string, category: CosmeticCategory, rarity?: Rarity, milestone?: string]

/**
 * Cosmetics wie nach den Backend-Migrationen V7 bis V15: Starter-Set, Level- und Abzeichen-Teile. Figur
 * und Frisuren gibt es nur einmal, Haut und Haare färbt die App.
 */
const COSMETIC_SEEDS: CosmeticSeed[] = [
  ['background_cinema', 'BACKGROUND'],
  ['background_night_sky', 'BACKGROUND'],
  ...[
    'grid_studio',
    'pastel_stage',
    'graffiti',
    'desert_suns',
    'server_room',
    'town_square_storm',
  ].map((name): CosmeticSeed => [`background_${name}`, 'BACKGROUND']),
  ['hair_back_long', 'HAIR_BACK'],
  ...DISABLED_HAIR_BACK.map((key): CosmeticSeed => [key, 'HAIR_BACK']),
  ['body_base', 'BODY'],
  ...EYE_SHAPES.map((shape): CosmeticSeed => [`eyes_${shape}`, 'FACE']),
  ...MOUTH_SHAPES.map((shape): CosmeticSeed => [`mouth_${shape}`, 'MOUTH']),
  ...['hook', 'dot', 'arch', 'u', 'curve'].map((shape): CosmeticSeed => [`nose_${shape}`, 'NOSE']),
  ...BROW_SHAPES.map((shape): CosmeticSeed => [`brows_${shape}`, 'EYEBROWS']),
  ...[
    ...JEANS.map((color) => `outfit_tshirt_${color}_jeans`),
    ...['red', 'black', 'blue', 'pink'].map((color) => `outfit_dress_${color}`),
    ...JEANS.map((color) => `outfit_sweater_${color}_jeans`),
    ...['navy', 'white', 'black'].map((color) => `outfit_suit_${color}`),
    'outfit_bee',
    ...DISABLED_OUTFITS,
  ].map((key): CosmeticSeed => [key, 'OUTFIT']),
  ...[
    'shoes_trainer_white',
    ...['red', 'navy', 'green'].map((color) => `shoes_high_top_${color}`),
    'shoes_canvas_black',
    ...['wheat', 'black'].map((color) => `shoes_boot_${color}`),
    ...['brown', 'black'].map((color) => `shoes_loafer_${color}`),
    ...['checker_black', 'checker_pink', 'black', 'white'].map((color) => `shoes_slip_on_${color}`),
    'shoes_fluffy',
    ...DISABLED_SHOES,
  ].map((key): CosmeticSeed => [key, 'SHOES']),
  ...HAIR_STYLES.map(([style]): CosmeticSeed => [`hair_${style}`, 'HAIR_FRONT']),
  ...DISABLED_HAIR.map((key): CosmeticSeed => [key, 'HAIR_FRONT']),
  ['glasses_round', 'FACE_ACCESSORY'],
  ...[
    'wayfarer',
    'clear_square',
    'octagon',
    'half_rim',
    'round_shades',
    'aviator',
    'cat_eye',
    'visor',
  ].map((name): CosmeticSeed => [`glasses_${name}`, 'FACE_ACCESSORY']),
  ...['phone', 'boombox', 'bubble_tea', 'skateboard', 'spray_can'].map((name): CosmeticSeed => [
    `hand_${name}`,
    'HAND_ITEM',
  ]),
  ['frame_simple', 'FRAME'],
  ['hair_popcorn_bun', 'HAIR_FRONT', 'COMMON', 'LEVEL_5'],
  ['frame_gold_reel', 'FRAME', 'RARE', 'LEVEL_10'],
  ['background_drive_in', 'BACKGROUND', 'RARE', 'LEVEL_11'],
  ['aura_sparkle', 'AURA', 'COMMON', 'LEVEL_15'],
  ['headwear_cap', 'HEADWEAR', 'COMMON', 'LEVEL_35'],
  ['headwear_beanie', 'HEADWEAR', 'RARE', 'LEVEL_20'],
  ['headwear_bucket_hat', 'HEADWEAR', 'COMMON', 'LEVEL_45'],
  ['headwear_headphones', 'HEADWEAR', 'RARE', 'LEVEL_40'],
  ['headwear_crown', 'HEADWEAR', 'LEGENDARY', 'LEVEL_100'],
  ['pet_cat', 'PET', 'COMMON', 'LEVEL_25'],
  ['status_popcorn', 'STATUS', 'RARE', 'LEVEL_30'],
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
]

/** Feinjustierung wie in V15 und V17: fröhliche Augen eine Stufe höher, Nasen auf 65 %, Basecap höher */
function initialPlacement(key: string, category: CosmeticCategory): CosmeticPlacement {
  if (key === 'eyes_happy') {
    return { height: 8, size: 100, spacing: 0 }
  }
  if (key === 'headwear_cap') {
    return { height: 25, size: 100, spacing: 0 }
  }
  return category === 'NOSE'
    ? { height: 0, size: 65, spacing: 0 }
    : { height: 0, size: 100, spacing: 0 }
}

/** Alle Cosmetics mit Namen aus den Texten der App und der Reihenfolge je Ebene in Zehnerschritten */
function initialCosmetics(): MockCosmetic[] {
  const perCategory = new Map<CosmeticCategory, number>()
  return COSMETIC_SEEDS.map(([key, category, rarity = 'COMMON', milestone]) => {
    const position = (perCategory.get(category) ?? 0) + 1
    perCategory.set(category, position)
    return {
      key,
      category,
      rarity,
      unlockType: milestone ? 'MILESTONE' : 'STARTER',
      milestoneKey: milestone ?? null,
      nameDe: de.avatar.parts[key] ?? key,
      nameEn: en.avatar.parts[key] ?? key,
      enabled: ![
        ...DISABLED_HAIR,
        ...DISABLED_HAIR_BACK,
        ...DISABLED_OUTFITS,
        ...DISABLED_SHOES,
      ].includes(key),
      sortOrder: position * 10,
      imageUrl: null,
      blocksHairBack: SHORT_HAIR.test(key),
      hair: HAIR_TRAITS.get(key) ?? null,
      placement: initialPlacement(key, category),
    }
  })
}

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
  /** Gespeicherte Outfits je Person, neueste zuerst */
  looks: Map<number, AvatarLook[]>
  /** Erreichte Meilensteine je Person mit Zeitpunkt; bleiben wie im Backend, wenn Einträge verschwinden */
  badges: Map<number, Map<string, string>>
  /** Meilensteine und Cosmetics, die die Verwaltung ändert */
  milestones: MockMilestone[]
  /** Cosmetics; hochgeladene Bilder stehen als `data:`-Adresse in `imageUrl` */
  cosmetics: MockCosmetic[]
  /** Freundschaften wie im Backend: eine Zeile je Paar, erst Anfrage, dann für beide */
  friendships: MockFriendship[]
  /** Kommentare auf Profilen */
  comments: MockComment[]
  nextId: number
}

export interface MockFriendship {
  requesterId: number
  addresseeId: number
  state: 'PENDING' | 'ACCEPTED'
  acceptedAt: string | null
  createdAt: string
}

export interface MockComment {
  id: number
  profileUserId: number
  authorId: number
  body: string
  createdAt: string
}

/** Weitere Konten, damit die Nutzersuche etwas findet (z. B. „ani“ findet zwei Namen) */
const OTHER_USERNAMES = ['anime.ani', 'nora.films', 'kino_fan.berlin']
/** ID von @nora.films (Konten der Liste oben beginnen bei 4) */
const NORA_ID = 5

function initialDb(): MockDb {
  const ani: User = {
    id: 1,
    email: 'ani@example.org',
    username: 'ani',
    country: 'DE',
    streamingServices: [8],
    bio: 'Studio Ghibli, Popcorn und Sonntagskino.',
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
  const noraEntries: Entry[] = [
    {
      id: 21,
      tmdbId: 157336,
      status: 'WATCHED',
      rating: 5,
      watchedOn: '2026-12-20',
      rewatchCount: 1,
      tags: [],
      version: 0,
      createdAt: '2026-12-20T23:10:00Z',
      updatedAt: '2026-12-20T23:10:00Z',
      movie: toSummary(MOCK_MOVIES[0] as MovieDetail),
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
          bio: '',
          createdAt: '2026-11-01T12:00:00Z',
        },
        password: MOCK_PASSWORD,
      })),
    ],
    groups: [group],
    groupMovies: new Map([[group.id, shelf]]),
    entries: new Map([
      [ani.id, entries],
      [NORA_ID, noraEntries],
    ]),
    bonusXp: new Map(),
    avatars: new Map(),
    looks: new Map(),
    badges: new Map(),
    milestones: initialMilestones(),
    cosmetics: initialCosmetics(),
    // @nora.films ist mit ani befreundet, @kino_fan.berlin hat ani eine Anfrage geschickt
    friendships: [
      {
        requesterId: NORA_ID,
        addresseeId: ani.id,
        state: 'ACCEPTED',
        acceptedAt: '2026-12-20T18:00:00Z',
        createdAt: '2026-12-19T18:00:00Z',
      },
      {
        requesterId: NORA_ID + 1,
        addresseeId: ani.id,
        state: 'PENDING',
        acceptedAt: null,
        createdAt: '2026-12-22T09:30:00Z',
      },
    ],
    comments: [
      {
        id: 1,
        profileUserId: ani.id,
        authorId: NORA_ID,
        body: 'Wir müssen unbedingt zusammen Dune schauen!',
        createdAt: '2026-12-24T20:15:00Z',
      },
    ],
    nextId: 100,
  }
}

export const db: MockDb = initialDb()

export function resetMockDb(): void {
  Object.assign(db, initialDb())
}

/** Meilensteine in der Reihenfolge der Verwaltung */
export function sortedMilestones(): MockMilestone[] {
  return [...db.milestones].sort((a, b) => a.sortOrder - b.sortOrder)
}

/** Cosmetics nach Ebene (Zeichenreihenfolge), dann nach Reihenfolge der Verwaltung */
export function sortedCosmetics(): MockCosmetic[] {
  return [...db.cosmetics].sort(
    (a, b) => LAYERS.indexOf(a.category) - LAYERS.indexOf(b.category) || a.sortOrder - b.sortOrder,
  )
}

/** Eingeschaltete Teile je Meilenstein, in der Reihenfolge der Verwaltung */
export function rewardsOf(milestoneKey: string, onlyEnabled = true): string[] {
  return sortedCosmetics()
    .filter((cosmetic) => cosmetic.milestoneKey === milestoneKey)
    .filter((cosmetic) => !onlyEnabled || cosmetic.enabled)
    .map((cosmetic) => cosmetic.key)
}
