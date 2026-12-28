import { http, HttpResponse, type JsonBodyType } from 'msw'

import type { ServerStatus } from '@/api/status'
import type {
  AuthTokens,
  Avatar,
  AvatarParts,
  EyeColor,
  HairColor,
  Badge,
  Cosmetic,
  CosmeticCategory,
  Entry,
  EntryCreateRequest,
  EntryRewatchRequest,
  EntryStatus,
  EntryUpdateRequest,
  Group,
  GroupMovie,
  MilestoneSummary,
  MovieDetail,
  MovieListType,
  Page,
  PersonSummary,
  Progress,
  Providers,
  ScoringMode,
  SkinTone,
  TasteProfile,
  User,
  UserSummary,
  World,
} from '@/api/types'

import {
  FACE_SETTINGS,
  FACE_STEP_MAX,
  FACE_STEP_MIN,
  type FaceSettings,
  EYE_COLORS,
  faceOf,
  HAIR_COLORS,
  MAX_AVATARS,
  SKIN_TONES,
} from '@/composables/useAvatar'
import { MAX_PINS } from '@/composables/useBadgeOrder'
import { toDay } from '@/composables/useFormat'
import { normalizeUsername, usernameProblem } from '@/composables/useUsername'

import { adminHandlers } from './adminHandlers'
import {
  db,
  isAvailable,
  MOCK_COLLECTION,
  MOCK_COLLECTIONS,
  MOCK_MOVIES,
  MOCK_PROVIDERS,
  type MockCosmetic,
  type MockMilestone,
  rewardsOf,
  sortedCosmetics,
  sortedCategories,
  sortedMilestones,
  toSummary,
} from './data'
import { body, problem } from './http'
import { type PersonalData, personalData, personalDataProblems } from './personalData'
import {
  issueRefreshToken,
  redeemRefreshToken,
  revokeAllRefreshTokens,
  revokeRefreshToken,
} from './sessions'
import { tasteProfileOf } from './tasteProfile'

/**
 * Mock-Handler für alle Endpunkte der Backend-README (VITE_USE_MOCKS=true und Vitest).
 * Pfade beginnen mit Platzhalter und `/api/`: Sie passen zu jedem Host, fangen aber nie das Laden
 * einer Seite wie `/groups` ab. VITE_API_BASE_URL muss dafür auf `/api` enden (Standard).
 * Zugriffstokens haben die Form `mock-access-<userId>-<gültig bis in ms>` und laufen wie im Backend
 * nach 60 Minuten ab; Refresh-Tokens werden bei jeder Erneuerung ersetzt (siehe `sessions.ts`).
 */

const ACCESS_PREFIX = 'mock-access-'
const ACCESS_TOKEN_PATTERN = /^Bearer mock-access-(\d+)-(\d+)$/
/** Wie `smallrye.jwt.new-token.lifespan` im Backend */
const ACCESS_TOKEN_LIFETIME_MS = 3_600_000
const REFRESH_TOKEN_LIFETIME_MS = 14 * 24 * 3_600_000
const MIN_QUERY_LENGTH = 2
const PAGE_SIZE = 20
const INVITE_CODE_LENGTH = 8
const MAX_USER_RESULTS = 20

const notFound = () => problem(404, 'Nicht gefunden.')
const unauthorized = () => problem(401, 'Bitte melde dich an.')

function tokensFor(user: User): AuthTokens {
  const accessExpiresAt = Date.now() + ACCESS_TOKEN_LIFETIME_MS
  return {
    accessToken: `${ACCESS_PREFIX}${String(user.id)}-${String(accessExpiresAt)}`,
    accessTokenExpiresAt: new Date(accessExpiresAt).toISOString(),
    refreshToken: issueRefreshToken(user.id),
    refreshTokenExpiresAt: new Date(Date.now() + REFRESH_TOKEN_LIFETIME_MS).toISOString(),
    user,
  }
}

/** Person zum Zugriffstoken; abgelaufene oder unbekannte Tokens zählen wie keine Anmeldung */
function currentUser(request: Request): User | null {
  const match = ACCESS_TOKEN_PATTERN.exec(request.headers.get('Authorization') ?? '')
  if (!match || Number(match[2]) < Date.now()) {
    return null
  }
  const id = Number(match[1])
  return db.accounts.find((account) => account.user.id === id)?.user ?? null
}

/** Antwort nur für Angemeldete; sonst 401 wie das Backend */
function authed<P>(
  resolver: (info: { request: Request; params: P; user: User }) => Response | Promise<Response>,
) {
  return ({ request, params }: { request: Request; params: P }) => {
    const user = currentUser(request)
    return user ? resolver({ request, params, user }) : unauthorized()
  }
}

function findMovie(tmdbId: number): MovieDetail | undefined {
  return MOCK_MOVIES.find((movie) => movie.tmdbId === tmdbId)
}

function groupFor(user: User, groupId: number): Group | undefined {
  const group = db.groups.find((candidate) => candidate.id === groupId)
  const member = group?.members.find((candidate) => candidate.userId === user.id)
  return group && member ? { ...group, myRole: member.role } : undefined
}

function inviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(
    { length: INVITE_CODE_LENGTH },
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join('')
}

type IdParams = { id: string }
type GroupMovieParams = { id: string; tmdbId: string }
type MemberParams = { id: string; userId: string }

const USERNAME_TAKEN = 'Dieser Nutzername ist schon vergeben.'
const CHECK_INPUT = 'Bitte prüfe deine Eingaben.'

/** Wie im Backend: vergeben ist ein Name auch in anderer Schreibweise, außer für einen selbst */
function usernameTaken(username: string, ownId?: number): boolean {
  return db.accounts.some(
    (account) => account.user.username === username && account.user.id !== ownId,
  )
}

/** Prüft einen Nutzernamen; liefert die passende Fehlerantwort oder `null` */
function usernameError(username: string, ownId?: number) {
  const message = usernameProblem(username)
  if (message) {
    return problem(400, CHECK_INPUT, [{ field: 'username', message }])
  }
  return usernameTaken(username, ownId) ? problem(409, USERNAME_TAKEN) : null
}

const authHandlers = [
  http.post('*/api/auth/register', async ({ request }) => {
    const input = await body<{ email: string; password: string; username: string } & PersonalData>(
      request,
    )
    const email = (input.email ?? '').trim().toLowerCase()
    const username = normalizeUsername(input.username ?? '')
    if (db.accounts.some((account) => account.user.email === email)) {
      return problem(409, 'Diese E-Mail ist schon registriert.', [
        { field: 'email', message: 'Diese E-Mail ist schon registriert.' },
      ])
    }
    if ((input.password ?? '').length < 10) {
      return problem(400, CHECK_INPUT, [{ field: 'password', message: 'Mindestens 10 Zeichen.' }])
    }
    const invalid = usernameError(username)
    if (invalid) {
      return invalid
    }
    const personal = personalDataProblems(input)
    if (personal.length > 0) {
      return problem(400, CHECK_INPUT, personal)
    }
    const user: User = {
      id: db.nextId++,
      email,
      username,
      ...personalData(input),
      country: 'DE',
      streamingServices: [],
      createdAt: new Date().toISOString(),
    }
    db.accounts.push({ user, password: input.password ?? '' })
    return HttpResponse.json(tokensFor(user), { status: 201 })
  }),
  http.post('*/api/auth/login', async ({ request }) => {
    const input = await body<{ email: string; password: string }>(request)
    const account = db.accounts.find(
      (candidate) =>
        candidate.user.email === (input.email ?? '').trim().toLowerCase() &&
        candidate.password === input.password,
    )
    return account
      ? HttpResponse.json(tokensFor(account.user))
      : problem(401, 'E-Mail oder Passwort falsch.')
  }),
  http.post('*/api/auth/refresh', async ({ request }) => {
    const input = await body<{ refreshToken: string }>(request)
    const id = redeemRefreshToken(input.refreshToken ?? '')
    const account = db.accounts.find((candidate) => candidate.user.id === id)
    return account ? HttpResponse.json(tokensFor(account.user)) : unauthorized()
  }),
  http.post('*/api/auth/logout', async ({ request }) => {
    const input = await body<{ refreshToken: string }>(request)
    const allDevices = new URL(request.url).searchParams.get('all') === 'true'
    revokeRefreshToken(input.refreshToken ?? '', allDevices)
    return new HttpResponse(null, { status: 204 })
  }),
]

const userHandlers = [
  http.get('*/api/users/username-available', ({ request }) => {
    const username = normalizeUsername(new URL(request.url).searchParams.get('username') ?? '')
    return HttpResponse.json({
      username,
      available: usernameProblem(username) === null && !usernameTaken(username),
    })
  }),
  http.get(
    '*/api/users/search',
    authed(({ request }) =>
      HttpResponse.json(searchUsernames(new URL(request.url).searchParams.get('q') ?? '')),
    ),
  ),
  http.get(
    '*/api/me',
    authed(({ user }) => HttpResponse.json(user)),
  ),
  http.put(
    '*/api/me',
    authed(async ({ request, user }) => {
      const input = await body<User>(request)
      const username = normalizeUsername(input.username ?? '')
      const invalid = usernameError(username, user.id)
      if (invalid) {
        return invalid
      }
      const personal = personalDataProblems(input)
      if (personal.length > 0) {
        return problem(400, CHECK_INPUT, personal)
      }
      Object.assign(user, {
        username,
        ...personalData(input),
        country: input.country ?? user.country,
        streamingServices: input.streamingServices ?? user.streamingServices,
      })
      return HttpResponse.json(user)
    }),
  ),
  http.put(
    '*/api/me/password',
    authed(async ({ request, user }) => {
      const input = await body<{ currentPassword: string; newPassword: string }>(request)
      const account = db.accounts.find((candidate) => candidate.user.id === user.id)
      if (!account || account.password !== input.currentPassword) {
        return problem(400, 'Das aktuelle Passwort stimmt nicht.', [
          { field: 'currentPassword', message: 'Das aktuelle Passwort stimmt nicht.' },
        ])
      }
      account.password = input.newPassword ?? ''
      revokeAllRefreshTokens(user.id)
      return new HttpResponse(null, { status: 204 })
    }),
  ),
  http.delete(
    '*/api/me',
    authed(async ({ request, user }) => {
      const input = await body<{ password: string }>(request)
      const account = db.accounts.find((candidate) => candidate.user.id === user.id)
      if (!account || account.password !== input.password) {
        return problem(400, 'Das Passwort stimmt nicht.', [
          { field: 'password', message: 'Das Passwort stimmt nicht.' },
        ])
      }
      db.accounts = db.accounts.filter((candidate) => candidate !== account)
      revokeAllRefreshTokens(user.id)
      db.entries.delete(user.id)
      db.avatars.delete(user.id)
      db.bonusXp.delete(user.id)
      db.groups = db.groups.map((group) => ({
        ...group,
        members: group.members.filter((member) => member.userId !== user.id),
      }))
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]

/** Personen aus Besetzung und Regie der Beispielfilme, mit ihren Filmen als „bekannt für“ */
function mockPeople(): PersonSummary[] {
  const people = new Map<number, PersonSummary>()
  for (const movie of MOCK_MOVIES) {
    const credits = [
      ...movie.directors.map((person) => ({ person, department: 'Directing' })),
      ...movie.cast.map((person) => ({ person, department: 'Acting' })),
    ]
    for (const { person, department } of credits) {
      const known = people.get(person.id)
      const film = { tmdbId: movie.tmdbId, title: movie.title }
      if (known) {
        known.knownFor = [...known.knownFor, film].slice(0, 3)
      } else {
        people.set(person.id, {
          tmdbId: person.id,
          name: person.name,
          department,
          profileUrl: person.profileUrl,
          knownFor: [film],
        })
      }
    }
  }
  return [...people.values()]
}

/** Nutzersuche wie im Backend: Teil des Namens, gleicher Anfang zuerst, dann kürzere Namen */
function searchUsernames(input: string): UserSummary[] {
  let term = input.trim().toLowerCase()
  if (term.startsWith('@')) {
    term = term.slice(1)
  }
  if (term.length < MIN_QUERY_LENGTH || !/^[a-z0-9._]+$/.test(term)) {
    return []
  }
  return db.accounts
    .map((account) => account.user)
    .filter((user) => user.username.includes(term))
    .sort(
      (a, b) =>
        Number(!a.username.startsWith(term)) - Number(!b.username.startsWith(term)) ||
        a.username.length - b.username.length ||
        a.username.localeCompare(b.username),
    )
    .slice(0, MAX_USER_RESULTS)
    .map((user) => ({ id: user.id, username: user.username }))
}

const catalogHandlers = [
  http.get('*/api/people/search', ({ request }) => {
    const url = new URL(request.url)
    const query = (url.searchParams.get('q') ?? '').trim().toLowerCase()
    const page = Number(url.searchParams.get('page') ?? '0')
    const hits =
      query.length < MIN_QUERY_LENGTH
        ? []
        : mockPeople().filter((person) => person.name.toLowerCase().includes(query))
    return HttpResponse.json<Page<PersonSummary>>({
      items: hits.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
      page,
      size: PAGE_SIZE,
      total: hits.length,
    })
  }),
  http.get('*/api/movies/search', ({ request }) => {
    const url = new URL(request.url)
    const query = (url.searchParams.get('q') ?? '').trim().toLowerCase()
    const page = Number(url.searchParams.get('page') ?? '0')
    const hits =
      query.length < MIN_QUERY_LENGTH
        ? []
        : MOCK_MOVIES.filter(
            (movie) =>
              movie.title.toLowerCase().includes(query) ||
              (movie.originalTitle ?? '').toLowerCase().includes(query),
          ).map(toSummary)
    return HttpResponse.json<JsonBodyType>({
      items: hits,
      page,
      size: PAGE_SIZE,
      total: hits.length,
    } satisfies Page<(typeof hits)[number]>)
  }),
  http.get<{ list: MovieListType }>('*/api/movies/lists/:list', ({ params }) => {
    const ids = db.movieLists[params.list]
    const movies = ids ? ids.flatMap((id) => findMovie(id) ?? []) : MOCK_MOVIES
    return HttpResponse.json(movies.map(toSummary))
  }),
  http.get<{ tmdbId: string }>('*/api/movies/:tmdbId/providers', ({ params, request }) => {
    const movie = findMovie(Number(params.tmdbId))
    if (!movie) {
      return notFound()
    }
    const country = new URL(request.url).searchParams.get('country') ?? 'DE'
    const providers: Providers = {
      tmdbId: movie.tmdbId,
      country,
      link: null,
      flatrate: country === 'DE' ? MOCK_PROVIDERS.slice(0, 2) : MOCK_PROVIDERS.slice(1, 2),
      rent: MOCK_PROVIDERS.slice(2, 4),
      buy: MOCK_PROVIDERS.slice(3, 4),
      availableCountries: ['AT', 'CH', 'DE', 'FR', 'GB', 'US'],
      attribution: 'Anbieterdaten von JustWatch',
    }
    return HttpResponse.json(providers)
  }),
  http.get<{ tmdbId: string }>('*/api/movies/:tmdbId/videos', ({ params }) => {
    const movie = findMovie(Number(params.tmdbId))
    return movie ? HttpResponse.json(movie.videos) : notFound()
  }),
  http.get<{ tmdbId: string }>('*/api/movies/:tmdbId', ({ params }) => {
    const movie = findMovie(Number(params.tmdbId))
    return movie ? HttpResponse.json(movie) : notFound()
  }),
  http.get<IdParams>('*/api/collections/:id', ({ params }) => {
    const collection = MOCK_COLLECTIONS.find(({ id }) => id === Number(params.id))
    return collection ? HttpResponse.json(collection) : notFound()
  }),
  http.get('*/api/providers', () => HttpResponse.json(MOCK_PROVIDERS)),
]

const groupHandlers = [
  http.get(
    '*/api/groups',
    authed(({ user }) =>
      HttpResponse.json(
        db.groups.flatMap((group) => {
          const visible = groupFor(user, group.id)
          return visible ? [visible] : []
        }),
      ),
    ),
  ),
  http.post(
    '*/api/groups/join',
    authed(async ({ request, user }) => {
      const input = await body<{ inviteCode: string }>(request)
      const code = (input.inviteCode ?? '').replace(/[\s-]/g, '').toUpperCase()
      const group = db.groups.find((candidate) => candidate.inviteCode === code)
      if (!group) {
        return problem(404, 'Zu diesem Code gibt es keine Gruppe.')
      }
      if (group.members.some((member) => member.userId === user.id)) {
        return problem(409, 'Du bist schon Mitglied dieser Gruppe.')
      }
      group.members.push({
        userId: user.id,
        username: user.username,
        role: 'MEMBER',
        joinedAt: new Date().toISOString(),
      })
      return HttpResponse.json(groupFor(user, group.id))
    }),
  ),
  http.post(
    '*/api/groups',
    authed(async ({ request, user }) => {
      const input = await body<{ name: string }>(request)
      const name = (input.name ?? '').trim()
      if (name.length < 2) {
        return problem(400, CHECK_INPUT, [
          { field: 'name', message: 'Der Name braucht mindestens 2 Zeichen.' },
        ])
      }
      const now = new Date().toISOString()
      const group: Group = {
        id: db.nextId++,
        name,
        inviteCode: inviteCode(),
        scoringMode: 'ALL_MOVIES',
        myRole: 'ADMIN',
        members: [{ userId: user.id, username: user.username, role: 'ADMIN', joinedAt: now }],
        createdAt: now,
      }
      db.groups.push(group)
      return HttpResponse.json(group, { status: 201 })
    }),
  ),
  http.get<IdParams>(
    '*/api/groups/:id',
    authed<IdParams>(({ params, user }) => {
      const group = groupFor(user, Number(params.id))
      return group ? HttpResponse.json(group) : notFound()
    }),
  ),
  http.put<IdParams>(
    '*/api/groups/:id/settings',
    authed<IdParams>(async ({ request, params, user }) => {
      const group = groupFor(user, Number(params.id))
      if (!group) {
        return notFound()
      }
      if (group.myRole !== 'ADMIN') {
        return problem(403, 'Nur Admins dürfen das.')
      }
      const input = await body<{ scoringMode: ScoringMode }>(request)
      const stored = db.groups.find((candidate) => candidate.id === group.id) as Group
      stored.scoringMode = input.scoringMode ?? stored.scoringMode
      return HttpResponse.json(groupFor(user, group.id))
    }),
  ),
  http.delete<MemberParams>(
    '*/api/groups/:id/members/:userId',
    authed<MemberParams>(({ params, user }) => {
      const group = groupFor(user, Number(params.id))
      const target = Number(params.userId)
      if (!group) {
        return notFound()
      }
      if (target !== user.id && group.myRole !== 'ADMIN') {
        return problem(403, 'Nur Admins dürfen das.')
      }
      const stored = db.groups.find((candidate) => candidate.id === group.id) as Group
      stored.members = stored.members.filter((member) => member.userId !== target)
      if (stored.members.length === 0) {
        db.groups = db.groups.filter((candidate) => candidate !== stored)
      }
      return new HttpResponse(null, { status: 204 })
    }),
  ),
  http.get<IdParams>(
    '*/api/groups/:id/movies',
    authed<IdParams>(({ params, user }) => {
      const group = groupFor(user, Number(params.id))
      return group ? HttpResponse.json(db.groupMovies.get(group.id) ?? []) : notFound()
    }),
  ),
  http.post<IdParams>(
    '*/api/groups/:id/movies',
    authed<IdParams>(async ({ request, params, user }) => {
      const group = groupFor(user, Number(params.id))
      if (!group) {
        return notFound()
      }
      if (group.myRole !== 'ADMIN') {
        return problem(403, 'Nur Admins dürfen das.')
      }
      const input = await body<{ tmdbId: number }>(request)
      const movie = findMovie(Number(input.tmdbId))
      if (!movie) {
        return notFound()
      }
      const shelf = db.groupMovies.get(group.id) ?? []
      if (shelf.some((entry) => entry.tmdbId === movie.tmdbId)) {
        return problem(409, 'Der Film steht schon im Regal der Gruppe.')
      }
      const entry: GroupMovie = {
        tmdbId: movie.tmdbId,
        addedByUserId: user.id,
        addedByUsername: user.username,
        addedAt: new Date().toISOString(),
        movie: toSummary(movie),
      }
      db.groupMovies.set(group.id, [entry, ...shelf])
      return HttpResponse.json(entry, { status: 201 })
    }),
  ),
  http.delete<GroupMovieParams>(
    '*/api/groups/:id/movies/:tmdbId',
    authed<GroupMovieParams>(({ params, user }) => {
      const group = groupFor(user, Number(params.id))
      if (!group) {
        return notFound()
      }
      const tmdbId = Number(params.tmdbId)
      db.groupMovies.set(
        group.id,
        (db.groupMovies.get(group.id) ?? []).filter((entry) => entry.tmdbId !== tmdbId),
      )
      return new HttpResponse(null, { status: 204 })
    }),
  ),
  // Vorschläge folgen mit Meilenstein 5; das Backend antwortet bis dahin mit 501
  http.post('*/api/groups/:id/proposals', () => problem(501, 'Noch nicht umgesetzt.')),
  http.put('*/api/groups/:id/proposals/:proposalId', () => problem(501, 'Noch nicht umgesetzt.')),
]

const RATING_STEPS = 2
const MAX_RATING = 10

/** Heutiger Kalendertag wie im Backend, z. B. „2026-12-17“ */
function today(): string {
  return toDay(new Date())
}

/** Prüft die Regeln des Backends für Status, Bewertung und Zeitpunkt; liefert die Fehlermeldung */
function entryProblem(input: Partial<EntryUpdateRequest>): string | null {
  const watched = input.status === 'WATCHED'
  if (input.rating !== undefined) {
    if (!watched) {
      return 'Bewerten kannst du nur Filme, die du gesehen hast.'
    }
    const steps = input.rating * RATING_STEPS
    if (input.rating < 0 || input.rating > MAX_RATING || !Number.isInteger(steps)) {
      return 'Die Bewertung muss zwischen 0 und 10 Punkten in halben Schritten liegen.'
    }
  }
  if (input.watchedOn !== undefined) {
    if (!watched) {
      return 'Ein Gesehen-Datum gibt es nur bei gesehenen Filmen.'
    }
    if (input.watchedOn > today()) {
      return 'Das Gesehen-Datum darf nicht in der Zukunft liegen.'
    }
  }
  return null
}

function normalizeTags(tags: string[] | undefined): string[] {
  return [...new Set((tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean))]
}

function entriesOf(user: User): Entry[] {
  return db.entries.get(user.id) ?? []
}

/** Wie im Backend: neueste zuerst, gesehene nach Gesehen-Zeitpunkt, sonst nach dem Speichern */
function sortKey(entry: Entry): number {
  return new Date(entry.watchedOn ?? entry.createdAt).getTime()
}

const entryHandlers = [
  http.get(
    '*/api/me/entries',
    authed(({ request, user }) => {
      const url = new URL(request.url)
      const status = url.searchParams.get('status') as EntryStatus | null
      const tmdbId = url.searchParams.get('tmdbId')
      const page = Number(url.searchParams.get('page') ?? '0')
      const size = Number(url.searchParams.get('size') ?? String(PAGE_SIZE))
      const matching = entriesOf(user)
        .filter((entry) => !status || entry.status === status)
        .filter((entry) => !tmdbId || entry.tmdbId === Number(tmdbId))
        .sort((a, b) => sortKey(b) - sortKey(a) || b.id - a.id)
      return HttpResponse.json<JsonBodyType>({
        items: matching.slice(page * size, (page + 1) * size),
        page,
        size,
        total: matching.length,
      })
    }),
  ),
  http.post(
    '*/api/me/entries',
    authed(async ({ request, user }) => {
      const input = await body<EntryCreateRequest>(request)
      const movie = findMovie(Number(input.tmdbId))
      if (!movie) {
        return notFound()
      }
      if (entriesOf(user).some((entry) => entry.tmdbId === movie.tmdbId)) {
        return problem(409, 'Dieser Film ist bereits in deiner Liste.')
      }
      const message = entryProblem(input)
      if (message) {
        return problem(400, message)
      }
      const now = new Date().toISOString()
      const watched = input.status === 'WATCHED'
      const entry: Entry = {
        id: db.nextId++,
        tmdbId: movie.tmdbId,
        status: input.status ?? 'WATCHLIST',
        rating: input.rating ?? null,
        watchedOn: watched ? (input.watchedOn ?? today()) : null,
        rewatchCount: 0,
        tags: normalizeTags(input.tags),
        version: 0,
        createdAt: now,
        updatedAt: now,
        movie: toSummary(movie),
      }
      db.entries.set(user.id, [entry, ...entriesOf(user)])
      return HttpResponse.json(entry, { status: 201 })
    }),
  ),
  http.put<IdParams>(
    '*/api/me/entries/:id',
    authed<IdParams>(async ({ request, params, user }) => {
      const current = entriesOf(user).find((entry) => entry.id === Number(params.id))
      if (!current) {
        return notFound()
      }
      const input = await body<EntryUpdateRequest>(request)
      if (input.version !== current.version) {
        return problem(
          409,
          'Der Eintrag wurde inzwischen auf einem anderen Gerät geändert. Lade ihn neu und versuche es nochmal.',
        )
      }
      const message = entryProblem(input)
      if (message) {
        return problem(400, message)
      }
      const watched = input.status === 'WATCHED'
      const updated: Entry = {
        ...current,
        status: input.status ?? current.status,
        rating: input.rating ?? null,
        watchedOn: watched ? (input.watchedOn ?? current.watchedOn ?? today()) : null,
        tags: normalizeTags(input.tags),
        version: current.version + 1,
        updatedAt: new Date().toISOString(),
      }
      db.entries.set(
        user.id,
        entriesOf(user).map((entry) => (entry.id === updated.id ? updated : entry)),
      )
      return HttpResponse.json(updated)
    }),
  ),
  http.post<IdParams>(
    '*/api/me/entries/:id/rewatch',
    authed<IdParams>(async ({ request, params, user }) => {
      const current = entriesOf(user).find((entry) => entry.id === Number(params.id))
      if (!current) {
        return notFound()
      }
      const input = await body<EntryRewatchRequest>(request)
      if (input.version !== current.version) {
        return problem(409, 'Der Eintrag wurde inzwischen geändert. Lade ihn neu.')
      }
      if (current.status !== 'WATCHED') {
        return problem(400, 'Nochmal sehen geht nur bei Filmen, die du schon gesehen hast.')
      }
      const watchedOn = input.watchedOn ?? today()
      if (watchedOn > today()) {
        return problem(400, 'Das Gesehen-Datum darf nicht in der Zukunft liegen.')
      }
      const latest =
        current.watchedOn && current.watchedOn > watchedOn ? current.watchedOn : watchedOn
      const updated: Entry = {
        ...current,
        rewatchCount: current.rewatchCount + 1,
        watchedOn: latest,
        version: current.version + 1,
        updatedAt: new Date().toISOString(),
      }
      db.entries.set(
        user.id,
        entriesOf(user).map((entry) => (entry.id === updated.id ? updated : entry)),
      )
      return HttpResponse.json(updated)
    }),
  ),
  http.delete<IdParams>(
    '*/api/me/entries/:id',
    authed<IdParams>(({ params, user }) => {
      const id = Number(params.id)
      if (!entriesOf(user).some((entry) => entry.id === id)) {
        return notFound()
      }
      db.entries.set(
        user.id,
        entriesOf(user).filter((entry) => entry.id !== id),
      )
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]

/** Welten des Spielfelds in der Reihenfolge der Backend-CLAUDE.md, je 10 Level */
const WORLDS: { world: World; name: string }[] = [
  { world: 'CINEMA_HALL', name: 'Kinosaal' },
  { world: 'DRIVE_IN', name: 'Autokino' },
  { world: 'FILM_STUDIO', name: 'Filmstudio' },
  { world: 'FILM_FESTIVAL', name: 'Filmfestival' },
  { world: 'WALK_OF_FAME', name: 'Walk of Fame' },
  { world: 'SCI_FI_STATION', name: 'Sci-Fi-Station' },
  { world: 'HAUNTED_CASTLE', name: 'Gruselschloss' },
  { world: 'WESTERN_TOWN', name: 'Western-Stadt' },
  { world: 'ANIMATION_WORLD', name: 'Animationswelt' },
  { world: 'OSCAR_GALA', name: 'Oscar-Gala' },
]
const MAX_LEVEL = 100
const LEVELS_PER_WORLD = 10
const XP = { watched: 10, rated: 4, rewatch: 3, avatar: 25, milestone: 25, hiddenMilestone: 50 }

/** Zahlen, aus denen die Meilensteine ihren Fortschritt lesen (`MilestoneRules.Stats`) */
interface MilestoneStats {
  watched: number
  rated: number
  decades: number
  genres: number
  bestDay: number
  /** Gesehene und erschienene Teile der Beispiel-Filmreihe */
  collectionSeen: number
  collectionParts: number
  level: number
  /** Stand der eigenen Regeln (`SPECIAL`) je Schlüssel, wie `SpecialRules` im Backend */
  special: Record<string, number>
}

/** Stand eines Meilensteins: bisher, Ziel und bei Filmreihen deren Name */
interface MilestoneProgress {
  progress: number
  goal: number
  detail: string | null
}

function statsOf(userId: number, level: number): MilestoneStats {
  const watched = (db.entries.get(userId) ?? []).filter((entry) => entry.status === 'WATCHED')
  const facts = watched
    .map((entry) => MOCK_MOVIES.find((movie) => movie.tmdbId === entry.tmdbId))
    .filter((movie) => movie !== undefined)
  const perDay = new Map<string, number>()
  for (const entry of watched) {
    if (entry.watchedOn !== null) {
      perDay.set(entry.watchedOn, (perDay.get(entry.watchedOn) ?? 0) + 1)
    }
  }
  const parts = MOCK_COLLECTION.parts.map((part) => part.tmdbId)
  return {
    watched: watched.length,
    rated: watched.filter((entry) => entry.rating !== null).length,
    decades: new Set(
      facts
        .map((movie) => movie.releaseDate)
        .filter((date) => date !== null)
        .map((date) => Math.floor(Number(date.slice(0, 4)) / 10)),
    ).size,
    genres: new Set(facts.flatMap((movie) => movie.genres.map((genre) => genre.id))).size,
    bestDay: Math.max(0, ...perDay.values()),
    collectionSeen: parts.filter((id) => watched.some((entry) => entry.tmdbId === id)).length,
    collectionParts: parts.length,
    level,
    special: {
      ...db.special.get(userId),
      FIRST_REWATCH: watched.filter((entry) => entry.rewatchCount > 0).length,
      ZERO_POINTS: watched.filter((entry) => entry.rating === 0).length,
    },
  }
}

/** Rechnet wie `MilestoneRules.progress` im Backend */
function milestoneProgress(
  { key, type, target }: MockMilestone,
  stats: MilestoneStats,
): MilestoneProgress {
  const plain = (value: number): MilestoneProgress => ({
    progress: Math.min(value, target),
    goal: target,
    detail: null,
  })
  switch (type) {
    case 'MOVIES_WATCHED':
      return plain(stats.watched)
    case 'MOVIES_RATED':
      return plain(stats.rated)
    case 'DECADES_WATCHED':
      return plain(stats.decades)
    case 'GENRES_WATCHED':
      return plain(stats.genres)
    case 'MOVIES_ON_ONE_DAY':
      return plain(stats.bestDay)
    case 'LEVEL_REACHED':
      return plain(stats.level)
    case 'SPECIAL':
      return plain(stats.special[key] ?? 0)
    case 'COLLECTIONS_COMPLETED': {
      const complete = stats.collectionParts >= 2 && stats.collectionSeen === stats.collectionParts
      if (target > 1) {
        return plain(complete ? 1 : 0)
      }
      return stats.collectionParts >= 2 && stats.collectionSeen > 0
        ? {
            progress: stats.collectionSeen,
            goal: stats.collectionParts,
            detail: MOCK_COLLECTION.name,
          }
        : { progress: 0, goal: 1, detail: null }
    }
    default:
      return plain(0)
  }
}

function reached(value: MilestoneProgress): boolean {
  return value.progress >= value.goal
}

/** XP aus der Filmliste und den übrigen Gutschriften, ohne Abzeichen */
function baseXp(userId: number): number {
  const entries = db.entries.get(userId) ?? []
  return (
    entries.reduce(
      (sum, entry) =>
        sum +
        (entry.status === 'WATCHED' ? XP.watched : 0) +
        (entry.rating === null ? 0 : XP.rated) +
        entry.rewatchCount * XP.rewatch,
      0,
    ) + (db.bonusXp.get(userId) ?? 0)
  )
}

/** XP für einen Meilenstein: nur für Abzeichen und nie für erreichte Level */
function milestoneXp(milestone: (typeof db.milestones)[number]): number {
  if (milestone.badgeCategory === null || milestone.type === 'LEVEL_REACHED') {
    return 0
  }
  return milestone.hidden ? XP.hiddenMilestone : XP.milestone
}

/** XP einer Person mit den Punkten für ihre erreichten Meilensteine */
function totalXp(userId: number, earned: Map<string, string>): number {
  return db.milestones
    .filter((milestone) => earned.has(milestone.key))
    .reduce((sum, milestone) => sum + milestoneXp(milestone), baseXp(userId))
}

/**
 * Verleiht erreichte Meilensteine (eingeschaltet und schon verfügbar) und gibt alle erreichten
 * mit Zeitpunkt zurück; wie im Backend auch die, die kein Abzeichen sind
 */
function syncBadges(userId: number): Map<string, string> {
  const earned = db.badges.get(userId) ?? new Map<string, string>()
  let before: number
  // Punkte für Meilensteine können das Level heben, deshalb prüfen, bis nichts Neues dazukommt
  do {
    before = earned.size
    const stats = statsOf(userId, levelFor(totalXp(userId, earned)))
    for (const milestone of db.milestones) {
      if (
        milestone.enabled &&
        isAvailable(milestone) &&
        !earned.has(milestone.key) &&
        reached(milestoneProgress(milestone, stats))
      ) {
        earned.set(milestone.key, new Date().toISOString())
      }
    }
  } while (earned.size > before)
  db.badges.set(userId, earned)
  return earned
}

/** Antwort von `GET /api/me/badges`: eingeschaltete Abzeichen in der Reihenfolge der Verwaltung */
function badgesOf(userId: number): Badge[] {
  const earned = syncBadges(userId)
  const stats = statsOf(userId, progressOf(userId).level)
  const pins = db.pins.get(userId) ?? []
  return sortedMilestones()
    .filter((milestone) => milestone.badgeCategory !== null && milestone.enabled)
    .filter((milestone) => !milestone.hidden || earned.has(milestone.key))
    .map((milestone) => {
      const value = milestoneProgress(milestone, stats)
      const earnedAt = earned.get(milestone.key) ?? null
      return {
        key: milestone.key,
        category: milestone.badgeCategory ?? 'MOVIES',
        type: milestone.type,
        nameDe: milestone.nameDe ?? milestone.key,
        nameEn: milestone.nameEn ?? milestone.key,
        earned: earnedAt !== null,
        earnedAt,
        progress: earnedAt === null ? value.progress : value.goal,
        goal: value.goal,
        detail: value.detail,
        available: isAvailable(milestone),
        rewards: rewardsOf(milestone.key),
        hidden: milestone.hidden,
        descriptionDe: milestone.descriptionDe,
        descriptionEn: milestone.descriptionEn,
        imageUrl: milestone.imageUrl,
        pinPosition: pins.includes(milestone.key) ? pins.indexOf(milestone.key) + 1 : null,
        xp: milestoneXp(milestone),
      }
    })
}

/** Gesamt-XP ab Level n wie im Backend: erst 50 XP, dann je Aufstieg 3 % mehr */
function xpForLevel(level: number): number {
  let xp = 0
  for (let step = 1; step < level; step++) {
    xp += Math.round(50 * 1.03 ** (step - 1))
  }
  return xp
}

function levelFor(xp: number): number {
  let level = 1
  while (level < MAX_LEVEL && xpForLevel(level + 1) <= xp) {
    level++
  }
  return level
}

/** Fortschritt aus der Filmliste und den übrigen Gutschriften (z. B. Avatar) berechnet */
export function progressOf(userId: number): Progress {
  const xp = totalXp(userId, syncBadges(userId))
  const level = levelFor(xp)
  const worldIndex = Math.floor((level - 1) / LEVELS_PER_WORLD)
  const world = WORLDS[worldIndex] ?? WORLDS[0]
  return {
    xp,
    level,
    maxLevel: MAX_LEVEL,
    levelXp: xpForLevel(level),
    nextLevelXp: level === MAX_LEVEL ? null : xpForLevel(level + 1),
    world: world?.world ?? 'CINEMA_HALL',
    worldName: world?.name ?? 'Kinosaal',
    worldNumber: worldIndex + 1,
    fieldInWorld: ((level - 1) % LEVELS_PER_WORLD) + 1,
  }
}

/** Kurzform für `CosmeticResponse.milestone`; versteckte bleiben geheim, bis man sie erreicht hat */
function milestoneSummary(
  key: string | null,
  earned: Map<string, string>,
): MilestoneSummary | null {
  const milestone = db.milestones.find((candidate) => candidate.key === key)
  return milestone && (!milestone.hidden || earned.has(milestone.key))
    ? {
        key: milestone.key,
        type: milestone.type,
        target: milestone.target,
        nameDe: milestone.nameDe,
        nameEn: milestone.nameEn,
        descriptionDe: milestone.descriptionDe,
        descriptionEn: milestone.descriptionEn,
      }
    : null
}

/** Freigeschaltet wie `AvatarService.unlocked`: Starter immer, sonst mit dem Meilenstein */
function isUnlocked(cosmetic: MockCosmetic, level: number, earned: Map<string, string>): boolean {
  if (cosmetic.unlockType === 'STARTER') {
    return true
  }
  const milestone = db.milestones.find((candidate) => candidate.key === cosmetic.milestoneKey)
  if (cosmetic.unlockType !== 'MILESTONE' || !milestone) {
    return false
  }
  return (
    earned.has(milestone.key) ||
    (milestone.enabled && milestone.type === 'LEVEL_REACHED' && level >= milestone.target)
  )
}

/** Eingeschaltete Cosmetics mit Freischaltstatus wie `GET /api/cosmetics` im Backend */
function cosmeticsFor(userId: number): Cosmetic[] {
  const { level } = progressOf(userId)
  const earned = db.badges.get(userId) ?? new Map<string, string>()
  return sortedCosmetics()
    .filter((cosmetic) => cosmetic.enabled)
    .map((cosmetic) => ({
      key: cosmetic.key,
      category: cosmetic.category,
      rarity: cosmetic.rarity,
      unlockType: cosmetic.unlockType,
      milestone: milestoneSummary(cosmetic.milestoneKey, earned),
      nameDe: cosmetic.nameDe,
      nameEn: cosmetic.nameEn,
      imageUrl: cosmetic.imageUrl,
      unlocked: isUnlocked(cosmetic, level, earned),
      blocksHairBack: cosmetic.blocksHairBack,
      hair: cosmetic.hair,
      placement: cosmetic.placement,
    }))
}

/** Pflicht wie im Backend; die Frisur ist freiwillig (Glatze) */
const REQUIRED_CATEGORIES = ['BACKGROUND', 'BODY', 'FACE', 'MOUTH', 'OUTFIT'] as const

/** Prüft die Auswahl wie `AvatarService`; liefert die Fehlermeldung oder `null` */
function avatarProblem(userId: number, parts: AvatarParts): string | null {
  if (REQUIRED_CATEGORIES.some((category) => !parts[category])) {
    return 'Bitte wähle für jede Kategorie ein Teil.'
  }
  return partsProblem(userId, parts)
}

const AVATAR_NOT_FOUND = 'Diesen Avatar gibt es nicht.'

function avatarsOf(userId: number): Avatar[] {
  return db.avatars.get(userId) ?? []
}

/** Der aktive Avatar, also das Profilbild */
function activeAvatar(userId: number): Avatar | undefined {
  return avatarsOf(userId).find((avatar) => avatar.active)
}

type CheckedDraft = Pick<Avatar, 'parts' | 'skinTone' | 'hairColor' | 'eyeColor' | 'face'>

/** Liest und prüft einen Avatar wie `AvatarService` im Backend; liefert sonst die Fehlerantwort */
async function avatarDraft(request: Request, userId: number): Promise<CheckedDraft | Response> {
  const sent = await body<{
    parts: AvatarParts
    skinTone?: SkinTone
    hairColor?: HairColor
    eyeColor?: EyeColor
    face?: Partial<FaceSettings>
  }>(request)
  const parts = sent.parts ?? {}
  const invalid = avatarProblem(userId, parts)
  if (invalid) {
    return problem(400, invalid)
  }
  const { skinTone, hairColor, eyeColor } = sent
  if (!skinTone || !SKIN_TONES.includes(skinTone)) {
    return problem(400, 'Bitte wähle eine Hautfarbe.')
  }
  if (!hairColor || !HAIR_COLORS.includes(hairColor)) {
    return problem(400, 'Bitte wähle eine Haarfarbe.')
  }
  if (!eyeColor || !EYE_COLORS.includes(eyeColor)) {
    return problem(400, 'Bitte wähle eine Augenfarbe.')
  }
  const face = faceOf(sent.face)
  if (
    FACE_SETTINGS.some((setting) => face[setting] < FACE_STEP_MIN || face[setting] > FACE_STEP_MAX)
  ) {
    return problem(400, 'Bitte wähle eine Stufe von 1 bis 3.')
  }
  return { parts, skinTone, hairColor, eyeColor, face }
}

/**
 * Speichert einen Avatar (`id`) oder legt einen neuen an (`null`) und macht ihn zum Profilbild;
 * der allererste bringt einmalig XP
 */
function storeAvatar(userId: number, id: number | null, draft: CheckedDraft): Avatar {
  const avatars = avatarsOf(userId)
  const first = avatars.length === 0
  if (first) {
    db.bonusXp.set(userId, (db.bonusXp.get(userId) ?? 0) + XP.avatar)
  }
  const avatar: Avatar = {
    ...draft,
    id: id ?? db.nextId++,
    active: true,
    updatedAt: new Date().toISOString(),
    xpAwarded: first ? XP.avatar : 0,
  }
  const others = avatars.map((other) => ({ ...other, active: false }))
  db.avatars.set(
    userId,
    id === null ? [...others, avatar] : others.map((other) => (other.id === id ? avatar : other)),
  )
  return avatar
}

/** Löscht alle oder keinen, wie `AvatarService.delete`: leer `400`, fremd `404`, aktiv `409` */
function deleteAvatars(userId: number, ids: number[]): Response {
  if (ids.length === 0 || ids.some((id) => !Number.isInteger(id))) {
    return problem(400, 'Bitte wähle mindestens einen Avatar aus.')
  }
  const avatars = avatarsOf(userId)
  const wanted = avatars.filter((avatar) => ids.includes(avatar.id))
  if (wanted.length !== new Set(ids).size) {
    return problem(404, AVATAR_NOT_FOUND)
  }
  if (wanted.some((avatar) => avatar.active)) {
    return problem(
      409,
      'Deinen aktiven Avatar kannst du nicht löschen. Wähle vorher einen anderen als Profilbild.',
    )
  }
  db.avatars.set(
    userId,
    avatars.filter((avatar) => !ids.includes(avatar.id)),
  )
  return new HttpResponse(null, { status: 204 })
}

/** Prüft Teile wie `AvatarService.checkedParts` im Backend */
function partsProblem(userId: number, parts: AvatarParts): string | null {
  const available = cosmeticsFor(userId)
  const worn = activeAvatar(userId)?.parts ?? {}
  for (const [category, key] of Object.entries(parts)) {
    const cosmetic = available.find((candidate) => candidate.key === key)
    if (!cosmetic) {
      // Ausgeschaltete Teile darf behalten, wer sie schon trägt
      if (worn[category as CosmeticCategory] === key) {
        continue
      }
      return 'Dieses Teil gibt es nicht.'
    }
    if (cosmetic.category !== category) {
      return 'Dieses Teil passt nicht in diese Kategorie.'
    }
    if (!cosmetic.unlocked) {
      return 'Dieses Teil ist noch nicht freigeschaltet.'
    }
  }
  const front = db.cosmetics.find((candidate) => candidate.key === parts.HAIR_FRONT)
  if (front?.blocksHairBack && parts.HAIR_BACK) {
    return 'Zu dieser Frisur passen keine Haare hinten.'
  }
  return null
}

/** Geschmacksprofil nur für die Person selbst, gerechnet wie `TasteMath` im Backend */
const discoveryHandlers = [
  http.get(
    '*/api/me/taste-profile',
    authed(({ user }) => HttpResponse.json<TasteProfile>(tasteProfileOf(user.id))),
  ),
]

const gamificationHandlers = [
  http.get(
    '*/api/me/progress',
    authed(({ user }) => HttpResponse.json(progressOf(user.id))),
  ),
  http.get(
    '*/api/me/badges',
    authed(({ user }) => HttpResponse.json(badgesOf(user.id))),
  ),
  http.get(
    '*/api/me/badges/categories',
    authed(() =>
      HttpResponse.json({
        categories: sortedCategories().map(({ key, nameDe, nameEn }) => ({ key, nameDe, nameEn })),
        hiddenTotal: db.milestones.filter(
          (milestone) => milestone.badgeCategory !== null && milestone.enabled && milestone.hidden,
        ).length,
      }),
    ),
  ),
  http.put(
    '*/api/me/badges/pins',
    authed(async ({ request, user }) => {
      const keys = (await body<{ keys: string[] }>(request)).keys ?? []
      if (keys.length > MAX_PINS) {
        return problem(400, 'Du kannst höchstens drei Abzeichen anpinnen.')
      }
      if (new Set(keys).size < keys.length) {
        return problem(400, 'Du kannst jedes Abzeichen nur einmal anpinnen.')
      }
      const earned = badgesOf(user.id).filter((badge) => badge.earned)
      if (!keys.every((key) => earned.some((badge) => badge.key === key))) {
        return problem(400, 'Du kannst nur Abzeichen anpinnen, die du schon hast.')
      }
      db.pins.set(user.id, keys)
      return HttpResponse.json(badgesOf(user.id))
    }),
  ),
  http.get(
    '*/api/cosmetics',
    authed(({ user }) => HttpResponse.json(cosmeticsFor(user.id))),
  ),
  http.get(
    '*/api/me/avatar',
    authed(({ user }) => {
      const avatar = activeAvatar(user.id)
      return avatar
        ? HttpResponse.json({ ...avatar, xpAwarded: 0 })
        : problem(404, 'Du hast noch keinen Avatar.')
    }),
  ),
  http.put(
    '*/api/me/avatar',
    authed(async ({ request, user }) => {
      const draft = await avatarDraft(request, user.id)
      if (draft instanceof Response) {
        return draft
      }
      // Wie `AvatarService.save`: ändert den aktiven Avatar, ohne Avatar entsteht der erste
      const active = activeAvatar(user.id)
      return HttpResponse.json(storeAvatar(user.id, active?.id ?? null, draft))
    }),
  ),
  http.get(
    '*/api/me/avatars',
    authed(({ user }) =>
      HttpResponse.json(avatarsOf(user.id).map((avatar) => ({ ...avatar, xpAwarded: 0 }))),
    ),
  ),
  http.post(
    '*/api/me/avatars',
    authed(async ({ request, user }) => {
      if (avatarsOf(user.id).length >= MAX_AVATARS) {
        return problem(409, `Du kannst höchstens ${String(MAX_AVATARS)} Avatare speichern.`)
      }
      const draft = await avatarDraft(request, user.id)
      if (draft instanceof Response) {
        return draft
      }
      return HttpResponse.json(storeAvatar(user.id, null, draft), { status: 201 })
    }),
  ),
  http.put<IdParams>(
    '*/api/me/avatars/:id',
    authed<IdParams>(async ({ params, request, user }) => {
      const id = Number(params.id)
      if (!avatarsOf(user.id).some((avatar) => avatar.id === id)) {
        return problem(404, AVATAR_NOT_FOUND)
      }
      const draft = await avatarDraft(request, user.id)
      if (draft instanceof Response) {
        return draft
      }
      return HttpResponse.json(storeAvatar(user.id, id, draft))
    }),
  ),
  http.post<IdParams>(
    '*/api/me/avatars/:id/activate',
    authed<IdParams>(({ params, user }) => {
      const id = Number(params.id)
      const avatars = avatarsOf(user.id)
      if (!avatars.some((avatar) => avatar.id === id)) {
        return problem(404, AVATAR_NOT_FOUND)
      }
      const next = avatars.map((avatar) => ({ ...avatar, active: avatar.id === id }))
      db.avatars.set(user.id, next)
      const activated = next.find((avatar) => avatar.id === id) as Avatar
      return HttpResponse.json({ ...activated, xpAwarded: 0 })
    }),
  ),
  http.delete<IdParams>(
    '*/api/me/avatars/:id',
    authed<IdParams>(({ params, user }) => deleteAvatars(user.id, [Number(params.id)])),
  ),
  http.delete(
    '*/api/me/avatars',
    authed(({ request, user }) => {
      const ids = new URL(request.url).searchParams.getAll('ids').map(Number)
      return deleteAvatars(user.id, ids)
    }),
  ),
]

export const handlers = [
  http.get('*/api/status', () =>
    HttpResponse.json<ServerStatus>({
      name: 'Movies "R" Us (Mock)',
      version: 'mock',
      time: new Date().toISOString(),
    }),
  ),
  ...authHandlers,
  ...userHandlers,
  ...catalogHandlers,
  ...entryHandlers,
  ...groupHandlers,
  ...gamificationHandlers,
  ...discoveryHandlers,
  ...adminHandlers,
]
