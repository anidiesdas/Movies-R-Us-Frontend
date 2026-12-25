import { describe, expect, it } from 'vitest'

import type { Cosmetic } from '@/api/types'
import { setLocale } from '@/i18n'

import { cosmeticName, DEFAULT_PARTS, drawnPart, randomParts, sameParts } from '../useAvatar'

const cosmetic = (key: string, category: Cosmetic['category'], unlocked = true): Cosmetic => ({
  key,
  category,
  rarity: 'COMMON',
  unlockType: unlocked ? 'STARTER' : 'LEVEL',
  unlockValue: unlocked ? null : 5,
  unlockBadge: null,
  unlocked,
})

describe('useAvatar', () => {
  it('zeichnet unbekannte Teile wie das Standardteil der Kategorie', () => {
    expect(drawnPart({ HAIR: 'hair_curly' }, 'HAIR')).toBe('hair_curly')
    expect(drawnPart({ HAIR: 'hair_from_the_future' }, 'HAIR')).toBe(DEFAULT_PARTS.HAIR)
    expect(drawnPart({}, 'FRAME')).toBe(DEFAULT_PARTS.FRAME)
  })

  it('nennt Teile in der Sprache der App, unbekannte mit Schlüssel', () => {
    expect(cosmeticName('hair_popcorn_bun')).toBe('Popcorn-Dutt')
    expect(cosmeticName('hair_unknown')).toBe('hair_unknown')
    setLocale('en')
    expect(cosmeticName('hair_popcorn_bun')).toBe('Popcorn bun')
  })

  it('würfelt nur freigeschaltete Teile und lässt Zubehör stehen', () => {
    const cosmetics = [
      cosmetic('hair_short', 'HAIR'),
      cosmetic('hair_popcorn_bun', 'HAIR', false),
      cosmetic('base_oval', 'BASE'),
    ]
    const next = randomParts(cosmetics, { ...DEFAULT_PARTS, ACCESSORY: 'hat' }, () => 0.99)

    expect(next.HAIR).toBe('hair_short')
    expect(next.BASE).toBe('base_oval')
    expect(next.ACCESSORY).toBe('hat')
    expect(next.OUTFIT).toBe(DEFAULT_PARTS.OUTFIT)
  })

  it('vergleicht Auswahlen unabhängig von der Reihenfolge', () => {
    expect(sameParts({ BASE: 'a', HAIR: 'b' }, { HAIR: 'b', BASE: 'a' })).toBe(true)
    expect(sameParts({ BASE: 'a' }, { BASE: 'a', ACCESSORY: 'c' })).toBe(false)
  })
})
