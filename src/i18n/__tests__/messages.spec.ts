import { describe, expect, it } from 'vitest'

import { de } from '../de'
import { en } from '../en'

/**
 * Vollständigkeit der Texte (Testart „Qualität“, docs/teststrategie.md): TypeScript prüft schon die
 * Form, dieser Test zusätzlich die Inhalte, damit keine Sprache leere Texte, deutsche Reste oder
 * Platzhalter hat.
 */

interface Leaf {
  path: string
  value: unknown
}

function leaves(value: unknown, path = ''): Leaf[] {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([key, child]) =>
      leaves(child, path ? `${path}.${key}` : key),
    )
  }
  return [{ path, value }]
}

/** Ruft einen Text mit Beispielwerten auf; gibt `null` zurück, wenn er mit Zahlen nicht geht */
function sample(text: (...args: never[]) => unknown): unknown {
  const args = Array.from({ length: text.length }, () => 2) as never[]
  try {
    return text(...args)
  } catch {
    return null
  }
}

const deLeaves = leaves(de)
const enLeaves = new Map(leaves(en).map((leaf) => [leaf.path, leaf.value]))

/** Wörter, die nur in einem deutschen Text stehen sollten */
const GERMAN_ONLY = /\b(und|nicht|oder|Filme|deine?|Gruppe|Speichern|Abbrechen)\b|[äöüß]/

/** Englische Texte, die deutsche Wörter enthalten dürfen (Eigennamen, Sprachwahl) */
const GERMAN_ALLOWED = new Set(['language.de'])

describe('Texte auf Deutsch und Englisch', () => {
  it('haben dieselben Schlüssel in beiden Sprachen', () => {
    expect([...enLeaves.keys()].sort()).toEqual(deLeaves.map((leaf) => leaf.path).sort())
  })

  it('haben je Schlüssel dieselbe Art: Text, Liste oder Funktion mit gleich vielen Werten', () => {
    const mismatches = deLeaves
      .filter(({ path, value }) => {
        const other = enLeaves.get(path)
        if (typeof value === 'function' && typeof other === 'function') {
          return value.length !== other.length
        }
        return Array.isArray(value) !== Array.isArray(other) || typeof value !== typeof other
      })
      .map((leaf) => leaf.path)

    expect(mismatches).toEqual([])
  })

  it('haben keine leeren Texte', () => {
    const empty = [...deLeaves, ...leaves(en)]
      .filter(({ value }) => typeof value === 'string' && value.trim() === '')
      .map((leaf) => leaf.path)

    expect(empty).toEqual([])
  })

  it('liefern auch als Funktion in beiden Sprachen einen Text', () => {
    const broken = deLeaves
      .filter(({ value }) => typeof value === 'function')
      .filter(({ path, value }) => {
        const german = sample(value as (...args: never[]) => unknown)
        const english = sample(enLeaves.get(path) as (...args: never[]) => unknown)
        // Funktionen, die mit Zahlen nicht gehen (z. B. Regel und Ziel), prüfen ihre Views
        if (german === null || english === null) {
          return (german === null) !== (english === null)
        }
        // Regel und Ziel prüft der eigene Test unten mit allen Regeln
        if (path === 'milestones.text') {
          return false
        }
        return (
          typeof german !== 'string' ||
          typeof english !== 'string' ||
          german.trim() === '' ||
          english.trim() === ''
        )
      })
      .map((leaf) => leaf.path)

    expect(broken).toEqual([])
  })

  it('beschreiben jeden Meilenstein in beiden Sprachen in Einzahl und Mehrzahl', () => {
    const types = Object.keys(de.milestones.types) as (keyof typeof de.milestones.types)[]
    const broken = types.flatMap((type) =>
      [1, 5]
        .filter((target) => {
          const german = de.milestones.text(type, target)
          const english = en.milestones.text(type, target)
          return !/\S/.test(german) || !/\S/.test(english) || german === english
        })
        .map((target) => `${type} ${String(target)}`),
    )

    expect(broken).toEqual([])
    expect(de.milestones.text('MOVIES_WATCHED', 1)).toBe('1 Film gesehen')
    expect(de.milestones.text('MOVIES_WATCHED', 100)).toBe('100 Filme gesehen')
    expect(de.milestones.text('LEVEL_REACHED', 5)).toBe('Level 5 erreicht')
  })

  it('übersetzen jeden Text ins Englische, ohne deutsche Reste', () => {
    const german = [...enLeaves.entries()]
      .filter(([path, value]) => typeof value === 'string' && !GERMAN_ALLOWED.has(path))
      .filter(([, value]) => GERMAN_ONLY.test(value as string))
      .map(([path, value]) => `${path}: ${String(value)}`)

    expect(german).toEqual([])
  })
})
