import { deviceOf, DEVICES } from './devices'
import type { FeedbackLight, FeedbackTarget } from './protocol'
import { texts } from './texts'

export type FeedbackKind = keyof typeof texts.kinds

export interface FeedbackComment {
  id: string
  /** Fortlaufende Nummer, steht auf der Nadel */
  number: number
  kind: FeedbackKind
  text: string
  status: 'open' | 'done'
  createdAt: string
  /** Zeitpunkt, zu dem der Kommentar an Claude ging; `null`: noch nicht gesendet */
  sentAt: string | null
  /** Ampel, die Claude nach dem Senden setzt; `null`: noch nicht gesendet */
  light: FeedbackLight | null
  /** ID der Person bei claude.ai; ihr Name wird erst beim Anzeigen aufgelöst */
  authorId: string | null
  /** Selbst eingetragener Name, falls claude.ai keinen liefert */
  authorName: string
  target: FeedbackTarget
}

/** Höchstlänge einer Nachricht an Claude (4 KiB); der Rest steht in der Datenbank */
const MAX_MESSAGE_BYTES = 3800

/** Gespeicherte Daten prüfen: Unvollständige Einträge zeigt die Liste nicht */
export function toComment(id: string, data: unknown): FeedbackComment | null {
  const value = data as Partial<FeedbackComment> | undefined
  if (typeof value?.text !== 'string' || typeof value.target?.selector !== 'string') {
    return null
  }
  return {
    id,
    number: value.number ?? 0,
    kind: value.kind && value.kind in texts.kinds ? value.kind : 'change',
    text: value.text,
    status: value.status === 'done' ? 'done' : 'open',
    createdAt: value.createdAt ?? '',
    sentAt: value.sentAt ?? null,
    light: value.light && value.light in texts.lights ? value.light : null,
    authorId: value.authorId ?? null,
    authorName: value.authorName ?? '',
    target: value.target,
  }
}

export function nextNumber(comments: FeedbackComment[]): number {
  return Math.max(0, ...comments.map((comment) => comment.number)) + 1
}

/** Ein Kommentar als Text, mit allem, was man zum Finden der Stelle braucht */
export function toText({ number, kind, text, target }: FeedbackComment): string {
  const place = [
    target.route,
    target.components.join(' < '),
    `${DEVICES[deviceOf(target)].name} ${String(target.viewport.width)} px`,
    target.theme,
  ].filter(Boolean)
  return `#${String(number)} [${texts.kinds[kind]}] ${text}\n   ${target.label} (${place.join(', ')})\n   ${target.selector}`
}

/** Alle Kommentare als JSON-Datei, mit Namen statt IDs */
export function toJson(
  comments: FeedbackComment[],
  authorOf: (comment: FeedbackComment) => string,
): string {
  const entries = comments.map((comment) => ({
    ...comment,
    authorId: undefined,
    authorName: undefined,
    author: authorOf(comment),
  }))
  return JSON.stringify(entries, null, 2)
}

/** Nachricht an Claude; passt nicht alles hinein, nennt sie nur die Anzahl der übrigen */
export function toMessage(comments: FeedbackComment[]): string {
  const size = (value: string) => new TextEncoder().encode(value).length
  let message = texts.message(comments.length)
  let left = 0
  for (const comment of comments) {
    const next = `${message}\n\n${toText(comment)}`
    if (size(next) <= MAX_MESSAGE_BYTES) {
      message = next
    } else {
      left += 1
    }
  }
  return left > 0 ? `${message}\n\n… ${String(left)} weitere` : message
}
