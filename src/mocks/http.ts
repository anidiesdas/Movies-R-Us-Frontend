import { HttpResponse } from 'msw'

import type { ErrorResponse } from '@/api/errors'

/** Fehler im Format des Backends (KONVENTIONEN.md, Abschnitt 4) */
export function problem(status: number, message: string, fields?: ErrorResponse['fields']) {
  return HttpResponse.json<ErrorResponse>(
    { status, error: String(status), message, path: '', ...(fields ? { fields } : {}) },
    { status },
  )
}

/** JSON-Körper einer Anfrage; fehlt er oder ist er kaputt, ein leeres Objekt */
export async function body<T>(request: Request): Promise<Partial<T>> {
  try {
    return (await request.json()) as Partial<T>
  } catch {
    return {}
  }
}
