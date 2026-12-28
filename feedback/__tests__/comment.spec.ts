import { describe, expect, it } from 'vitest'

import { type FeedbackComment, nextNumber, toComment, toJson, toMessage } from '../comment'

function comment(number: number, text = 'Mehr Abstand'): FeedbackComment {
  return {
    id: String(number),
    number,
    kind: 'change',
    text,
    status: 'open',
    createdAt: '2026-12-27T10:00:00Z',
    sentAt: null,
    light: null,
    authorId: 'u_1',
    authorName: '',
    target: {
      label: 'BadgeTile › Action!',
      components: ['BadgeTile', 'ProgressView'],
      file: 'BadgeTile.vue',
      selector: '.badge-tile',
      tag: 'button',
      classes: ['badge-tile'],
      text: 'Action!',
      rect: { x: 0, y: 0, width: 80, height: 80 },
      styles: {},
      route: '/progress',
      viewport: { width: 390, height: 800 },
      theme: 'dark',
      locale: 'de',
    },
  }
}

describe('Kommentare', () => {
  it('liest gespeicherte Kommentare und verwirft unvollständige', () => {
    expect(toComment('7', comment(7))).toEqual(comment(7))
    expect(toComment('a', { text: 'ohne Ziel' })).toBeNull()
    expect(toComment('b', undefined)).toBeNull()
    expect(toComment('7', { ...comment(7), kind: 'unbekannt' })?.kind).toBe('change')
  })

  it('zählt nach der höchsten Nummer weiter', () => {
    expect(nextNumber([])).toBe(1)
    expect(nextNumber([comment(4), comment(2)])).toBe(5)
  })

  it('nennt Claude Text, Stelle und Komponente', () => {
    const message = toMessage([comment(3)])
    expect(message).toContain('#3 [Ändern] Mehr Abstand')
    expect(message).toContain('/progress, BadgeTile < ProgressView, iPhone 390 px, dark')
    expect(message).toContain('.badge-tile')
  })

  it('bleibt unter der Höchstlänge und nennt, wie viele fehlen', () => {
    const message = toMessage(Array.from({ length: 5 }, (_, i) => comment(i + 1, 'ä'.repeat(800))))
    expect(new TextEncoder().encode(message).length).toBeLessThan(4096)
    expect(message).toContain('… 3 weitere')
  })

  it('speichert als JSON den Namen statt der ID', () => {
    const [entry] = JSON.parse(toJson([comment(3)], () => 'Kim')) as Record<string, unknown>[]
    expect(entry).toMatchObject({ number: 3, text: 'Mehr Abstand', author: 'Kim', light: null })
    expect(entry).not.toHaveProperty('authorId')
  })
})
