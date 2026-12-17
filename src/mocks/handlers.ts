import { http, HttpResponse, type JsonBodyType } from 'msw'

import type { ErrorResponse } from '@/api/errors'
import type { ServerStatus } from '@/api/status'
import type {
  AuthTokens,
  Group,
  GroupMovie,
  MovieDetail,
  Page,
  Providers,
  ScoringMode,
  User,
} from '@/api/types'

import { db, MOCK_COLLECTION, MOCK_MOVIES, MOCK_PROVIDERS, toSummary } from './data'

/**
 * Mock-Handler für alle Endpunkte der Backend-README (VITE_USE_MOCKS=true und Vitest).
 * Pfade beginnen mit Platzhalter und `/api/`: Sie passen zu jedem Host, fangen aber nie das Laden
 * einer Seite wie `/groups` ab. VITE_API_BASE_URL muss dafür auf `/api` enden (Standard).
 * Tokens haben die Form `mock-access-<userId>` bzw. `mock-refresh-<userId>`.
 */

const ACCESS_PREFIX = 'mock-access-'
const REFRESH_PREFIX = 'mock-refresh-'
const MIN_QUERY_LENGTH = 2
const PAGE_SIZE = 20
const INVITE_CODE_LENGTH = 8

function problem(status: number, message: string, fields?: ErrorResponse['fields']) {
  return HttpResponse.json<ErrorResponse>(
    { status, error: String(status), message, path: '', ...(fields ? { fields } : {}) },
    { status },
  )
}

const notFound = () => problem(404, 'Nicht gefunden.')
const unauthorized = () => problem(401, 'Bitte melde dich an.')

function tokensFor(user: User): AuthTokens {
  const inOneHour = new Date(Date.now() + 3_600_000).toISOString()
  return {
    accessToken: `${ACCESS_PREFIX}${String(user.id)}`,
    accessTokenExpiresAt: inOneHour,
    refreshToken: `${REFRESH_PREFIX}${String(user.id)}`,
    refreshTokenExpiresAt: inOneHour,
    user,
  }
}

function currentUser(request: Request): User | null {
  const header = request.headers.get('Authorization') ?? ''
  const id = Number(header.replace(`Bearer ${ACCESS_PREFIX}`, ''))
  return db.accounts.find((account) => account.user.id === id)?.user ?? null
}

async function body<T>(request: Request): Promise<Partial<T>> {
  try {
    return (await request.json()) as Partial<T>
  } catch {
    return {}
  }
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

const authHandlers = [
  http.post('*/api/auth/register', async ({ request }) => {
    const input = await body<{ email: string; password: string; displayName: string }>(request)
    const email = (input.email ?? '').trim().toLowerCase()
    if (db.accounts.some((account) => account.user.email === email)) {
      return problem(409, 'Diese E-Mail ist schon registriert.', [
        { field: 'email', message: 'Diese E-Mail ist schon registriert.' },
      ])
    }
    if ((input.password ?? '').length < 10) {
      return problem(400, 'Bitte prüfe deine Eingaben.', [
        { field: 'password', message: 'Mindestens 10 Zeichen.' },
      ])
    }
    const user: User = {
      id: db.nextId++,
      email,
      displayName: input.displayName ?? '',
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
    const id = Number((input.refreshToken ?? '').replace(REFRESH_PREFIX, ''))
    const account = db.accounts.find((candidate) => candidate.user.id === id)
    return account ? HttpResponse.json(tokensFor(account.user)) : unauthorized()
  }),
  http.post('*/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
]

const userHandlers = [
  http.get(
    '*/api/me',
    authed(({ user }) => HttpResponse.json(user)),
  ),
  http.put(
    '*/api/me',
    authed(async ({ request, user }) => {
      const input = await body<User>(request)
      const name = (input.displayName ?? '').trim()
      if (name.length < 2 || name.length > 30) {
        return problem(400, 'Bitte prüfe deine Eingaben.', [
          { field: 'displayName', message: 'Der Anzeigename braucht 2 bis 30 Zeichen.' },
        ])
      }
      Object.assign(user, {
        displayName: name,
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
      db.groups = db.groups.map((group) => ({
        ...group,
        members: group.members.filter((member) => member.userId !== user.id),
      }))
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]

const catalogHandlers = [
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
  http.get('*/api/movies/lists/:list', () => HttpResponse.json(MOCK_MOVIES.map(toSummary))),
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
  http.get<IdParams>('*/api/collections/:id', ({ params }) =>
    Number(params.id) === MOCK_COLLECTION.id ? HttpResponse.json(MOCK_COLLECTION) : notFound(),
  ),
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
        return problem(404, 'Diesen Einladungscode gibt es nicht.')
      }
      if (!group.members.some((member) => member.userId === user.id)) {
        group.members.push({
          userId: user.id,
          displayName: user.displayName,
          role: 'MEMBER',
          joinedAt: new Date().toISOString(),
        })
      }
      return HttpResponse.json(groupFor(user, group.id))
    }),
  ),
  http.post(
    '*/api/groups',
    authed(async ({ request, user }) => {
      const input = await body<{ name: string }>(request)
      const name = (input.name ?? '').trim()
      if (name.length < 2) {
        return problem(400, 'Bitte prüfe deine Eingaben.', [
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
        members: [{ userId: user.id, displayName: user.displayName, role: 'ADMIN', joinedAt: now }],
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
        addedByName: user.displayName,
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
  ...groupHandlers,
]
