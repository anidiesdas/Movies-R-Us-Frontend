import { describe, expect, it } from 'vitest'

import type { Cosmetic } from '@/api/types'
import { setLocale } from '@/i18n'

import {
  bodyVariant,
  cosmeticName,
  DEFAULT_PARTS,
  drawnPart,
  hasArtwork,
  optionalPart,
  randomParts,
  sameParts,
} from '../useAvatar'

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
    expect(drawnPart({ BODY: 'body_male_2' }, 'BODY')).toBe('body_male_2')
    expect(drawnPart({ BODY: 'body_robot' }, 'BODY')).toBe(DEFAULT_PARTS.BODY)
    expect(drawnPart({}, 'FRAME')).toBe(DEFAULT_PARTS.FRAME)
  })

  it('zeichnet freiwillige Ebenen nur mit Grafik', () => {
    expect(optionalPart({ AURA: 'aura_sparkle' }, 'AURA')).toBe('aura_sparkle')
    expect(optionalPart({ PET: 'pet_cat' }, 'PET')).toBeNull()
    expect(optionalPart({}, 'FRAME')).toBeNull()
    expect(hasArtwork('HAIR_FRONT', 'hair_short')).toBe(false)
  })

  it('nennt Teile in der Sprache der App, unbekannte mit Schlüssel', () => {
    expect(cosmeticName('body_female_1')).toBe('Weiblich, Hautfarbe 1')
    expect(cosmeticName('hair_unknown')).toBe('hair_unknown')
    setLocale('en')
    expect(cosmeticName('body_female_1')).toBe('Female, Skin tone 1')
  })

  it('würfelt nur freigeschaltete Pflicht-Teile und lässt freiwillige Ebenen stehen', () => {
    const cosmetics = [
      cosmetic('body_female_1', 'BODY'),
      cosmetic('body_male_5', 'BODY'),
      cosmetic('hair_curly', 'HAIR_FRONT', false),
    ]
    const next = randomParts(cosmetics, { ...DEFAULT_PARTS, PET: 'pet_cat' }, () => 0.99)

    expect(next.BODY).toBe('body_male_5')
    expect(next.HAIR_FRONT).toBe(DEFAULT_PARTS.HAIR_FRONT)
    expect(next.PET).toBe('pet_cat')
  })

  it('liest Figur und Hautfarbe aus dem Körper', () => {
    expect(bodyVariant('body_male_4')).toEqual({ figure: 'male', tone: 4 })
    expect(bodyVariant('body_robot')).toBeNull()
  })

  it('vergleicht Auswahlen unabhängig von der Reihenfolge', () => {
    expect(sameParts({ BODY: 'a', FACE: 'b' }, { FACE: 'b', BODY: 'a' })).toBe(true)
    expect(sameParts({ BODY: 'a' }, { BODY: 'a', PET: 'c' })).toBe(false)
  })
})
