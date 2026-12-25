import type { de } from './de'

/**
 * Form aller Texte: dieselben Schlüssel wie `de`, aber mit beliebigen Zeichenketten statt der
 * deutschen Werte. Jede Sprache muss diese Form vollständig erfüllen; fehlt ein Text, meldet
 * TypeScript das schon beim Bauen.
 */
type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends (...args: infer A) => infer R
      ? (...args: A) => Widen<R>
      : T extends readonly (infer U)[]
        ? readonly Widen<U>[]
        : T extends object
          ? { readonly [K in keyof T]: Widen<T[K]> }
          : T

export type Messages = Widen<typeof de>
