import type { User } from '@/api/types'

import { db } from './data'
import { problem } from './http'

/** Zugriffstokens der Mocks haben die Form `mock-access-<userId>` */
export const ACCESS_PREFIX = 'mock-access-'

export const unauthorized = () => problem(401, 'Bitte melde dich an.')

/** Angemeldete Person aus dem Token der Anfrage */
export function currentUser(request: Request): User | null {
  const header = request.headers.get('Authorization') ?? ''
  const id = Number(header.replace(`Bearer ${ACCESS_PREFIX}`, ''))
  return db.accounts.find((account) => account.user.id === id)?.user ?? null
}

/** Antwort nur für Angemeldete; sonst 401 wie das Backend */
export function authed<P>(
  resolver: (info: { request: Request; params: P; user: User }) => Response | Promise<Response>,
) {
  return ({ request, params }: { request: Request; params: P }) => {
    const user = currentUser(request)
    return user ? resolver({ request, params, user }) : unauthorized()
  }
}
