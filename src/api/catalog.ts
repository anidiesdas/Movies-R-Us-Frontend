import type { ApiClient } from './client'
import type {
  Collection,
  MovieDetail,
  MovieListType,
  MovieSummary,
  Page,
  PersonSummary,
  Provider,
  Providers,
} from './types'

export async function searchMovies(
  client: ApiClient,
  query: string,
  page = 0,
): Promise<Page<MovieSummary>> {
  const response = await client.get<Page<MovieSummary>>('/movies/search', {
    params: { q: query, page },
  })
  return response.data
}

/** Personen bei TMDB suchen (Schauspiel, Regie …); öffentlich wie die Filmsuche */
export async function searchPeople(
  client: ApiClient,
  query: string,
  page = 0,
): Promise<Page<PersonSummary>> {
  const response = await client.get<Page<PersonSummary>>('/people/search', {
    params: { q: query, page },
  })
  return response.data
}

export async function fetchMovieList(
  client: ApiClient,
  list: MovieListType,
): Promise<MovieSummary[]> {
  const response = await client.get<MovieSummary[]>(`/movies/lists/${list}`)
  return response.data
}

export async function fetchMovie(client: ApiClient, tmdbId: number): Promise<MovieDetail> {
  const response = await client.get<MovieDetail>(`/movies/${String(tmdbId)}`)
  return response.data
}

export async function fetchProviders(
  client: ApiClient,
  tmdbId: number,
  country?: string,
): Promise<Providers> {
  const response = await client.get<Providers>(`/movies/${String(tmdbId)}/providers`, {
    params: country ? { country } : {},
  })
  return response.data
}

export async function fetchCollection(client: ApiClient, id: number): Promise<Collection> {
  const response = await client.get<Collection>(`/collections/${String(id)}`)
  return response.data
}

export async function fetchProviderCatalog(
  client: ApiClient,
  country?: string,
): Promise<Provider[]> {
  const response = await client.get<Provider[]>('/providers', {
    params: country ? { country } : {},
  })
  return response.data
}
