import { LAYERS } from '@/composables/useAvatar'
import type {
  AdminBadgeCategory,
  AdminCosmetic,
  AdminMilestone,
  Avatar,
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
  MovieListType,
  MovieSummary,
  MilestoneType,
  Provider,
  Rarity,
  UnlockType,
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
  {
    // Ein alter Film, damit der Filmstreifen der Jahrzehnte am Handy breiter als der Bildschirm wird
    tmdbId: 19,
    title: 'Metropolis',
    originalTitle: 'Metropolis',
    year: 1927,
    releaseDate: '1927-01-10',
    runtime: 153,
    tagline: null,
    overview: 'In einer Stadt der Zukunft arbeiten die Massen unter der Erde für die Reichen.',
    posterUrl: null,
    backdropUrl: null,
    voteAverage: 8.1,
    voteCount: 2700,
    ageRating: '6',
    originalLanguage: 'de',
    imdbId: 'tt0017136',
    genres: [
      { id: 18, name: 'Drama' },
      { id: 878, name: 'Science-Fiction' },
    ],
    directors: [{ id: 68, name: 'Fritz Lang', role: 'Regie', profileUrl: null }],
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

/** Alle bekannten Filmreihen; die Vorführdaten ergänzen weitere */
export const MOCK_COLLECTIONS: Collection[] = [MOCK_COLLECTION]

export const MOCK_PROVIDERS: Provider[] = [
  { id: 8, name: 'Netflix', logoUrl: `${IMAGE}/original/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg` },
  { id: 337, name: 'Disney Plus', logoUrl: `${IMAGE}/original/97yvRBw1GzX7fXprcF80er19ot.jpg` },
  { id: 9, name: 'Amazon Prime Video', logoUrl: null },
  { id: 2, name: 'Apple TV', logoUrl: null },
]

/** Meilenstein wie in der Tabelle `milestones`; mit Gruppe und Namen ist er ein Abzeichen */
export type MockMilestone = Omit<AdminMilestone, 'available' | 'reachedBy' | 'rewards'>
/** Kategorie wie in der Tabelle `badge_categories` */
export type MockCategory = Omit<AdminBadgeCategory, 'milestones'>
/** Cosmetic wie in der Tabelle `cosmetics`, mit Bild aus der Verwaltung */
export type MockCosmetic = AdminCosmetic

/** Startbestand wie in `V31__abzeichen_kategorien.sql` */
function initialCategories(): MockCategory[] {
  return [
    ['PROGRESS', 'Dein Weg', 'Your journey'],
    ['MOVIES', 'Filme sammeln', 'Collecting movies'],
    ['RATINGS', 'Bewertungen', 'Ratings'],
    ['GENRES', 'Genres', 'Genres'],
    ['SERIES', 'Filmreihen', 'Movie series'],
    ['VARIETY', 'Vielfalt', 'Variety'],
    ['MOMENTS', 'Besondere Momente', 'Special moments'],
    ['SOCIAL', 'Gemeinsam', 'Together'],
  ].map(([key = '', nameDe = '', nameEn = ''], index) => ({
    key,
    nameDe,
    nameEn,
    sortOrder: (index + 1) * 10,
  }))
}

/**
 * Meilensteine für Funktionen, die es noch nicht gibt (`available` im Backend): ganze Regeln und
 * einzelne eigene Regeln
 */
const UNAVAILABLE_TYPES: MilestoneType[] = [
  'ONBOARDING_FINISHED',
  'MOVIE_NIGHTS_JOINED',
  'QUIZZES_WON',
]
const UNAVAILABLE_KEYS = ['FIRST_MATCH', 'TASTE_MATCH_90', 'QUIZ_PERFECT']

export function isAvailable(milestone: MockMilestone): boolean {
  return !UNAVAILABLE_TYPES.includes(milestone.type) && !UNAVAILABLE_KEYS.includes(milestone.key)
}

export const badge = (
  key: string,
  type: MilestoneType,
  target: number,
  badgeCategory: string,
  nameDe: string,
  nameEn: string,
  descriptionDe: string,
  descriptionEn: string,
  hidden = false,
): MockMilestone => ({
  key,
  type,
  target,
  badgeCategory,
  nameDe,
  nameEn,
  descriptionDe,
  descriptionEn,
  hidden,
  enabled: true,
  sortOrder: 0,
  imageUrl: null,
  fromSheet: true,
})

const levelBadge = (level: number, nameDe: string, nameEn: string, hidden = false): MockMilestone =>
  badge(
    `LEVEL_${String(level)}`,
    'LEVEL_REACHED',
    level,
    'PROGRESS',
    nameDe,
    nameEn,
    `Level ${String(level)} erreicht`,
    `Level ${String(level)} reached`,
    hidden,
  )

/**
 * Auszug aus dem Google Sheet der Meilensteine in seiner Reihenfolge (im Backend
 * `gamification/meilensteine.csv`), dann die Level ohne Abzeichen
 */
function initialMilestones(): MockMilestone[] {
  const badges = [
    badge(
      'FIRST_MOVIE',
      'MOVIES_WATCHED',
      1,
      'MOVIES',
      'Klappe, die Erste!',
      'Action!',
      'Den ersten Film als gesehen eintragen',
      'Log your first movie as watched',
    ),
    badge(
      'ONBOARDING_DONE',
      'ONBOARDING_FINISHED',
      1,
      'PROGRESS',
      'Vorspann vorbei',
      'End of the trailers',
      'Das Onboarding abschließen',
      'Finish the onboarding',
    ),
    badge(
      'FIRST_REWATCH',
      'SPECIAL',
      1,
      'MOVIES',
      'Zurückspulen',
      'Rewind',
      'Einen Film zum zweiten Mal sehen',
      'Watch a movie for the second time',
    ),
    badge(
      'MOVIES_10',
      'MOVIES_WATCHED',
      10,
      'MOVIES',
      'Kleine Tüte Popcorn',
      'Small popcorn',
      '10 Filme gesehen',
      '10 movies watched',
    ),
    badge(
      'MOVIES_50',
      'MOVIES_WATCHED',
      50,
      'MOVIES',
      'Mittlere Tüte Popcorn',
      'Medium popcorn',
      '50 Filme gesehen',
      '50 movies watched',
    ),
    badge(
      'MOVIES_100',
      'MOVIES_WATCHED',
      100,
      'MOVIES',
      'Großer Eimer Popcorn',
      'Large bucket of popcorn',
      '100 Filme gesehen',
      '100 movies watched',
    ),
    badge(
      'MOVIES_500',
      'MOVIES_WATCHED',
      500,
      'MOVIES',
      'Kinobesitzer',
      'Cinema owner',
      '500 Filme gesehen',
      '500 movies watched',
    ),
    levelBadge(5, 'Stammplatz', 'Regular seat'),
    levelBadge(10, 'Erste Reihe', 'Front row'),
    levelBadge(25, 'Scheinwerfer aus', 'Spotlights off'),
    levelBadge(50, 'Stern auf dem Gehweg', 'Star on the pavement'),
    levelBadge(100, 'Und der Oscar geht an …', 'And the Oscar goes to …', true),
    badge(
      'MARATHON',
      'MOVIES_ON_ONE_DAY',
      3,
      'MOMENTS',
      'Marathon',
      'Marathon',
      '3 Filme an einem Tag gesehen',
      '3 movies watched on one day',
    ),
    badge(
      'SIX_DECADES',
      'DECADES_WATCHED',
      6,
      'VARIETY',
      'Zeitreise',
      'Time traveller',
      'Filme aus 6 verschiedenen Jahrzehnten gesehen',
      'Movies from 6 different decades watched',
    ),
    badge(
      'TEN_GENRES',
      'GENRES_WATCHED',
      10,
      'GENRES',
      'Bunte Mischung',
      'Pick and mix',
      'Filme aus 10 verschiedenen Genres gesehen',
      'Movies from 10 different genres watched',
    ),
    badge(
      'COLLECTION_COMPLETE',
      'COLLECTIONS_COMPLETED',
      1,
      'SERIES',
      'Reihe komplett',
      'Series complete',
      'Alle erschienenen Teile einer Filmreihe gesehen',
      'All released parts of a movie series watched',
    ),
    badge(
      'ZERO_POINTS',
      'SPECIAL',
      1,
      'RATINGS',
      'Reine Zeitverschwendung',
      'Pure waste of time',
      'Einen Film mit 0 Punkten bewertet',
      'A movie rated with 0 points',
      true,
    ),
    badge(
      'FIRST_MOVIE_NIGHT',
      'MOVIE_NIGHTS_JOINED',
      1,
      'SOCIAL',
      'Licht aus, Film ab',
      'Lights out, film on',
      'Am ersten Filmabend teilnehmen',
      'Join your first movie night',
    ),
    badge(
      'FIRST_QUIZ_WIN',
      'QUIZZES_WON',
      1,
      'SOCIAL',
      'Pixel-Orakel',
      'Pixel oracle',
      'Das erste Poster-Quiz gewinnen',
      'Win your first poster quiz',
    ),
  ].map((milestone, index) => ({ ...milestone, sortOrder: (index + 1) * 10 }))
  const levels = [11].map((level): MockMilestone => ({
    key: `LEVEL_${String(level)}`,
    type: 'LEVEL_REACHED',
    target: level,
    badgeCategory: null,
    nameDe: null,
    nameEn: null,
    descriptionDe: null,
    descriptionEn: null,
    hidden: false,
    enabled: true,
    sortOrder: 1000 + level,
    imageUrl: null,
    fromSheet: false,
  }))
  return [...badges, ...levels]
}

/** Platzhalter-Haare ohne Bild; V13 und V14 schalten sie aus, wer sie trägt, behält sie */
const DISABLED_HAIR = ['hair_short', 'hair_side_swept', 'hair_curly', 'hair_buzz']
/** Haare hinten gibt es seit V27 nicht mehr */
const DISABLED_HAIR_BACK = ['hair_back_long', 'hair_back_ponytail', 'hair_back_bun']
/** Outfits wie in V25: Jeans in vier Farben, Platzhalter ohne Bild ausgeschaltet */
const JEANS = ['blue', 'light_blue', 'grey', 'black']
const DISABLED_OUTFITS = ['outfit_hoodie', 'outfit_tshirt', 'outfit_cardigan', 'outfit_usher']
/** Schuhe wie in V25 und V28: Platzhalter ohne Bild und die Laufschuhe sind ausgeschaltet */
const DISABLED_SHOES = [
  'shoes_sneaker_black',
  'shoes_sneaker_green',
  'shoes_red_sneaker',
  ...['blue', 'green', 'black'].map((color) => `shoes_runner_${color}`),
]
/** Gegenstände in der Hand sind seit V35 ausgeschaltet, bis die Verwaltung sie wieder einschaltet */
const DISABLED_HAND_ITEMS = ['phone', 'coffee', 'skateboard', 'spray_can'].map(
  (name) => `hand_${name}`,
)
/** Kurze Frisuren, kurze Locken und der Dutt sperren die Haare hinten (V23, V28) */
const SHORT_HAIR =
  /^hair_(crew_cut|curls_tight|swept_up|pompadour|quiff|messy|shaggy|curls_short|bun)$/
/**
 * Zwanzig Frisuren nach Haarlänge, kurze zuerst, mit den Merkmalen zum Filtern wie `sort_order` und
 * `hair_*` in V28: Länge, Struktur (Dreadlocks ohne) und offen oder hochgesteckt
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
const HAIR_TRAITS = new Map<string, HairTraits>([
  ...HAIR_STYLES.map(([style, length, texture, shape]): [string, HairTraits] => [
    `hair_${style}`,
    { length, texture, shape },
  ]),
  // Die gesperrte Belohnung Popcorn-Dutt hat wie in V28 ebenfalls Merkmale
  ['hair_popcorn_bun', { length: 'MEDIUM', texture: 'STRAIGHT', shape: 'UPDO' }],
])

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
/** Zehn Münder in der Reihenfolge des Design-Teams, wie `sort_order` in V22 */
const MOUTH_SHAPES = [
  'smile',
  'wide',
  'smirk',
  'neutral',
  'surprised',
  'wavy',
  'laugh',
  'grimace',
  'sad',
]

/** Zehn Augenbrauen in der Reihenfolge des Design-Teams, wie `sort_order` in V22 */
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

type CosmeticSeed = [
  key: string,
  category: CosmeticCategory,
  rarity?: Rarity,
  unlockType?: UnlockType,
]

/**
 * Cosmetics wie nach den Backend-Migrationen V7 bis V31 und V35: Starter-Set und gesperrte Teile. Figur
 * und Frisuren gibt es nur einmal, Haut und Haare färbt die App.
 */
const COSMETIC_SEEDS: CosmeticSeed[] = [
  ...[
    'grid_studio',
    ...['mint', 'lavender', 'rose', 'peach', 'grey'].map((color) => `grid_studio_${color}`),
    'graffiti',
    'desert_suns',
    'server_room',
    'town_square_storm',
    'jungle_gate',
    'city_rooftop',
    'city_corner',
    'classroom',
    'park',
    'beach',
    'space_station',
    'enchanted_forest',
    'candy_land',
    'neon_alley',
    'underwater',
  ].map((name): CosmeticSeed => [`background_${name}`, 'BACKGROUND']),
  ...DISABLED_HAIR_BACK.map((key): CosmeticSeed => [key, 'HAIR_BACK']),
  ['body_base', 'BODY'],
  ...EYE_SHAPES.map((shape): CosmeticSeed => [`eyes_${shape}`, 'FACE']),
  ...MOUTH_SHAPES.map((shape): CosmeticSeed => [`mouth_${shape}`, 'MOUTH']),
  ...['hook', 'dot', 'arch', 'u', 'curve'].map((shape): CosmeticSeed => [`nose_${shape}`, 'NOSE']),
  ...BROW_SHAPES.map((shape): CosmeticSeed => [`brows_${shape}`, 'EYEBROWS']),
  ...[
    ...JEANS.map((color) => `outfit_tshirt_${color}_jeans`),
    'outfit_tshirt_logo_blue_jeans',
    ...['red', 'black', 'blue', 'pink'].map((color) => `outfit_dress_${color}`),
    ...JEANS.map((color) => `outfit_sweater_${color}_jeans`),
    ...['navy', 'white', 'black'].map((color) => `outfit_suit_${color}`),
    'outfit_bee',
    ...DISABLED_OUTFITS,
  ].map((key): CosmeticSeed => [key, 'OUTFIT']),
  ...[
    'shoes_trainer_white',
    'shoes_trainer_black',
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
  ...['bat_goggles', 'yeti_ball', 'yeti_angel', 'yeti_head', 'yeti_sitting'].map(
    (name): CosmeticSeed => [`pet_${name}`, 'PET'],
  ),
  ...DISABLED_HAND_ITEMS.map((key): CosmeticSeed => [key, 'HAND_ITEM']),
  ['hair_popcorn_bun', 'HAIR_FRONT', 'COMMON', 'MILESTONE'],
  ['headwear_cap', 'HEADWEAR', 'COMMON'],
  ['headwear_cap_red', 'HEADWEAR', 'COMMON'],
  ['headwear_cap_black', 'HEADWEAR', 'COMMON'],
  ['headwear_cap_green', 'HEADWEAR', 'COMMON'],
  ['headwear_cap_pink', 'HEADWEAR', 'COMMON'],
  ['headwear_beanie', 'HEADWEAR', 'RARE'],
  ['headwear_beanie_yellow', 'HEADWEAR', 'RARE'],
  ['headwear_beanie_burgundy', 'HEADWEAR', 'RARE'],
  ['headwear_beanie_teal', 'HEADWEAR', 'RARE'],
  ['headwear_beanie_grey', 'HEADWEAR', 'RARE'],
  ['headwear_bucket_hat', 'HEADWEAR', 'COMMON'],
  ['headwear_bucket_hat_beige', 'HEADWEAR', 'COMMON'],
  ['headwear_bucket_hat_black', 'HEADWEAR', 'COMMON'],
  ['headwear_bucket_hat_lavender', 'HEADWEAR', 'COMMON'],
  ['headwear_bucket_hat_denim', 'HEADWEAR', 'COMMON'],
  ['headwear_headphones', 'HEADWEAR', 'RARE'],
  ['headwear_headphones_white', 'HEADWEAR', 'RARE'],
  ['headwear_headphones_red', 'HEADWEAR', 'RARE'],
  ['headwear_headphones_pink', 'HEADWEAR', 'RARE'],
  ['headwear_headphones_blue', 'HEADWEAR', 'RARE'],
  ['headwear_crown', 'HEADWEAR', 'LEGENDARY'],
  ['headwear_crown_sapphire', 'HEADWEAR', 'LEGENDARY'],
  ['headwear_crown_emerald', 'HEADWEAR', 'LEGENDARY'],
  ['headwear_crown_amethyst', 'HEADWEAR', 'LEGENDARY'],
  ['headwear_crown_diamond', 'HEADWEAR', 'LEGENDARY'],
  ['pet_cat', 'PET', 'COMMON', 'MILESTONE'],
  ['hand_ticket_stub', 'HAND_ITEM', 'COMMON', 'MILESTONE'],
  ['outfit_usher_vest', 'OUTFIT', 'COMMON', 'MILESTONE'],
  ['glasses_3d', 'FACE_ACCESSORY', 'RARE'],
  ['outfit_patchwork_jacket', 'OUTFIT', 'RARE', 'MILESTONE'],
  ['hand_popcorn_bucket', 'HAND_ITEM', 'COMMON', 'MILESTONE'],
  ['hand_clapperboard', 'HAND_ITEM', 'EPIC', 'MILESTONE'],
  ['outfit_cozy_hoodie', 'OUTFIT', 'COMMON', 'MILESTONE'],
]

/** Feinjustierung wie in V22, V24, V27 und V35: fröhliche Augen höher, Nasen auf 65 %, Basecap höher */
function initialPlacement(key: string, category: CosmeticCategory): CosmeticPlacement {
  if (key === 'eyes_happy') {
    return { height: 8, size: 100, spacing: 0 }
  }
  // Haken eine Stufe größer (65 % × 1,25), U-Form eine Stufe tiefer als gezeichnet
  if (key === 'nose_hook') {
    return { height: 0, size: 81, spacing: 0 }
  }
  if (key === 'nose_u') {
    return { height: -4, size: 65, spacing: 0 }
  }
  if (key.startsWith('headwear_cap')) {
    return { height: 25, size: 100, spacing: 0 }
  }
  // Die neue Krone sitzt etwas tiefer auf dem Kopf, der neue Fischerhut bleibt wie gezeichnet
  if (key.startsWith('headwear_crown')) {
    return { height: -15, size: 100, spacing: 0 }
  }
  return category === 'NOSE'
    ? { height: 0, size: 65, spacing: 0 }
    : { height: 0, size: 100, spacing: 0 }
}

/** Alle Cosmetics mit Namen aus den Texten der App und der Reihenfolge je Ebene in Zehnerschritten */
function initialCosmetics(): MockCosmetic[] {
  const perCategory = new Map<CosmeticCategory, number>()
  return COSMETIC_SEEDS.map(([key, category, rarity = 'COMMON', unlockType = 'STARTER']) => {
    const position = (perCategory.get(category) ?? 0) + 1
    perCategory.set(category, position)
    return {
      key,
      category,
      rarity,
      unlockType,
      // Wie nach V18 noch mit keinem Meilenstein verbunden
      milestoneKey: null,
      nameDe: de.avatar.parts[key] ?? key,
      nameEn: en.avatar.parts[key] ?? key,
      enabled: ![
        ...DISABLED_HAIR,
        ...DISABLED_HAIR_BACK,
        ...DISABLED_OUTFITS,
        ...DISABLED_SHOES,
        ...DISABLED_HAND_ITEMS,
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
  /**
   * Gespeicherte Avatare je Person, ältester zuerst; genau einer ist aktiv (das Profilbild).
   * Ohne Avatar antwortet `GET /api/me/avatar` mit `404`
   */
  avatars: Map<number, Avatar[]>
  /** Erreichte Meilensteine je Person mit Zeitpunkt; bleiben wie im Backend, wenn Einträge verschwinden */
  badges: Map<number, Map<string, string>>
  /** Stand eigener Regeln (`SPECIAL`) je Person, soweit ihn nicht die Filmliste ergibt */
  special: Map<number, Record<string, number>>
  /** Filme je Liste der Startseite; ohne Eintrag zeigt jede Liste alle Beispielfilme */
  movieLists: Partial<Record<MovieListType, number[]>>
  /** Im Profil angepinnte Abzeichen je Person in der Reihenfolge ihrer Plätze */
  pins: Map<number, string[]>
  /** Kategorien der Abzeichen; `sortOrder` bestimmt die Reihenfolge */
  categories: MockCategory[]
  /** Meilensteine und Cosmetics, die die Verwaltung ändert */
  milestones: MockMilestone[]
  /** Cosmetics; hochgeladene Bilder stehen als `data:`-Adresse in `imageUrl` */
  cosmetics: MockCosmetic[]
  nextId: number
}

/** Weitere Konten, damit die Nutzersuche etwas findet (z. B. „ani“ findet zwei Namen) */
const OTHER_USERNAMES = ['anime.ani', 'nora.films', 'kino_fan.berlin']

function initialDb(): MockDb {
  const ani: User = {
    id: 1,
    email: 'ani@example.org',
    username: 'ani',
    firstName: 'Ani',
    lastName: 'Kino',
    birthDate: '2002-05-17',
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
      rating: 9,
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
          // Konten von vor den Stammdaten haben noch keine Namen
          firstName: null,
          lastName: null,
          birthDate: null,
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
    special: new Map(),
    movieLists: {},
    pins: new Map(),
    categories: initialCategories(),
    milestones: initialMilestones(),
    cosmetics: initialCosmetics(),
    nextId: 100,
  }
}

export const db: MockDb = initialDb()

export function resetMockDb(): void {
  Object.assign(db, initialDb())
}

/** Kategorien in der Reihenfolge der Verwaltung */
export function sortedCategories(): MockCategory[] {
  return [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder)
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
