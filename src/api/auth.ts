import type { ApiClient } from './client'
import type { AuthTokens, LoginRequest, RegisterRequest } from './types'

export async function register(client: ApiClient, request: RegisterRequest): Promise<AuthTokens> {
  const response = await client.post<AuthTokens>('/auth/register', request)
  return response.data
}

export async function login(client: ApiClient, request: LoginRequest): Promise<AuthTokens> {
  const response = await client.post<AuthTokens>('/auth/login', request)
  return response.data
}

export async function refresh(client: ApiClient, refreshToken: string): Promise<AuthTokens> {
  const response = await client.post<AuthTokens>('/auth/refresh', { refreshToken })
  return response.data
}

export async function logout(
  client: ApiClient,
  refreshToken: string,
  allDevices = false,
): Promise<void> {
  await client.post('/auth/logout', { refreshToken }, { params: { all: allDevices } })
}
