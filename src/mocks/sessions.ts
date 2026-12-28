/**
 * Refresh-Tokens der Mocks nach den Regeln des Backends (`TokenService`): Jede Erneuerung ersetzt
 * das Token. Ein schon ersetztes Token wird 30 Sekunden lang still abgelehnt (zwei Tabs erneuern
 * gleichzeitig); danach gilt es als gestohlen, und alle Sitzungen der Person enden.
 *
 * Die Liste liegt im `localStorage`, weil Mock Service Worker die Handler in jedem Tab getrennt
 * ausführt. Nur so sehen zwei Tabs im selben Browser dieselben Sitzungen wie beim echten Backend.
 */

const STORAGE_KEY = 'moviesrus.mock.refreshTokens'
const TOKEN_PREFIX = 'mock-refresh-'
/** Wie `moviesrus.auth.refresh-reuse-grace-seconds` im Backend */
export const REUSE_GRACE_MS = 30_000

interface MockSession {
  userId: number
  /** Zeitpunkt der Erneuerung, ab dem das Token ersetzt ist */
  replacedAt: number | null
  revoked: boolean
}

type SessionTable = Record<string, MockSession>

function load(): SessionTable {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as SessionTable
  } catch {
    return {}
  }
}

function save(table: SessionTable): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(table))
}

function revokeAll(table: SessionTable, userId: number): void {
  for (const session of Object.values(table)) {
    if (session.userId === userId) {
      session.revoked = true
    }
  }
}

/** Stellt ein neues Refresh-Token aus, z. B. bei Login, Registrierung oder Erneuerung */
export function issueRefreshToken(userId: number): string {
  const table = load()
  const token = `${TOKEN_PREFIX}${String(userId)}-${crypto.randomUUID()}`
  table[token] = { userId, replacedAt: null, revoked: false }
  save(table)
  return token
}

/**
 * Löst ein Refresh-Token für eine Erneuerung ein. Liefert die User-ID, wenn das Token gültig war;
 * es ist danach ersetzt. Ein ersetztes Token nach Ablauf der Kulanz beendet alle Sitzungen.
 */
export function redeemRefreshToken(token: string): number | null {
  const table = load()
  const session = table[token]
  if (!session || session.revoked) {
    return null
  }
  if (session.replacedAt !== null) {
    if (Date.now() - session.replacedAt > REUSE_GRACE_MS) {
      revokeAll(table, session.userId)
      save(table)
    }
    return null
  }
  session.replacedAt = Date.now()
  save(table)
  return session.userId
}

/** Abmelden: das eine Token oder alle Sitzungen der Person */
export function revokeRefreshToken(token: string, allDevices: boolean): void {
  const table = load()
  const session = table[token]
  if (!session) {
    return
  }
  if (allDevices) {
    revokeAll(table, session.userId)
  } else {
    session.revoked = true
  }
  save(table)
}

/** Passwortwechsel und Konto löschen beenden alle Sitzungen */
export function revokeAllRefreshTokens(userId: number): void {
  const table = load()
  revokeAll(table, userId)
  save(table)
}

/** Ob die Person noch eine gültige Sitzung hat; für Tests */
export function isActiveRefreshToken(token: string): boolean {
  const session = load()[token]
  return session !== undefined && !session.revoked && session.replacedAt === null
}
