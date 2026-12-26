import type { ApiClient } from './client'
import type { CommentPage, Friends, Friendship, ProfileComment, UserProfile } from './types'

/** Pfad einer Person; der Nutzername steht ohne `@` und kodiert in der Adresse */
function userPath(username: string): string {
  return `/users/${encodeURIComponent(username)}`
}

/** Profilseite einer Person; nur angemeldet, unbekannte Namen antworten mit `404` */
export async function fetchUserProfile(client: ApiClient, username: string): Promise<UserProfile> {
  const response = await client.get<UserProfile>(`${userPath(username)}/profile`)
  return response.data
}

/** Kommentare auf einem Profil, neueste zuerst, 20 je Seite */
export async function fetchComments(
  client: ApiClient,
  username: string,
  page = 0,
): Promise<CommentPage> {
  const response = await client.get<CommentPage>(`${userPath(username)}/comments`, {
    params: { page },
  })
  return response.data
}

/** Kommentar schreiben; nur Freunde und die Person selbst, sonst `403` */
export async function createComment(
  client: ApiClient,
  username: string,
  body: string,
): Promise<ProfileComment> {
  const response = await client.post<ProfileComment>(`${userPath(username)}/comments`, { body })
  return response.data
}

export async function deleteComment(
  client: ApiClient,
  username: string,
  commentId: number,
): Promise<void> {
  await client.delete(`${userPath(username)}/comments/${String(commentId)}`)
}

/** Eigene Freunde und offene Anfragen */
export async function fetchFriends(client: ApiClient): Promise<Friends> {
  const response = await client.get<Friends>('/me/friends')
  return response.data
}

/** Fragt eine Person an oder nimmt ihre Anfrage an */
export async function requestFriend(client: ApiClient, username: string): Promise<Friendship> {
  const response = await client.post<Friendship>('/me/friends', { username })
  return response.data
}

/** Beendet eine Freundschaft, lehnt eine Anfrage ab oder zieht die eigene zurück */
export async function removeFriend(client: ApiClient, userId: number): Promise<void> {
  await client.delete(`/me/friends/${String(userId)}`)
}
