import { afterEach, describe, expect, it } from 'vitest'

import type { Avatar, AvatarLook, Cosmetic } from '@/api/types'
import { setLocale } from '@/i18n'

import { imageOf, setUploadedImages } from '../useAvatarImages'
import {
  backgroundPart,
  cosmeticName,
  DEFAULT_EYE_COLOR,
  DEFAULT_FACE,
  DEFAULT_HAIR_COLOR,
  DEFAULT_PARTS,
  DEFAULT_SKIN_TONE,
  SUGGESTED_FACE,
  draftOf,
  eyeColorVar,
  faceOf,
  hairColorVar,
  hasArtwork,
  optionalPart,
  randomDraft,
  sameDraft,
  sameParts,
  skinColorVar,
  VARIANT_FAMILIES,
  variantFamily,
  wearLook,
  wearsLook,
  withoutBlockedHairBack,
} from '../useAvatar'

const cosmetic = (key: string, category: Cosmetic['category'], unlocked = true): Cosmetic => ({
  key,
  category,
  rarity: 'COMMON',
  unlockType: unlocked ? 'STARTER' : 'MILESTONE',
  milestone: unlocked
    ? null
    : {
        key: 'LEVEL_5',
        type: 'LEVEL_REACHED',
        target: 5,
        nameDe: null,
        nameEn: null,
        descriptionDe: null,
        descriptionEn: null,
      },
  nameDe: key,
  nameEn: key,
  imageUrl: null,
  unlocked,
  blocksHairBack: false,
  hair: null,
  placement: { height: 0, size: 100, spacing: 0 },
})

afterEach(() => {
  setUploadedImages({})
})

describe('useAvatar', () => {
  it('zeichnet unbekannte Hintergründe als Studio mit Raster', () => {
    expect(backgroundPart({ BACKGROUND: 'background_graffiti' })).toBe('background_graffiti')
    expect(backgroundPart({ BACKGROUND: 'background_cinema' })).toBe('background_grid_studio')
    expect(backgroundPart({})).toBe(DEFAULT_PARTS.BACKGROUND)
  })

  it('zeichnet Ebenen nur mit Grafik: SVG, Bild der App oder hochgeladen', () => {
    expect(optionalPart({ PET: 'pet_yeti_head' }, 'PET')).toBe('pet_yeti_head')
    expect(optionalPart({ AURA: 'aura_sparkle' }, 'AURA')).toBeNull()
    expect(optionalPart({ BODY: 'body_base' }, 'BODY')).toBe('body_base')
    expect(optionalPart({ PET: 'pet_cat' }, 'PET')).toBeNull()
    expect(optionalPart({}, 'FRAME')).toBeNull()
    expect(hasArtwork('HAIR_FRONT', 'hair_shaggy')).toBe(true)
    expect(hasArtwork('HAIR_FRONT', 'hair_popcorn_bun')).toBe(false)
    expect(imageOf('body_base')).toContain('body-base')
  })

  it('nimmt ein hochgeladenes Bild vor dem Bild der App', () => {
    setUploadedImages({
      hair_popcorn_bun: 'https://example.org/hair.webp',
      body_base: 'https://example.org/body.webp',
    })
    expect(hasArtwork('HAIR_FRONT', 'hair_popcorn_bun')).toBe(true)
    expect(imageOf('hair_popcorn_bun')).toBe('https://example.org/hair.webp')
    expect(imageOf('body_base')).toBe('https://example.org/body.webp')
  })

  it('setzt die Farben zum Färben aus den Tokens zusammen', () => {
    expect(skinColorVar('SKIN_6')).toBe('var(--color-avatar-skin-6)')
    expect(hairColorVar('DARK_BROWN')).toBe('var(--color-avatar-hair-dark-brown)')
    expect(hairColorVar('TEAL')).toBe('var(--color-avatar-hair-teal)')
    expect(eyeColorVar('LIGHT_BLUE')).toBe('var(--color-avatar-eye-light-blue)')
    expect(eyeColorVar('RED')).toBe('var(--color-avatar-eye-red)')
  })

  it('nennt Teile in der Sprache der App, unbekannte mit Schlüssel', () => {
    expect(cosmeticName('body_base')).toBe('Figur')
    expect(cosmeticName('hair_unknown')).toBe('hair_unknown')
    setLocale('en')
    expect(cosmeticName('body_base')).toBe('Figure')
  })

  it('macht aus einem Avatar einen Entwurf, ohne Avatar den Vorschlag', () => {
    expect(draftOf(null)).toEqual({
      parts: DEFAULT_PARTS,
      skinTone: DEFAULT_SKIN_TONE,
      hairColor: DEFAULT_HAIR_COLOR,
      eyeColor: DEFAULT_EYE_COLOR,
      face: SUGGESTED_FACE,
    })
    // Der Vorschlag steht bei allen Reglern in der Mitte
    expect(SUGGESTED_FACE).toEqual(DEFAULT_FACE)
    const avatar: Avatar = {
      parts: { BODY: 'body_base' },
      skinTone: 'SKIN_5',
      hairColor: 'PINK',
      eyeColor: 'LIGHT_GREEN',
      face: { ...DEFAULT_FACE, eyeSize: 3 },
      updatedAt: '2026-12-25T10:00:00Z',
      xpAwarded: 0,
    }
    const draft = draftOf(avatar)

    expect(draft).toMatchObject({ skinTone: 'SKIN_5', hairColor: 'PINK', eyeColor: 'LIGHT_GREEN' })
    expect(draft.face.eyeSize).toBe(3)
    expect(sameDraft(draft, draftOf(avatar))).toBe(true)
    expect(sameDraft(draft, { ...draft, hairColor: 'TEAL' })).toBe(false)
    expect(sameDraft(draft, { ...draft, eyeColor: 'RED' })).toBe(false)
    expect(sameDraft(draft, { ...draft, face: { ...draft.face, mouthSize: 1 } })).toBe(false)
  })

  it('würfelt Teile, freiwillige Ebenen und Farben, aber nicht die Regler', () => {
    const cosmetics = [
      cosmetic('body_base', 'BODY'),
      cosmetic('hair_quiff', 'HAIR_FRONT'),
      cosmetic('hair_curly', 'HAIR_FRONT', false),
      cosmetic('headwear_cap', 'HEADWEAR'),
    ]
    const current = {
      ...draftOf(null),
      parts: { ...DEFAULT_PARTS, PET: 'pet_cat' },
      face: faceOf({ eyeSize: 3, noseHeight: 1, browSpacing: 3 }),
    }

    const high = randomDraft(cosmetics, current, () => 0.99)
    // Die letzte Wahl einer freiwilligen Ebene ist „Ohne“, bei der Frisur eine Glatze
    expect(high.parts.HAIR_FRONT).toBeUndefined()
    expect(high.parts.HEADWEAR).toBeUndefined()
    // Ebenen ohne bekannte Teile bleiben
    expect(high.parts.PET).toBe('pet_cat')
    expect(high.skinTone).toBe('SKIN_6')
    expect(high.hairColor).toBe('SILVER')
    expect(high.eyeColor).toBe('RED')
    // Größe, Höhe und Abstand bleiben, wie man sie eingestellt hat
    expect(high.face).toEqual(current.face)

    const low = randomDraft(cosmetics, current, () => 0)
    expect(low.parts.HEADWEAR).toBe('headwear_cap')
    // Gesperrte Teile würfelt „Zufällig“ nie
    expect(low.parts.HAIR_FRONT).toBe('hair_quiff')
    expect(low.face).toEqual(current.face)
  })

  it('lässt Haare hinten nur zu Frisuren zu, die sie nicht sperren', () => {
    const cosmetics = [
      { ...cosmetic('hair_shaggy', 'HAIR_FRONT'), blocksHairBack: true },
      cosmetic('hair_medium', 'HAIR_FRONT'),
    ]
    const short = { ...DEFAULT_PARTS, HAIR_FRONT: 'hair_shaggy', HAIR_BACK: 'hair_back_long' }
    const long = { ...short, HAIR_FRONT: 'hair_medium' }

    expect(withoutBlockedHairBack(cosmetics, short).HAIR_BACK).toBeUndefined()
    expect(withoutBlockedHairBack(cosmetics, long)).toBe(long)
    // Würfelt „Zufällig“ eine kurze Frisur, fallen die Haare hinten weg
    const random = randomDraft(cosmetics.slice(0, 1), { ...draftOf(null), parts: long }, () => 0)
    expect(random.parts.HAIR_BACK).toBeUndefined()
  })

  it('fasst die Farben jedes Outfits zu einer Kachel zusammen, jede Farbe mit eigenem Bild', () => {
    const colors = (key: string) => variantFamily(key)?.variants.map((variant) => variant.color)

    expect(colors('outfit_tshirt_grey_jeans')).toEqual([
      'jeans-blue',
      'jeans-light-blue',
      'jeans-grey',
      'jeans-black',
      'tshirt-logo',
    ])
    expect(colors('outfit_dress_pink')).toEqual([
      'dress-red',
      'dress-black',
      'dress-blue',
      'dress-pink',
    ])
    expect(colors('outfit_suit_white')).toEqual(['suit-navy', 'suit-white', 'suit-black'])
    // Kleidung und Schuhe in nur einer Farbe zeigen ihren einen Farbkreis trotzdem
    expect(colors('outfit_bee')).toEqual(['bee'])
    expect(colors('shoes_fluffy')).toEqual(['fluffy'])
    for (const family of VARIANT_FAMILIES.filter((item) => item.family.startsWith('outfit_'))) {
      expect(family.variants.every((variant) => imageOf(variant.key) !== null)).toBe(true)
    }
  })

  it('vergleicht Auswahlen unabhängig von der Reihenfolge', () => {
    expect(sameParts({ BODY: 'a', FACE: 'b' }, { FACE: 'b', BODY: 'a' })).toBe(true)
    expect(sameParts({ BODY: 'a' }, { BODY: 'a', PET: 'c' })).toBe(false)
  })

  describe('Outfits anziehen', () => {
    const COSMETICS = [
      cosmetic('body_base', 'BODY'),
      cosmetic('hair_bob', 'HAIR_FRONT'),
      cosmetic('hair_shaggy', 'HAIR_FRONT'),
      cosmetic('hair_locked', 'HAIR_FRONT', false),
      cosmetic('outfit_dress_red', 'OUTFIT'),
      cosmetic('outfit_suit_navy', 'OUTFIT'),
      cosmetic('outfit_locked', 'OUTFIT', false),
      cosmetic('shoes_trainer_white', 'SHOES'),
      cosmetic('glasses_round', 'FACE_ACCESSORY'),
      cosmetic('headwear_cap', 'HEADWEAR', false),
    ]
    const current = {
      ...draftOf(null),
      parts: {
        BODY: 'body_base',
        HAIR_FRONT: 'hair_shaggy',
        OUTFIT: 'outfit_suit_navy',
        SHOES: 'shoes_trainer_white',
        FACE_ACCESSORY: 'glasses_round',
      },
      hairColor: 'BLACK' as const,
    }
    const look = (parts: AvatarLook['parts'], hairColor: AvatarLook['hairColor'] = 'BLOND') => ({
      id: 1,
      name: 'Kinoabend',
      parts,
      hairColor,
      createdAt: '2026-12-27T10:00:00Z',
    })

    it('übernimmt Haare, Kleidung und Haarfarbe; freiwillige Ebenen ohne Teil werden „Ohne“', () => {
      const worn = wearLook(
        COSMETICS,
        current,
        look({ HAIR_FRONT: 'hair_bob', OUTFIT: 'outfit_dress_red' }),
      )

      expect(worn.parts).toEqual({
        BODY: 'body_base',
        HAIR_FRONT: 'hair_bob',
        OUTFIT: 'outfit_dress_red',
      })
      expect(worn.hairColor).toBe('BLOND')
      expect(worn.skinTone).toBe(current.skinTone)
    })

    it('behält bei gesperrter oder unbekannter Kleidung die bisherige, eine gesperrte Frisur macht kahl', () => {
      const worn = wearLook(
        COSMETICS,
        current,
        look({ HAIR_FRONT: 'hair_locked', OUTFIT: 'outfit_gone', HEADWEAR: 'headwear_cap' }),
      )

      expect(worn.parts.OUTFIT).toBe('outfit_suit_navy')
      expect(worn.parts.HAIR_FRONT).toBeUndefined()
      expect(worn.parts.HEADWEAR).toBeUndefined()
      expect(wearLook(COSMETICS, current, look({ OUTFIT: 'outfit_locked' })).parts.OUTFIT).toBe(
        'outfit_suit_navy',
      )
    })

    it('erlaubt ein gesperrtes Teil, das man schon trägt', () => {
      const wearing = { ...current, parts: { ...current.parts, HEADWEAR: 'headwear_cap' } }

      expect(
        wearLook(COSMETICS, wearing, look({ OUTFIT: 'outfit_dress_red', HEADWEAR: 'headwear_cap' }))
          .parts.HEADWEAR,
      ).toBe('headwear_cap')
    })

    it('erkennt, ob der Entwurf genau das Outfit trägt', () => {
      const outfit = look(
        {
          HAIR_FRONT: 'hair_shaggy',
          OUTFIT: 'outfit_suit_navy',
          SHOES: 'shoes_trainer_white',
          FACE_ACCESSORY: 'glasses_round',
        },
        'BLACK',
      )

      expect(wearsLook(current, outfit)).toBe(true)
      expect(wearsLook({ ...current, hairColor: 'BLOND' }, outfit)).toBe(false)
      expect(
        wearsLook({ ...current, parts: { ...current.parts, HEADWEAR: 'headwear_cap' } }, outfit),
      ).toBe(false)
      // Haut und Gesicht gehören nicht zum Outfit
      expect(wearsLook({ ...current, skinTone: 'SKIN_6' }, outfit)).toBe(true)
    })
  })
})
