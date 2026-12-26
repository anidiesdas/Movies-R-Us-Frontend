import { http, HttpResponse } from 'msw'

import type {
  Badge,
  CommentPage,
  Entry,
  Friend,
  Friends,
  FriendshipState,
  ProfileComment,
  ProfileGenre,
  Progress,
  User,
  UserProfile,
} from '@/api/types'

import { db, MOCK_MOVIES } from './data'
import { body, problem } from './http'
import { authed } from './session'

/** Wie `ProfileService` im Backend: Anzahlen der Vorschau auf der Profilseite */
const RECENT_ACTIVITY = 5
const WATCHLIST_PREVIEW = 6
const TOP_GENRES = 5
const BADGE_PREVIEW = 6
const FRIEND_PREVIEW = 6
const COMMENT_PAGE_SIZE = 20
const MAX_COMMENT_LENGTH = 500
const TIME_ZONE = 'Europe/Berlin'

const PROFILE_NOT_FOUND = 'Diese Person gibt es nicht.'

type UsernameParams = { username: string }
type CommentParams = { username: string; id: string }
type FriendParams = { userId: string }

/** Teile des Gamification-Mocks, die die Profilseite braucht */
export interface SocialDependencies {
  progressOf: (userId: number) => Progress
  badgesOf: (userId: number) => Badge[]
}

function findUser(name: string): User | undefined {
  const username = name.trim().replace(/^@/, '').toLowerCase()
  return db.accounts.find((account) => account.user.username === username)?.user
}

function userById(id: number): User | undefined {
  return db.accounts.find((account) => account.user.id === id)?.user
}

function pairOf(first: number, second: number) {
  return db.friendships.find(
    (friendship) =>
      (friendship.requesterId === first && friendship.addresseeId === second) ||
      (friendship.requesterId === second && friendship.addresseeId === first),
  )
}

function relation(viewerId: number, userId: number): FriendshipState {
  if (viewerId === userId) {
    return 'SELF'
  }
  const pair = pairOf(viewerId, userId)
  if (!pair) {
    return 'NONE'
  }
  if (pair.state === 'ACCEPTED') {
    return 'FRIENDS'
  }
  return pair.requesterId === viewerId ? 'REQUEST_SENT' : 'REQUEST_RECEIVED'
}

function avatarOf(userId: number) {
  const avatar = db.avatars.get(userId)
  return avatar ? { ...avatar, xpAwarded: 0 } : null
}

function toFriend(userId: number, since: string): Friend | null {
  const user = userById(userId)
  return user ? { id: user.id, username: user.username, avatar: avatarOf(user.id), since } : null
}

/** Freunde und Anfragen einer Person, zuletzt gewonnene bzw. neueste zuerst */
function friendsOf(userId: number): Friends {
  const mine = db.friendships
    .filter((friendship) => friendship.requesterId === userId || friendship.addresseeId === userId)
    .sort((a, b) => (b.acceptedAt ?? b.createdAt).localeCompare(a.acceptedAt ?? a.createdAt))
  const other = (friendship: (typeof mine)[number]) =>
    friendship.requesterId === userId ? friendship.addresseeId : friendship.requesterId
  const pick = (list: typeof mine) =>
    list
      .map((friendship) =>
        toFriend(other(friendship), friendship.acceptedAt ?? friendship.createdAt),
      )
      .filter((friend): friend is Friend => friend !== null)
  return {
    friends: pick(mine.filter((friendship) => friendship.state === 'ACCEPTED')),
    incoming: pick(
      mine.filter(
        (friendship) => friendship.state === 'PENDING' && friendship.addresseeId === userId,
      ),
    ),
    outgoing: pick(
      mine.filter(
        (friendship) => friendship.state === 'PENDING' && friendship.requesterId === userId,
      ),
    ),
  }
}

function watchedDay(entry: Entry): string {
  return (
    entry.watchedOn ??
    new Date(entry.createdAt).toLocaleDateString('sv-SE', { timeZone: TIME_ZONE })
  )
}

/** Neueste zuerst wie die Filmliste im Backend: Gesehen-Datum oder Eintragsdatum, dann Eintrag */
function newestFirst(a: Entry, b: Entry): number {
  return (
    (b.watchedOn ?? b.createdAt).localeCompare(a.watchedOn ?? a.createdAt) ||
    b.createdAt.localeCompare(a.createdAt)
  )
}

/** Durchschnitt auf zwei Stellen wie im Backend; ohne Bewertung `null` */
function average(entries: Entry[]): number | null {
  const ratings = entries.map((entry) => entry.rating).filter((rating) => rating !== null)
  if (ratings.length === 0) {
    return null
  }
  return Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 100) / 100
}

function topGenres(watched: Entry[]): ProfileGenre[] {
  const byGenre = new Map<number, { name: string; entries: Entry[] }>()
  for (const entry of watched) {
    const movie = MOCK_MOVIES.find((candidate) => candidate.tmdbId === entry.tmdbId)
    for (const genre of movie?.genres ?? []) {
      const known = byGenre.get(genre.id) ?? { name: genre.name, entries: [] }
      known.entries.push(entry)
      byGenre.set(genre.id, known)
    }
  }
  return [...byGenre.entries()]
    .sort(([idA, a], [idB, b]) => b.entries.length - a.entries.length || idA - idB)
    .slice(0, TOP_GENRES)
    .map(([tmdbId, genre]) => ({
      tmdbId,
      name: genre.name,
      count: genre.entries.length,
      averageRating: average(genre.entries),
    }))
}

function profileOf(viewer: User, user: User, deps: SocialDependencies): UserProfile {
  const entries = db.entries.get(user.id) ?? []
  const watched = entries.filter((entry) => entry.status === 'WATCHED').sort(newestFirst)
  const watchlist = entries.filter((entry) => entry.status === 'WATCHLIST').sort(newestFirst)
  const year = new Date().toLocaleDateString('sv-SE', { timeZone: TIME_ZONE }).slice(0, 4)
  const badges = deps
    .badgesOf(user.id)
    .filter((badge) => badge.earned && badge.earnedAt !== null)
    .sort((a, b) => (b.earnedAt ?? '').localeCompare(a.earnedAt ?? ''))
    .map((badge) => ({
      key: badge.key,
      category: badge.category,
      nameDe: badge.nameDe,
      nameEn: badge.nameEn,
      earnedAt: badge.earnedAt ?? '',
    }))
  const friends = friendsOf(user.id).friends
  return {
    id: user.id,
    username: user.username,
    bio: user.bio,
    createdAt: user.createdAt,
    avatar: avatarOf(user.id),
    progress: deps.progressOf(user.id),
    friendship: relation(viewer.id, user.id),
    counts: {
      watched: watched.length,
      watchlist: watchlist.length,
      rated: watched.filter((entry) => entry.rating !== null).length,
      badges: badges.length,
      friends: friends.length,
      comments: db.comments.filter((comment) => comment.profileUserId === user.id).length,
    },
    stats: {
      watchedThisYear: watched.filter((entry) => watchedDay(entry).startsWith(year)).length,
      averageRating: average(watched),
      minutesWatched: watched.reduce((sum, entry) => {
        const runtime = MOCK_MOVIES.find((movie) => movie.tmdbId === entry.tmdbId)?.runtime ?? 0
        return sum + runtime * (1 + entry.rewatchCount)
      }, 0),
      rewatches: watched.reduce((sum, entry) => sum + entry.rewatchCount, 0),
    },
    topGenres: topGenres(watched),
    recentActivity: watched.slice(0, RECENT_ACTIVITY).map((entry) => ({
      movie: entry.movie,
      tmdbId: entry.tmdbId,
      rating: entry.rating,
      watchedOn: entry.watchedOn,
      rewatchCount: entry.rewatchCount,
    })),
    watchlist: watchlist
      .slice(0, WATCHLIST_PREVIEW)
      .map((entry) => entry.movie)
      .filter((movie) => movie !== null),
    badges: badges.slice(0, BADGE_PREVIEW),
    friends: friends.slice(0, FRIEND_PREVIEW),
  }
}

function commentsOf(viewer: User, profileUser: User, page: number): CommentPage {
  const all = db.comments
    .filter((comment) => comment.profileUserId === profileUser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
  const items: ProfileComment[] = all
    .slice(page * COMMENT_PAGE_SIZE, (page + 1) * COMMENT_PAGE_SIZE)
    .map((comment) => {
      const author = userById(comment.authorId)
      return {
        id: comment.id,
        authorId: comment.authorId,
        authorUsername: author?.username ?? '',
        authorAvatar: avatarOf(comment.authorId),
        body: comment.body,
        createdAt: comment.createdAt,
        deletable: viewer.id === comment.authorId || viewer.id === profileUser.id,
      }
    })
  return { items, page, size: COMMENT_PAGE_SIZE, total: all.length }
}

/** Profil, Freunde und Kommentare wie das Modul `social` im Backend */
export function createSocialHandlers(deps: SocialDependencies) {
  return [
    http.get<UsernameParams>(
      '*/api/users/:username/profile',
      authed<UsernameParams>(({ params, user }) => {
        const profileUser = findUser(params.username)
        return profileUser
          ? HttpResponse.json(profileOf(user, profileUser, deps))
          : problem(404, PROFILE_NOT_FOUND)
      }),
    ),
    http.get<UsernameParams>(
      '*/api/users/:username/comments',
      authed<UsernameParams>(({ request, params, user }) => {
        const profileUser = findUser(params.username)
        const page = Number(new URL(request.url).searchParams.get('page') ?? '0')
        if (!profileUser) {
          return problem(404, PROFILE_NOT_FOUND)
        }
        return page < 0
          ? problem(400, 'Die Seite darf nicht negativ sein.')
          : HttpResponse.json(commentsOf(user, profileUser, page))
      }),
    ),
    http.post<UsernameParams>(
      '*/api/users/:username/comments',
      authed<UsernameParams>(async ({ request, params, user }) => {
        const profileUser = findUser(params.username)
        if (!profileUser) {
          return problem(404, PROFILE_NOT_FOUND)
        }
        const text = ((await body<{ body: string }>(request)).body ?? '').trim()
        if (text.length === 0 || text.length > MAX_COMMENT_LENGTH) {
          return problem(400, 'Bitte prüfe deine Eingaben.', [
            { field: 'body', message: 'Ein Kommentar hat 1 bis 500 Zeichen.' },
          ])
        }
        if (!['SELF', 'FRIENDS'].includes(relation(user.id, profileUser.id))) {
          return problem(403, 'Nur Freunde können auf diesem Profil kommentieren.')
        }
        const comment = {
          id: db.nextId++,
          profileUserId: profileUser.id,
          authorId: user.id,
          body: text,
          createdAt: new Date().toISOString(),
        }
        db.comments.push(comment)
        const created = commentsOf(user, profileUser, 0).items.find(
          (item) => item.id === comment.id,
        )
        return HttpResponse.json(created, { status: 201 })
      }),
    ),
    http.delete<CommentParams>(
      '*/api/users/:username/comments/:id',
      authed<CommentParams>(({ params, user }) => {
        const profileUser = findUser(params.username)
        const comment = db.comments.find(
          (candidate) =>
            candidate.id === Number(params.id) && candidate.profileUserId === profileUser?.id,
        )
        if (!profileUser || !comment) {
          return problem(404, 'Diesen Kommentar gibt es nicht.')
        }
        if (comment.authorId !== user.id && profileUser.id !== user.id) {
          return problem(
            403,
            'Du kannst nur eigene Kommentare und Kommentare auf deinem Profil löschen.',
          )
        }
        db.comments = db.comments.filter((candidate) => candidate !== comment)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
    http.get(
      '*/api/me/friends',
      authed(({ user }) => HttpResponse.json(friendsOf(user.id))),
    ),
    http.post(
      '*/api/me/friends',
      authed(async ({ request, user }) => {
        const name = (await body<{ username: string }>(request)).username ?? ''
        if (!name.trim()) {
          return problem(400, 'Bitte prüfe deine Eingaben.', [
            { field: 'username', message: 'Bitte gib einen Nutzernamen ein.' },
          ])
        }
        const other = findUser(name)
        if (!other) {
          return problem(404, PROFILE_NOT_FOUND)
        }
        if (other.id === user.id) {
          return problem(400, 'Du kannst dich nicht selbst als Freund hinzufügen.')
        }
        const pair = pairOf(user.id, other.id)
        if (pair?.state === 'ACCEPTED') {
          return problem(409, 'Ihr seid schon befreundet.')
        }
        if (pair?.requesterId === user.id) {
          return problem(409, 'Deine Anfrage ist schon unterwegs.')
        }
        if (pair) {
          pair.state = 'ACCEPTED'
          pair.acceptedAt = new Date().toISOString()
          return HttpResponse.json({ userId: other.id, state: 'FRIENDS' })
        }
        db.friendships.push({
          requesterId: user.id,
          addresseeId: other.id,
          state: 'PENDING',
          acceptedAt: null,
          createdAt: new Date().toISOString(),
        })
        return HttpResponse.json({ userId: other.id, state: 'REQUEST_SENT' })
      }),
    ),
    http.delete<FriendParams>(
      '*/api/me/friends/:userId',
      authed<FriendParams>(({ params, user }) => {
        const pair = pairOf(user.id, Number(params.userId))
        if (!pair) {
          return problem(404, 'Diese Freundschaft gibt es nicht.')
        }
        db.friendships = db.friendships.filter((candidate) => candidate !== pair)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ]
}
