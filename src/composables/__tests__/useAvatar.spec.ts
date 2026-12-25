import { describe, expect, it } from 'vitest'

import type { Cosmetic } from '@/api/types'
import { setLocale } from '@/i18n'

import { partImage, setUploadedImages } from '../useAvatarImages'
import {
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
  unlockType: unlocked ? 'STARTER' : 'MILESTONE',
  milestone: unlocked
    ? null
    : { key: 'LEVEL_5', type: 'LEVEL_REACHED', target: 5, nameDe: null, nameEn: null },
  nameDe: key,
  nameEn: key,
  imageUrl: null,
  unlocked,
})

describe('useAvatar', () => {
  it('zeichnet unbekannte Teile wie das Standardteil der Kategorie', () => {
    expect(drawnPart({ BODY: 'body_2' }, 'BODY')).toBe('body_2')
    expect(drawnPart({ BODY: 'body_robot' }, 'BODY')).toBe(DEFAULT_PARTS.BODY)
    expect(drawnPart({}, 'FRAME')).toBe(DEFAULT_PARTS.FRAME)
  })

  it('zeichnet freiwillige Ebenen nur mit Grafik', () => {
    expect(optionalPart({ AURA: 'aura_sparkle' }, 'AURA')).toBe('aura_sparkle')
    expect(optionalPart({ PET: 'pet_cat' }, 'PET')).toBeNull()
    expect(optionalPart({}, 'FRAME')).toBeNull()
    expect(hasArtwork('HAIR_FRONT', 'hair_short')).toBe(false)
  })

  it('zeichnet Teile mit hochgeladenem Bild und zeigt es in der Auswahl', () => {
    setUploadedImages({ hair_short: 'https://example.org/hair.webp' })
    expect(hasArtwork('HAIR_FRONT', 'hair_short')).toBe(true)
    expect(optionalPart({ HAIR_FRONT: 'hair_short' }, 'HAIR_FRONT')).toBe('hair_short')
    expect(partImage('HAIR_FRONT', 'hair_short')).toMatchObject({
      href: 'https://example.org/hair.webp',
      width: 432,
      height: 576,
    })
    setUploadedImages({})
    expect(partImage('HAIR_FRONT', 'hair_short')).toBeNull()
  })

  it('nennt Teile in der Sprache der App, unbekannte mit Schlüssel', () => {
    expect(cosmeticName('body_1')).toBe('Hautfarbe 1')
    expect(cosmeticName('hair_unknown')).toBe('hair_unknown')
    setLocale('en')
    expect(cosmeticName('body_1')).toBe('Skin tone 1')
  })

  it('würfelt nur freigeschaltete Pflicht-Teile und lässt freiwillige Ebenen stehen', () => {
    const cosmetics = [
      cosmetic('body_1', 'BODY'),
      cosmetic('body_5', 'BODY'),
      cosmetic('hair_curly', 'HAIR_FRONT', false),
    ]
    const next = randomParts(cosmetics, { ...DEFAULT_PARTS, PET: 'pet_cat' }, () => 0.99)

    expect(next.BODY).toBe('body_5')
    expect(next.HAIR_FRONT).toBe(DEFAULT_PARTS.HAIR_FRONT)
    expect(next.PET).toBe('pet_cat')
  })

  it('kennt für die Auswahl nur Bilder der Teile, ohne Figur', () => {
    expect(partImage('OUTFIT', 'outfit_sweater_light_blue_jeans')?.href).toContain(
      'outfit-sweater-light-blue-jeans',
    )
    expect(partImage('OUTFIT', 'outfit_sweater_grey_jeans')?.href).toContain(
      'outfit-sweater-grey-jeans',
    )
    expect(partImage('FACE', 'eyes_wink')?.viewBox).toBe('66 56 380 380')
    expect(partImage('NOSE', 'nose_round', 2)?.href).toContain('nose-round-2')
    expect(partImage('SHOES', 'shoes_red_sneaker')?.href).toContain('shoes-red-sneaker')
    expect(partImage('BACKGROUND', 'background_cinema')).toBeNull()
    expect(partImage('HAIR_FRONT', 'hair_short')).toBeNull()
  })

  it('vergleicht Auswahlen unabhängig von der Reihenfolge', () => {
    expect(sameParts({ BODY: 'a', FACE: 'b' }, { FACE: 'b', BODY: 'a' })).toBe(true)
    expect(sameParts({ BODY: 'a' }, { BODY: 'a', PET: 'c' })).toBe(false)
  })
})
