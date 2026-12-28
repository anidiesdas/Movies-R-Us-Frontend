import type { components } from './schema'

/**
 * Typen der REST-API, abgeleitet aus der OpenAPI-Spezifikation (`npm run api:types`).
 *
 * SmallRye OpenAPI markiert die Felder der Antworten als optional, obwohl das Backend sie immer
 * sendet. `Strict` macht sie Pflicht; `Nullable` kennzeichnet die Felder, die `null` sein dürfen
 * (z. B. ein Film ohne Poster). So bleibt die Spezifikation die Quelle und die Typen stimmen
 * trotzdem mit dem Verhalten des Backends überein.
 */
type Schemas = components['schemas']

type Strict<T> = T extends (infer U)[]
  ? Strict<U>[]
  : T extends object
    ? { [K in keyof T]-?: Strict<Exclude<T[K], undefined>> }
    : T

type Nullable<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] | null }

export type GroupRole = Schemas['GroupRole']
export type ScoringMode = Schemas['ScoringMode']

export type User = Strict<Schemas['UserResponse']>
export type AuthTokens = Omit<Strict<Schemas['AuthTokenResponse']>, 'user'> & { user: User }
export type RegisterRequest = Schemas['AuthRegisterRequest']
export type LoginRequest = Schemas['AuthLoginRequest']
export type ProfileUpdateRequest = Schemas['UserUpdateRequest']
export type PasswordChangeRequest = Schemas['UserPasswordRequest']

export type MovieSummary = Nullable<
  Strict<Schemas['MovieSummaryResponse']>,
  'year' | 'releaseDate' | 'overview' | 'posterUrl' | 'backdropUrl' | 'voteAverage'
>
export type Page<T> = Omit<Strict<Schemas['PageResponseMovieSummaryResponse']>, 'items'> & {
  items: T[]
}
export type Person = Nullable<Strict<Schemas['Person']>, 'role' | 'profileUrl'>
export type KnownFor = Strict<Schemas['KnownFor']>
/** Treffer der Personensuche: Schauspiel, Regie usw. mit bis zu drei bekannten Filmen */
export type PersonSummary = Nullable<
  Omit<Strict<Schemas['PersonSummaryResponse']>, 'knownFor'>,
  'department' | 'profileUrl'
> & { knownFor: KnownFor[] }
/** Treffer der Nutzersuche: nur ID und Nutzername, nie die E-Mail */
export type UserSummary = Strict<Schemas['UserSummaryResponse']>
export type Video = Nullable<Strict<Schemas['Video']>, 'language'>
export type Genre = Strict<Schemas['GenreRef']>
export type CollectionRef = Nullable<Strict<Schemas['CollectionRef']>, 'posterUrl'>
export type MovieDetail = Nullable<
  Omit<Strict<Schemas['MovieDetailResponse']>, 'cast' | 'directors' | 'videos' | 'collection'>,
  | 'originalTitle'
  | 'year'
  | 'releaseDate'
  | 'runtime'
  | 'tagline'
  | 'overview'
  | 'posterUrl'
  | 'backdropUrl'
  | 'voteAverage'
  | 'ageRating'
  | 'imdbId'
> & {
  cast: Person[]
  directors: Person[]
  videos: Video[]
  collection: CollectionRef | null
}
export type Collection = Nullable<
  Omit<Strict<Schemas['CollectionResponse']>, 'parts'>,
  'overview' | 'posterUrl' | 'backdropUrl'
> & { parts: MovieSummary[] }
export type Provider = Nullable<Strict<Schemas['Provider']>, 'logoUrl'>
export type Providers = Nullable<
  Omit<Strict<Schemas['ProvidersResponse']>, 'flatrate' | 'rent' | 'buy'>,
  'link'
> & { flatrate: Provider[]; rent: Provider[]; buy: Provider[] }

export type Member = Strict<Schemas['MemberResponse']>
export type Group = Omit<Strict<Schemas['GroupResponse']>, 'members'> & { members: Member[] }
export type GroupMovie = Nullable<
  Omit<Strict<Schemas['GroupMovieResponse']>, 'movie'>,
  'addedByUserId' | 'addedByUsername'
> & { movie: MovieSummary | null }

export type EntryStatus = Schemas['EntryStatus']
export type Entry = Nullable<
  Omit<Strict<Schemas['EntryResponse']>, 'movie'>,
  'rating' | 'watchedOn'
> & { movie: MovieSummary | null }
export type EntryCreateRequest = Schemas['EntryCreateRequest']
export type EntryUpdateRequest = Schemas['EntryUpdateRequest']
export type EntryRewatchRequest = Schemas['EntryRewatchRequest']

export type World = Schemas['World']
/** Erfahrungspunkte, Level und Spielfeld; beim höchsten Level gibt es kein nächstes */
export type Progress = Nullable<Strict<Schemas['ProgressResponse']>, 'nextLevelXp'>
/** Kategorie der Abzeichen; die Verwaltung und das Google Sheet benennen sie */
export type BadgeCategory = Strict<Schemas['BadgeCategoryResponse']>
/** Kategorien in der Reihenfolge der Anzeige und Anzahl der versteckten Abzeichen */
export interface BadgeCategories {
  categories: BadgeCategory[]
  hiddenTotal: number
}
/** Regel eines Meilensteins; mit dem Zielwert ergibt sie z. B. „100 Filme gesehen“ */
export type MilestoneType = Schemas['MilestoneType']
/** Abzeichen mit Fortschritt; Namen und hochgeladenes Icon (`imageUrl`) kommen aus der Verwaltung, `pinPosition` ist der Platz im Profil */
export type Badge = Nullable<
  Strict<Schemas['BadgeResponse']>,
  'earnedAt' | 'detail' | 'descriptionDe' | 'descriptionEn' | 'imageUrl' | 'pinPosition'
>
/** Meilenstein in Kurzform; Namen haben nur Abzeichen */
export type MilestoneSummary = Nullable<
  Strict<Schemas['MilestoneSummaryResponse']>,
  'nameDe' | 'nameEn' | 'descriptionDe' | 'descriptionEn'
>

export type CosmeticCategory = Schemas['CosmeticCategory']
export type Rarity = Schemas['Rarity']
export type UnlockType = Schemas['UnlockType']
/**
 * Teil für den Avatar; `milestone` schaltet es frei (`null` bei Starter-Teilen und solange er versteckt ist), `imageUrl` ist ein
 * in der Verwaltung hochgeladenes Bild (sonst zeichnet die App ihr eigenes)
 */
export type Cosmetic = Omit<
  Nullable<Strict<Schemas['CosmeticResponse']>, 'imageUrl'>,
  'milestone' | 'hair'
> & {
  milestone: MilestoneSummary | null
  hair: HairTraits | null
}
export type HairLength = Schemas['HairLength']
export type HairTexture = Schemas['HairTexture']
export type HairShape = Schemas['HairShape']
/** Merkmale einer Frisur zum Filtern; `texture` ist `null`, wenn keine Struktur passt (Dreadlocks) */
export type HairTraits = Nullable<Strict<Schemas['HairTraits']>, 'texture'>
/**
 * Feinjustierung eines Teils im Gesicht für Stufe 2 der Regler, in Bildpunkten der Zeichenfläche:
 * Höhe (positiv höher), Größe in Prozent und Abstand der Hälften (nur Augen und Augenbrauen)
 */
export type CosmeticPlacement = Schemas['CosmeticPlacement']

/** Zugang zur Verwaltung; ohne Refresh-Token */
export type AdminToken = Strict<Schemas['AdminTokenResponse']>
/** Meilenstein in der Verwaltung, auch ausgeschaltet */
export type AdminMilestone = Nullable<
  Strict<Schemas['MilestoneAdminResponse']>,
  'badgeCategory' | 'nameDe' | 'nameEn' | 'descriptionDe' | 'descriptionEn' | 'imageUrl'
>
/** Kategorie in der Verwaltung mit der Anzahl ihrer Meilensteine */
export type AdminBadgeCategory = Strict<Schemas['BadgeCategoryAdminResponse']>
export type BadgeCategoryRequest = Schemas['BadgeCategoryRequest']
export type MilestoneCreateRequest = Schemas['MilestoneCreateRequest']
export type MilestoneUpdateRequest = Schemas['MilestoneUpdateRequest']
/** Cosmetic in der Verwaltung, auch ausgeschaltet */
export type AdminCosmetic = Omit<
  Nullable<Strict<Schemas['CosmeticAdminResponse']>, 'milestoneKey' | 'imageUrl'>,
  'hair'
> & {
  hair: HairTraits | null
}
export type CosmeticCreateRequest = Schemas['CosmeticCreateRequest']
export type CosmeticUpdateRequest = Schemas['CosmeticUpdateRequest']
/** Ein Teil je Kategorie, Zubehör freiwillig */
export type AvatarParts = Partial<Record<CosmeticCategory, string>>
/** Hautfarbe, mit der die App Körper und Nase färbt (`SKIN_1` hell bis `SKIN_6` dunkel) */
export type SkinTone = Schemas['SkinTone']
/** Haarfarbe, mit der die App Frisur und Haare hinten färbt */
export type HairColor = Schemas['HairColor']
/** Augenfarbe, mit der die App die Iris der Augen färbt */
export type EyeColor = Schemas['EyeColor']
export type Avatar = Omit<Strict<Schemas['AvatarResponse']>, 'parts' | 'face'> & {
  parts: AvatarParts
  face: Strict<Schemas['AvatarFace']>
}
/** Gespeichertes Outfit: Haare, Kleidung, Schuhe und Zubehör mit Haarfarbe */
export type AvatarLook = Omit<Strict<Schemas['AvatarLookResponse']>, 'parts'> & {
  parts: AvatarParts
}
export type AvatarLookRequest = Omit<Schemas['AvatarLookRequest'], 'parts'> & {
  parts: AvatarParts
}

/** Feste Listen der Startseite, wie im Pfad `/movies/lists/{list}` */
export const MOVIE_LISTS = ['trending', 'now-playing', 'upcoming', 'top-rated', 'popular'] as const
export type MovieListType = (typeof MOVIE_LISTS)[number]

/** Merkmal des Geschmacksprofils: Genre, Jahrzehnt, Stichwort oder Person mit Gewicht und Anteil */
export type TasteItem = Strict<Schemas['TasteItem']>
/** Wie viele Einträge welcher Art in das Geschmacksprofil eingeflossen sind */
export type TasteBasis = Strict<Schemas['Basis']>
/** Eigenes Geschmacksprofil (`GET /api/me/taste-profile`), nur für die Person selbst */
export type TasteProfile = Strict<Schemas['TasteProfileResponse']>
