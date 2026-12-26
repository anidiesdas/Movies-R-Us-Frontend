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
export type BadgeCategory = Schemas['BadgeCategory']
/** Regel eines Meilensteins; mit dem Zielwert ergibt sie z. B. „100 Filme gesehen“ */
export type MilestoneType = Schemas['MilestoneType']
/** Abzeichen mit Fortschritt; Namen kommen aus der Verwaltung */
export type Badge = Nullable<Strict<Schemas['BadgeResponse']>, 'earnedAt' | 'detail'>
/** Meilenstein in Kurzform; Namen haben nur Abzeichen */
export type MilestoneSummary = Nullable<
  Strict<Schemas['MilestoneSummaryResponse']>,
  'nameDe' | 'nameEn'
>

export type CosmeticCategory = Schemas['CosmeticCategory']
export type Rarity = Schemas['Rarity']
export type UnlockType = Schemas['UnlockType']
/**
 * Teil für den Avatar; `milestone` schaltet es frei (bei Starter-Teilen `null`), `imageUrl` ist ein
 * in der Verwaltung hochgeladenes Bild (sonst zeichnet die App ihr eigenes)
 */
export type Cosmetic = Omit<
  Nullable<Strict<Schemas['CosmeticResponse']>, 'imageUrl'>,
  'milestone'
> & {
  milestone: MilestoneSummary | null
}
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
  'badgeCategory' | 'nameDe' | 'nameEn'
>
export type MilestoneCreateRequest = Schemas['MilestoneCreateRequest']
export type MilestoneUpdateRequest = Schemas['MilestoneUpdateRequest']
/** Cosmetic in der Verwaltung, auch ausgeschaltet */
export type AdminCosmetic = Nullable<
  Strict<Schemas['CosmeticAdminResponse']>,
  'milestoneKey' | 'imageUrl'
>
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

/** Beziehung aus Sicht der angemeldeten Person (`SELF`, `NONE`, `REQUEST_SENT` …) */
export type FriendshipState = Schemas['FriendshipState']
export type Friendship = Strict<Schemas['FriendshipResponse']>
export type Friend = Omit<Strict<Schemas['FriendResponse']>, 'avatar'> & { avatar: Avatar | null }
export interface Friends {
  friends: Friend[]
  incoming: Friend[]
  outgoing: Friend[]
}
export type ProfileComment = Omit<Strict<Schemas['CommentResponse']>, 'authorAvatar'> & {
  authorAvatar: Avatar | null
}
export type CommentPage = Omit<Strict<Schemas['PageResponseCommentResponse']>, 'items'> & {
  items: ProfileComment[]
}
export type ProfileActivity = Nullable<
  Omit<Strict<Schemas['ProfileActivity']>, 'movie'>,
  'rating' | 'watchedOn'
> & { movie: MovieSummary | null }
export type ProfileGenre = Nullable<Strict<Schemas['ProfileGenre']>, 'averageRating'>
export type ProfileBadge = Strict<Schemas['ProfileBadge']>
export type ProfileStats = Nullable<Strict<Schemas['ProfileStats']>, 'averageRating'>
export type ProfileCounts = Strict<Schemas['ProfileCounts']>
/** Profilseite einer Person wie bei Steam (`GET /api/users/{username}/profile`) */
export type UserProfile = Omit<
  Strict<Schemas['ProfileResponse']>,
  | 'avatar'
  | 'progress'
  | 'stats'
  | 'topGenres'
  | 'recentActivity'
  | 'watchlist'
  | 'badges'
  | 'friends'
> & {
  avatar: Avatar | null
  progress: Progress
  stats: ProfileStats
  topGenres: ProfileGenre[]
  recentActivity: ProfileActivity[]
  watchlist: MovieSummary[]
  badges: ProfileBadge[]
  friends: Friend[]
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
