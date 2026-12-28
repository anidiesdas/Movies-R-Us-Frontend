import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Vitest verarbeitet kein CSS; die Regeln werden deshalb als Text geprüft
const stylesDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (name: string) => readFileSync(resolve(stylesDir, name), 'utf8')
const main = read('main.css')
const tokens = read('tokens.css')

/** Inhalt des ersten Blocks nach `start` bis zur passenden schließenden Klammer */
function block(css: string, start: string): string {
  const begin = css.indexOf(start)
  expect(begin, `${start} fehlt`).toBeGreaterThanOrEqual(0)
  let depth = 0
  for (let index = css.indexOf('{', begin); index < css.length; index += 1) {
    if (css[index] === '{') {
      depth += 1
    } else if (css[index] === '}') {
      depth -= 1
      if (depth === 0) {
        return css.slice(begin, index + 1)
      }
    }
  }
  throw new Error(`${start} ist nicht geschlossen`)
}

function value(css: string, property: string): string | undefined {
  return new RegExp(`${property}:\\s*([^;]+);`).exec(css)?.[1]?.trim()
}

describe('Bewegungs-Tokens', () => {
  it('legt Dauer, Kurve und Staffelung wie im Design-Paket A fest', () => {
    expect(value(tokens, '--ease-out')).toBe('cubic-bezier(0.16, 1, 0.3, 1)')
    expect(value(tokens, '--ease-in-out')).toBe('cubic-bezier(0.65, 0, 0.35, 1)')
    expect(value(tokens, '--ease-exit')).toBe('cubic-bezier(0.4, 0, 1, 1)')
    expect(value(tokens, '--duration-instant')).toBe('120ms')
    expect(value(tokens, '--duration-fast')).toBe('180ms')
    expect(value(tokens, '--duration-base')).toBe('260ms')
    expect(value(tokens, '--duration-slow')).toBe('420ms')
    expect(value(tokens, '--duration-hero')).toBe('640ms')
    expect(value(tokens, '--stagger')).toBe('40ms')
  })

  it('macht bei weniger Bewegung jede Dauer zu 120 ms und staffelt nicht', () => {
    const reduced = block(tokens, '@media (prefers-reduced-motion: reduce)')

    for (const name of ['instant', 'fast', 'base', 'slow', 'hero']) {
      expect(value(reduced, `--duration-${name}`)).toBe('120ms')
    }
    expect(value(reduced, '--stagger')).toBe('0ms')
  })
})

describe('Regel für weniger Bewegung', () => {
  const reduced = block(main, '@media (prefers-reduced-motion: reduce)')

  it('schaltet nicht mehr alles global ab', () => {
    expect(main).not.toMatch(/transition-duration:\s*0\.01ms/)
    expect(main).not.toMatch(/animation-duration:\s*0\.01ms/)
    expect(reduced).not.toMatch(/^\s*\*,/m)
  })

  it('ersetzt den Druck auf Knöpfe durch eine dunklere Fläche statt sie abzuschalten', () => {
    expect(reduced).toContain('.button:active')
    expect(reduced).toContain('var(--color-press-overlay)')
  })

  it('zeigt Seitenwechsel nur als Überblendung', () => {
    expect(reduced).toContain('::view-transition-new(app-main)')
    expect(value(reduced, 'animation-name')).toBe('page-fade-in')
    expect(block(main, '@keyframes page-fade-in')).not.toContain('transform')
  })

  it('versteckt Listen zum Einblenden nur, wenn Bewegung erwünscht ist', () => {
    const allowed = block(main, '@media (prefers-reduced-motion: no-preference)')

    expect(allowed).toContain('.reveal--pending')
    expect(main.indexOf('.reveal--pending')).toBe(
      main.indexOf(allowed) + allowed.indexOf('.reveal--pending'),
    )
  })
})
