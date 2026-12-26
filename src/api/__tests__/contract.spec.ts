import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { AvatarDraft } from '@/composables/useAvatar'
import { handlers } from '@/mocks/handlers'

import * as adminApi from '../admin'
import * as authApi from '../auth'
import * as catalogApi from '../catalog'
import type { ApiClient } from '../client'
import * as discoveryApi from '../discovery'
import * as entryApi from '../entry'
import * as gamificationApi from '../gamification'
import * as groupApi from '../group'
import * as socialApi from '../social'
import * as statusApi from '../status'
import type { CosmeticCategory, MovieListType } from '../types'
import * as userApi from '../user'

/**
 * Vertrag zwischen Frontend, Mocks und Backend (Testart „Technik“, docs/teststrategie.md):
 * Jede Funktion in `src/api/` ruft einen Endpunkt auf, den `src/api/schema.d.ts` (erzeugt aus
 * `/q/openapi` des Backends) mit derselben Methode kennt, nur mit Query-Parametern, die das Backend
 * dort erwartet, und für den es einen Mock-Handler gibt.
 */

/** Platzhalter für Pfadparameter; im Pfad werden sie zu `{}` */
const ID = 4242
const KEY = 'platzhalter'

interface Call {
  method: string
  url: string
  params: Record<string, unknown>
}

/** Nimmt Aufrufe auf, statt sie zu senden */
function recordingClient(calls: Call[]): ApiClient {
  const record =
    (method: string, withBody: boolean) =>
    (url: string, ...rest: unknown[]) => {
      const config = (withBody ? rest[1] : rest[0]) as
        { params?: Record<string, unknown> } | undefined
      calls.push({ method, url, params: config?.params ?? {} })
      return Promise.resolve({ data: {}, status: 200, headers: {} })
    }
  return {
    get: record('GET', false),
    delete: record('DELETE', false),
    post: record('POST', true),
    put: record('PUT', true),
    patch: record('PATCH', true),
  } as unknown as ApiClient
}

type Invoke = (client: ApiClient) => Promise<unknown>

const draft = {} as AvatarDraft
const list = KEY as MovieListType
const category = 'HAIR' as CosmeticCategory
const file = new Blob(['x'], { type: 'image/png' })

/** Jede exportierte Funktion jedes API-Moduls mit allen optionalen Parametern */
const CALLS: Record<string, Record<string, Invoke>> = {
  admin: {
    login: (c) => adminApi.login(c, { email: 'a@example.org', password: 'x' }),
    fetchMilestones: (c) => adminApi.fetchMilestones(c, 't'),
    createMilestone: (c) => adminApi.createMilestone(c, 't', {} as never),
    updateMilestone: (c) => adminApi.updateMilestone(c, 't', KEY, {} as never),
    deleteMilestone: (c) => adminApi.deleteMilestone(c, 't', KEY),
    reorderMilestones: (c) => adminApi.reorderMilestones(c, 't', [KEY]),
    fetchCosmetics: (c) => adminApi.fetchCosmetics(c, 't'),
    createCosmetic: (c) => adminApi.createCosmetic(c, 't', {} as never),
    updateCosmetic: (c) => adminApi.updateCosmetic(c, 't', KEY, {} as never),
    reorderCosmetics: (c) => adminApi.reorderCosmetics(c, 't', category, [KEY]),
    uploadCosmeticImage: (c) => adminApi.uploadCosmeticImage(c, 't', KEY, file),
    deleteCosmeticImage: (c) => adminApi.deleteCosmeticImage(c, 't', KEY),
  },
  auth: {
    register: (c) => authApi.register(c, { email: 'a', password: 'b', username: 'c' }),
    login: (c) => authApi.login(c, { email: 'a', password: 'b' }),
    refresh: (c) => authApi.refresh(c, 'token'),
    logout: (c) => authApi.logout(c, 'token', true),
  },
  catalog: {
    searchMovies: (c) => catalogApi.searchMovies(c, 'inter', 1),
    searchPeople: (c) => catalogApi.searchPeople(c, 'nolan', 1),
    fetchMovieList: (c) => catalogApi.fetchMovieList(c, list),
    fetchMovie: (c) => catalogApi.fetchMovie(c, ID),
    fetchProviders: (c) => catalogApi.fetchProviders(c, ID, 'DE'),
    fetchCollection: (c) => catalogApi.fetchCollection(c, ID),
    fetchProviderCatalog: (c) => catalogApi.fetchProviderCatalog(c, 'DE'),
  },
  discovery: {
    fetchTasteProfile: (c) => discoveryApi.fetchTasteProfile(c),
  },
  entry: {
    fetchEntries: (c) =>
      entryApi.fetchEntries(c, { status: 'WATCHED', tmdbId: 1, page: 0, size: 20 }),
    createEntry: (c) => entryApi.createEntry(c, { tmdbId: 1, status: 'WATCHLIST' } as never),
    updateEntry: (c) => entryApi.updateEntry(c, ID, {} as never),
    deleteEntry: (c) => entryApi.deleteEntry(c, ID),
    rewatchEntry: (c) => entryApi.rewatchEntry(c, ID, {} as never),
  },
  gamification: {
    fetchProgress: (c) => gamificationApi.fetchProgress(c),
    fetchBadges: (c) => gamificationApi.fetchBadges(c),
    fetchAvatar: (c) => gamificationApi.fetchAvatar(c),
    saveAvatar: (c) => gamificationApi.saveAvatar(c, draft),
    fetchLooks: (c) => gamificationApi.fetchLooks(c),
    createLook: (c) => gamificationApi.createLook(c, {} as never),
    deleteLook: (c) => gamificationApi.deleteLook(c, ID),
    fetchCosmetics: (c) => gamificationApi.fetchCosmetics(c),
  },
  group: {
    fetchGroups: (c) => groupApi.fetchGroups(c),
    fetchGroup: (c) => groupApi.fetchGroup(c, ID),
    createGroup: (c) => groupApi.createGroup(c, 'Sonntagskino'),
    joinGroup: (c) => groupApi.joinGroup(c, 'ABCDEFGH'),
    removeMember: (c) => groupApi.removeMember(c, ID, ID),
    updateSettings: (c) => groupApi.updateSettings(c, ID, 'ALL_MOVIES'),
    fetchGroupMovies: (c) => groupApi.fetchGroupMovies(c, ID),
    addGroupMovie: (c) => groupApi.addGroupMovie(c, ID, 1),
    removeGroupMovie: (c) => groupApi.removeGroupMovie(c, ID, ID),
  },
  social: {
    fetchUserProfile: (c) => socialApi.fetchUserProfile(c, KEY),
    fetchComments: (c) => socialApi.fetchComments(c, KEY, 1),
    createComment: (c) => socialApi.createComment(c, KEY, 'Hallo'),
    deleteComment: (c) => socialApi.deleteComment(c, KEY, ID),
    fetchFriends: (c) => socialApi.fetchFriends(c),
    requestFriend: (c) => socialApi.requestFriend(c, 'nora.films'),
    removeFriend: (c) => socialApi.removeFriend(c, ID),
  },
  status: {
    fetchStatus: (c) => statusApi.fetchStatus(c),
  },
  user: {
    fetchProfile: (c) => userApi.fetchProfile(c),
    updateProfile: (c) => userApi.updateProfile(c, {} as never),
    changePassword: (c) => userApi.changePassword(c, {} as never),
    deleteAccount: (c) => userApi.deleteAccount(c, 'x'),
    checkUsername: (c) => userApi.checkUsername(c, 'ani'),
    searchUsers: (c) => userApi.searchUsers(c, 'ani'),
  },
}

const MODULES: Record<string, Record<string, unknown>> = {
  admin: adminApi,
  auth: authApi,
  catalog: catalogApi,
  discovery: discoveryApi,
  entry: entryApi,
  gamification: gamificationApi,
  group: groupApi,
  social: socialApi,
  status: statusApi,
  user: userApi,
}

/** `/movies/4242/providers` → `/api/movies/{}/providers` */
function normalizeCall(url: string): string {
  return `/api${url}`
    .split('/')
    .map((segment) => (segment === String(ID) || segment === KEY ? '{}' : segment))
    .join('/')
}

interface Operation {
  query: Set<string>
}

/** Liest Pfade, Methoden und Query-Parameter aus der von openapi-typescript erzeugten Datei */
function readSchema(): Map<string, Map<string, Operation>> {
  const source = readFileSync(resolve(process.cwd(), 'src/api/schema.d.ts'), 'utf8')
  const lines = source.slice(0, source.indexOf('\nexport type webhooks')).split('\n')
  const paths = new Map<string, Map<string, Operation>>()
  let methods: Map<string, Operation> | null = null
  let operation: Operation | null = null
  let inQuery = false
  for (const line of lines) {
    const path = /^ {2}'(\/api[^']*)': \{$/.exec(line)
    if (path?.[1]) {
      methods = new Map()
      paths.set(path[1].replace(/\{[^}]+\}/g, '{}'), methods)
      operation = null
      continue
    }
    const method = /^ {4}(get|put|post|delete|patch): \{$/.exec(line)
    if (method?.[1] && methods) {
      operation = { query: new Set() }
      methods.set(method[1].toUpperCase(), operation)
      continue
    }
    if (operation && /^ {8}query\??: \{$/.test(line)) {
      inQuery = true
      continue
    }
    if (inQuery && /^ {8}\}$/.test(line)) {
      inQuery = false
      continue
    }
    const parameter = /^ {10}'?([\w-]+)'?\??:/.exec(line)
    if (inQuery && operation && parameter?.[1]) {
      operation.query.add(parameter[1])
    }
  }
  return paths
}

/** `*\/api/movies/:tmdbId` → `/api/movies/{}` */
function mockRoutes(): Set<string> {
  return new Set(
    handlers.map((handler) => {
      const { method, path } = handler.info as { method: string; path: string }
      return `${method} ${path.replace(/^\*/, '').replace(/:\w+/g, '{}')}`
    }),
  )
}

async function recordAll(): Promise<{ name: string; call: Call }[]> {
  const recorded: { name: string; call: Call }[] = []
  for (const [module, calls] of Object.entries(CALLS)) {
    for (const [name, invoke] of Object.entries(calls)) {
      const sink: Call[] = []
      await invoke(recordingClient(sink))
      for (const call of sink) {
        recorded.push({ name: `${module}.${name}`, call })
      }
    }
  }
  return recorded
}

describe('Vertrag zwischen API-Schicht, Mocks und Backend', () => {
  it('liest Pfade, Methoden und Query-Parameter aus schema.d.ts', () => {
    const schema = readSchema()

    expect(schema.size).toBeGreaterThan(40)
    expect([...(schema.get('/api/movies/search')?.get('GET')?.query ?? [])].sort()).toEqual([
      'page',
      'q',
    ])
    expect(schema.get('/api/me/entries/{}')?.has('PUT')).toBe(true)
    expect(schema.get('/api/me/entries/{}')?.has('POST')).toBe(false)
    expect(mockRoutes().has('GET /api/movies/{}')).toBe(true)
  })

  it('kennt jede exportierte Funktion der API-Module', () => {
    const exported = Object.fromEntries(
      Object.entries(MODULES).map(([module, exports]) => [
        module,
        Object.entries(exports)
          .filter(([, value]) => typeof value === 'function')
          .map(([name]) => name)
          .sort(),
      ]),
    )
    const tested = Object.fromEntries(
      Object.entries(CALLS).map(([module, calls]) => [module, Object.keys(calls).sort()]),
    )

    expect(exported).toEqual(tested)
  })

  it('ruft je Funktion genau einen Endpunkt auf', async () => {
    const recorded = await recordAll()
    const names = recorded.map((entry) => entry.name)

    expect(new Set(names).size).toBe(names.length)
    expect(names).toHaveLength(
      Object.values(CALLS).reduce((sum, calls) => sum + Object.keys(calls).length, 0),
    )
  })

  it('ruft nur Endpunkte auf, die das Backend laut OpenAPI mit dieser Methode anbietet', async () => {
    const schema = readSchema()
    const missing = (await recordAll())
      .map(({ name, call }) => ({ name, method: call.method, path: normalizeCall(call.url) }))
      .filter(({ method, path }) => !schema.get(path)?.has(method))
      .map(({ name, method, path }) => `${name}: ${method} ${path}`)

    expect(missing).toEqual([])
  })

  it('schickt nur Query-Parameter, die das Backend erwartet', async () => {
    const schema = readSchema()
    const unknown = (await recordAll()).flatMap(({ name, call }) => {
      const expected = schema.get(normalizeCall(call.url))?.get(call.method)?.query ?? new Set()
      return Object.keys(call.params)
        .filter((parameter) => !expected.has(parameter))
        .map((parameter) => `${name}: ${parameter}`)
    })

    expect(unknown).toEqual([])
  })

  it('hat für jeden Endpunkt einen Mock-Handler', async () => {
    const routes = mockRoutes()
    const missing = (await recordAll())
      .map(({ name, call }) => ({ name, route: `${call.method} ${normalizeCall(call.url)}` }))
      .filter(({ route }) => !routes.has(route))
      .map(({ name, route }) => `${name}: ${route}`)

    expect(missing).toEqual([])
  })
})
