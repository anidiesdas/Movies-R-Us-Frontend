import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { type FaceSettings, faceOf, LAYERS } from '@/composables/useAvatar'
import { setPlacements, setUploadedImages } from '@/composables/useAvatarImages'

import AvatarFigure from '../AvatarFigure.vue'

const PARTS = {
  BACKGROUND: 'background_grid_studio',
  HAIR_BACK: 'hair_back_long',
  BODY: 'body_base',
  FACE: 'eyes_wide',
  EYEBROWS: 'brows_soft',
  NOSE: 'nose_dot',
  MOUTH: 'mouth_smile',
  SHOES: 'shoes_trainer_white',
  OUTFIT: 'outfit_sweater_blue_jeans',
  HAIR_FRONT: 'hair_medium',
  PET: 'pet_yeti_sitting',
}

/** Hochgeladene Bilder für einige Teile: Haare hinten haben kein Bild der App, die übrigen ersetzen ihres */
const UPLOADS = Object.fromEntries(
  ['hair_back_long', 'nose_dot', 'mouth_smile', 'shoes_trainer_white']
    .concat('outfit_sweater_blue_jeans', 'hair_medium')
    .map((key) => [key, `https://example.org/${key}.webp`]),
)

beforeEach(() => {
  setUploadedImages(UPLOADS)
})

afterEach(() => {
  setUploadedImages({})
})

function layers(wrapper: ReturnType<typeof mount>): (string | undefined)[] {
  return wrapper.findAll('[data-layer]').map((layer) => layer.attributes('data-layer'))
}

describe('AvatarFigure', () => {
  it('zeichnet die gewählten Ebenen von hinten nach vorne', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS } })

    const order = layers(wrapper)
    expect(order).toEqual([
      'BACKGROUND',
      'HAIR_BACK',
      'BODY',
      'NOSE',
      'FACE',
      'MOUTH',
      'EYEBROWS',
      'HAIR_FRONT',
      'OUTFIT',
      'SHOES',
      'PET',
    ])
    expect(order).toEqual(LAYERS.filter((layer) => order.includes(layer)))
    expect(wrapper.get('image[data-layer="BACKGROUND"]').attributes('href')).toContain(
      'background-grid-studio',
    )
    expect(wrapper.get('[data-layer="BODY"]').attributes('href')).toContain('body-base')
    // Schatten unter der Figur und unter dem sitzenden Yeti, das Haustier ganz vorne
    expect(wrapper.findAll('[data-shadow]')).toHaveLength(2)
    expect(wrapper.get('[data-layer="PET"] image').attributes('href')).toContain('pet-yeti-sitting')
  })

  it('färbt Körper und Nase mit der Hautfarbe, Haare mit der Haarfarbe', () => {
    const wrapper = mount(AvatarFigure, {
      props: { parts: PARTS, skinTone: 'SKIN_5', hairColor: 'TEAL' },
    })
    const filterOf = (layer: string) =>
      /url\(#(.+)\)/.exec(wrapper.get(`[data-layer="${layer}"]`).attributes('filter') ?? '')?.[1]
    const flood = (id: string | undefined) =>
      wrapper.get(`filter[id="${id ?? ''}"] feFlood`).attributes('style')

    expect(filterOf('BODY')).toBe(filterOf('NOSE'))
    expect(filterOf('HAIR_FRONT')).toBe(filterOf('HAIR_BACK'))
    expect(flood(filterOf('BODY'))).toContain('var(--color-avatar-skin-5)')
    expect(flood(filterOf('HAIR_FRONT'))).toContain('var(--color-avatar-hair-teal)')
    expect(wrapper.get('[data-layer="OUTFIT"]').attributes('filter')).toBeUndefined()
    expect(wrapper.get('[data-layer="MOUTH"]').attributes('filter')).toBeUndefined()
  })

  it('färbt die Augenbrauen mit der Haarfarbe und verschiebt sie nur mit ihren eigenen Reglern', () => {
    const brows = (settings: Partial<FaceSettings>) => {
      const wrapper = mount(AvatarFigure, {
        props: { parts: PARTS, hairColor: 'LIGHT_BROWN', face: faceOf(settings) },
      })
      const halves = wrapper.findAll('[data-layer="EYEBROWS"] > g')
      const id = /url\(#(.+)\)/.exec(halves[0]?.get('image').attributes('filter') ?? '')?.[1]
      return {
        transforms: halves.map((half) => half.attributes('transform') ?? ''),
        href: halves[0]?.get('image').attributes('href'),
        flood: wrapper.get(`filter[id="${id ?? ''}"] feFlood`).attributes('style'),
      }
    }

    expect(brows({}).transforms[0]).toContain('translate(0 0)')
    expect(brows({}).href).toContain('brows-soft')
    expect(brows({}).flood).toContain('var(--color-avatar-hair-light-brown)')
    expect(brows({ browHeight: 3 }).transforms[0]).toContain('translate(0 -8)')
    expect(brows({ browSpacing: 1 }).transforms[1]).toContain('translate(-7 0)')
    expect(brows({ browSize: 3 }).transforms[0]).toContain('scale(1.15)')
    // Die Regler der Augen ändern die Brauen nicht
    expect(brows({ eyeHeight: 3 }).transforms[0]).toContain('translate(0 0)')
    expect(brows({ eyeSpacing: 3 }).transforms[1]).toContain('translate(0 0)')
    expect(brows({ eyeSize: 3 }).transforms[0]).toContain('scale(1)')
  })

  it('färbt die Iris der Augen mit der Augenfarbe, die Linien nicht', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS, eyeColor: 'LIGHT_BLUE' } })
    const iris = wrapper.findAll('[data-layer="FACE"] [data-iris]')
    const id = /url\(#(.+)\)/.exec(iris[0]?.attributes('filter') ?? '')?.[1]

    // Eine Iris je Augenhälfte, über den Linien
    expect(iris).toHaveLength(2)
    expect(iris[0]?.attributes('href')).toContain('eyes-wide-iris')
    expect(wrapper.get(`filter[id="${id ?? ''}"] feFlood`).attributes('style')).toContain(
      'var(--color-avatar-eye-light-blue)',
    )
    const half = wrapper.get('[data-layer="FACE"] g')
    expect(half.findAll('image').at(-1)?.attributes('data-iris')).toBeDefined()
  })

  it('zeichnet geschlossene Augen ohne Iris', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: { ...PARTS, FACE: 'eyes_happy' } } })
    expect(wrapper.find('[data-iris]').exists()).toBe(false)
  })

  it('färbt ohne Angabe mit den Standardfarben', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS } })
    const styles = wrapper.findAll('feFlood').map((flood) => flood.attributes('style'))

    expect(styles.join()).toContain('var(--color-avatar-skin-2)')
    expect(styles.join()).toContain('var(--color-avatar-hair-black)')
    expect(styles.join()).toContain('var(--color-avatar-eye-dark-green)')
  })

  it('ist ohne Beschriftung für Screenreader ausgeblendet, mit Beschriftung ein Bild', () => {
    const hidden = mount(AvatarFigure, { props: { parts: {} } })
    expect(hidden.attributes('aria-hidden')).toBe('true')

    const labelled = mount(AvatarFigure, { props: { parts: {}, label: 'Avatar von @ani' } })
    expect(labelled.attributes('role')).toBe('img')
    expect(labelled.attributes('aria-label')).toBe('Avatar von @ani')
  })

  it('zeichnet ohne Auswahl nur den Kinosaal, mit eigenen IDs je Figur', () => {
    const pair = defineComponent({
      render: () => h('div', [h(AvatarFigure, { parts: {} }), h(AvatarFigure, { parts: {} })]),
    })
    const wrapper = mount(pair)
    const [first, second] = wrapper.findAll('clipPath')

    expect(layers(wrapper)).toEqual(['BACKGROUND', 'BACKGROUND'])
    expect(wrapper.find('.avatar-figure__curtain').exists()).toBe(true)
    expect(first?.attributes('id')).not.toBe(second?.attributes('id'))
  })

  it('zeichnet die Augen aus der App und färbt die Lider von „Verschlafen“ mit der Haut', () => {
    const eyes = (key: string) =>
      mount(AvatarFigure, { props: { parts: { ...PARTS, FACE: key }, skinTone: 'SKIN_6' } })
    const wide = eyes('eyes_wide')
    const sleepy = eyes('eyes_sleepy')
    const skinFilter = /url\(#(.+)\)/.exec(
      sleepy.get('[data-layer="BODY"]').attributes('filter') ?? '',
    )?.[0]

    expect(wide.get('[data-layer="FACE"] image').attributes('href')).toContain('eyes-wide')
    expect(wide.find('[data-layer="FACE"] [data-skin]').exists()).toBe(false)
    // Eine Hautebene je Augenhälfte, unter den Linien und mit dem Filter der Haut
    const skin = sleepy.findAll('[data-layer="FACE"] [data-skin]')
    expect(skin).toHaveLength(2)
    expect(skin[0]?.attributes('href')).toContain('eyes-sleepy-skin')
    expect(skin[0]?.attributes('filter')).toBe(skinFilter)
    // Lädt die Verwaltung eigene Augen hoch, entfällt die Hautebene der App
    setUploadedImages({ eyes_sleepy: 'https://example.org/eyes.webp' })
    expect(eyes('eyes_sleepy').find('[data-skin]').exists()).toBe(false)
  })

  it('zeigt im Kopf-Ausschnitt nur den Kopf, ohne Rahmen', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS, crop: 'head' } })

    expect(wrapper.attributes('viewBox')).toBe('96 40 240 240')
    expect(wrapper.find('circle.avatar-figure__frame').exists()).toBe(false)
  })

  it('zeichnet die Augen als zwei Hälften und verschiebt sie je Stufe', () => {
    const eyes = (settings: Partial<FaceSettings>) => {
      const wrapper = mount(AvatarFigure, { props: { parts: PARTS, face: faceOf(settings) } })
      const halves = wrapper.findAll('[data-layer="FACE"] > g')
      return halves.map((half) => half.attributes('transform') ?? '')
    }
    const middle = eyes({})

    expect(middle).toHaveLength(2)
    expect(middle[0]).toContain('translate(0 0)')
    expect(eyes({ eyeSpacing: 3 })[0]).toContain('translate(-7 0)')
    expect(eyes({ eyeSpacing: 3 })[1]).toContain('translate(7 0)')
    expect(eyes({ eyeHeight: 3 })[1]).toContain('translate(0 -8)')
    expect(eyes({ eyeSize: 3 })[0]).toContain('scale(1.15)')
  })

  it('legt Stufe 2 der Regler nach der Feinjustierung aus der Verwaltung, die Stufen wandern mit', () => {
    setPlacements({
      eyes_happy: { height: 8, size: 100, spacing: 0 },
      nose_dot: { height: 0, size: 80, spacing: 0 },
    })
    const eyes = (settings: Partial<FaceSettings>) =>
      mount(AvatarFigure, {
        props: { parts: { ...PARTS, FACE: 'eyes_happy' }, face: faceOf(settings) },
      })
        .findAll('[data-layer="FACE"] > g')[0]
        ?.attributes('transform')
    const nose = (settings: Partial<FaceSettings>) =>
      mount(AvatarFigure, { props: { parts: PARTS, face: faceOf(settings) } })
        .get('[data-layer="NOSE"]')
        .attributes('transform')

    expect(eyes({})).toContain('translate(0 -8)')
    expect(eyes({ eyeHeight: 3 })).toContain('translate(0 -16)')
    expect(eyes({ eyeHeight: 1 })).toContain('translate(0 0)')
    expect(nose({})).toContain('scale(0.8)')
    expect(nose({ noseSize: 1 })).toContain('scale(0.64)')
    expect(nose({ noseSize: 3 })).toContain('scale(1)')
    setPlacements({})
  })

  it('zeigt eine Feinjustierung aus der Verwaltung, bevor sie gespeichert ist', () => {
    const wrapper = mount(AvatarFigure, {
      props: {
        parts: PARTS,
        face: faceOf({ mouthHeight: 3 }),
        placements: {
          MOUTH: { height: -10, size: 120, spacing: 0 },
          FACE: { height: 0, size: 100, spacing: 4 },
        },
      },
    })

    expect(wrapper.get('[data-layer="MOUTH"]').attributes('transform')).toContain('translate(0 4)')
    expect(wrapper.get('[data-layer="MOUTH"]').attributes('transform')).toContain('scale(1.2)')
    expect(wrapper.findAll('[data-layer="FACE"] > g')[1]?.attributes('transform')).toContain(
      'translate(4 0)',
    )
  })

  it('setzt Frisuren nach der Feinjustierung der Verwaltung, ohne Regler', () => {
    const wrapper = mount(AvatarFigure, {
      props: {
        parts: PARTS,
        face: faceOf({ eyeHeight: 3 }),
        placements: { HAIR_FRONT: { height: 12, size: 110, spacing: 0 } },
      },
    })

    expect(wrapper.get('[data-layer="HAIR_FRONT"]').attributes('transform')).toBe(
      'translate(0 -12) translate(216 160) scale(1.1) translate(-216 -160)',
    )
  })

  it('setzt Kopfbedeckungen nach der Feinjustierung der Verwaltung, ungefärbt über der Frisur', () => {
    const wrapper = mount(AvatarFigure, {
      props: {
        parts: { ...PARTS, HEADWEAR: 'headwear_cap' },
        placements: { HEADWEAR: { height: 25, size: 100, spacing: 0 } },
      },
    })
    const cap = wrapper.get('[data-layer="HEADWEAR"]')

    expect(cap.attributes('href')).toContain('headwear-cap')
    expect(cap.attributes('filter')).toBeUndefined()
    expect(cap.attributes('transform')).toBe(
      'translate(0 -25) translate(216 160) scale(1) translate(-216 -160)',
    )
    expect(layers(wrapper).indexOf('HAIR_FRONT')).toBeLessThan(layers(wrapper).indexOf('HEADWEAR'))
  })

  it('zeichnet die Glanzlichter der Frisur in einem helleren Ton der Haarfarbe über den Haaren', () => {
    const placements = { HAIR_FRONT: { height: 12, size: 110, spacing: 0 } }
    const wrapper = mount(AvatarFigure, {
      props: { parts: { ...PARTS, HAIR_FRONT: 'hair_bob' }, placements },
    })
    const hair = wrapper.get('[data-layer="HAIR_FRONT"]')
    const highlight = wrapper.get('[data-highlight]')

    expect(hair.attributes('href')).toContain('hair-bob')
    expect(hair.attributes('filter')).toBeDefined()
    expect(highlight.attributes('href')).toContain('hair-bob-highlight')
    const id = /url\(#(.+)\)/.exec(highlight.attributes('filter') ?? '')?.[1]
    expect(wrapper.get(`filter[id="${id ?? ''}"] feFlood`).attributes('style')).toContain(
      'color-mix(in srgb, var(--color-avatar-hair-black) 55%, var(--color-avatar-hair-shine))',
    )
    expect(highlight.attributes('transform')).toBe(hair.attributes('transform'))
    expect(hair.element.nextElementSibling).toBe(highlight.element)
  })

  it('zeichnet bei hochgeladenen Frisuren keine Glanzlichter der App', () => {
    // `hair_medium` hat in UPLOADS ein hochgeladenes Bild
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS } })
    expect(wrapper.find('[data-highlight]').exists()).toBe(false)
  })

  it('verschiebt und vergrößert Nase und Mund je Stufe', () => {
    const transform = (layer: string, settings: Partial<FaceSettings>) =>
      mount(AvatarFigure, { props: { parts: PARTS, face: faceOf(settings) } })
        .get(`[data-layer="${layer}"]`)
        .attributes('transform')

    expect(transform('MOUTH', {})).toContain('scale(1)')
    expect(transform('MOUTH', { mouthHeight: 3 })).toContain('translate(0 -6)')
    expect(transform('MOUTH', { mouthSize: 1 })).toContain('scale(0.8)')
    expect(transform('NOSE', { noseHeight: 1 })).toContain('translate(0 4)')
    expect(transform('NOSE', { noseSize: 3 })).toContain('scale(1.25)')
  })

  it('zeichnet die Frisur unter und die Schuhe über der Kleidung', () => {
    const order = layers(mount(AvatarFigure, { props: { parts: PARTS } }))

    expect(order.indexOf('SHOES')).toBeGreaterThan(order.indexOf('OUTFIT'))
    expect(order.indexOf('HAIR_FRONT')).toBeLessThan(order.indexOf('OUTFIT'))
    expect(order.indexOf('HAIR_BACK')).toBeLessThan(order.indexOf('BODY'))
  })

  it('zeichnet mit `only` nur eine Ebene im Ausschnitt dieser Ebene', () => {
    const pet = mount(AvatarFigure, { props: { parts: PARTS, only: 'PET' } })
    const body = mount(AvatarFigure, { props: { parts: PARTS, only: 'BODY' } })

    expect(layers(pet)).toEqual(['PET'])
    expect(pet.attributes('viewBox')).toBe('41 397 128 128')
    expect(layers(body)).toEqual(['BODY'])
    expect(body.attributes('viewBox')).toBe('-20 50 472 472')
  })

  it('übergeht Teile ohne Grafik', () => {
    setUploadedImages({})
    const wrapper = mount(AvatarFigure, { props: { parts: { ...PARTS, PET: 'pet_cat' } } })

    expect(wrapper.find('[data-layer="HAIR_BACK"]').exists()).toBe(false)
    expect(wrapper.find('[data-layer="PET"]').exists()).toBe(false)
    expect(wrapper.find('[data-layer="BODY"]').exists()).toBe(true)
  })

  it('färbt die Hände der Gegenstände mit der Hautfarbe und zeichnet sie über der Kleidung', () => {
    const wrapper = mount(AvatarFigure, {
      props: { parts: { ...PARTS, HAND_ITEM: 'hand_phone' }, skinTone: 'SKIN_6' },
    })
    const order = layers(wrapper)
    const hand = wrapper.get('[data-skin]')
    const skinFilter = wrapper.get('[data-layer="BODY"]').attributes('filter')

    expect(order.indexOf('HAND_ITEM')).toBeGreaterThan(order.indexOf('OUTFIT'))
    expect(hand.attributes('href')).toContain('hand-phone-skin')
    expect(hand.attributes('filter')).toBe(skinFilter)
    expect(wrapper.get('[data-layer="HAND_ITEM"]').attributes('href')).toContain('hand-phone')
    expect(wrapper.get('[data-layer="HAND_ITEM"]').attributes('filter')).toBeUndefined()
  })

  it('zeichnet hochgeladene Gegenstände ohne eigene Hautebene', () => {
    setUploadedImages({ ...UPLOADS, hand_phone: 'https://example.org/hand_phone.webp' })
    const wrapper = mount(AvatarFigure, {
      props: {
        parts: { ...PARTS, HAND_ITEM: 'hand_phone' },
        uploads: { hand_phone: 'https://example.org/hand_phone.webp' },
      },
    })

    expect(wrapper.find('[data-skin]').exists()).toBe(false)
  })

  it('verschiebt und vergrößert die Brille mit ihren Reglern', () => {
    const glasses = (settings: Partial<FaceSettings>) =>
      mount(AvatarFigure, {
        props: {
          parts: { ...PARTS, FACE_ACCESSORY: 'glasses_aviator' },
          face: { ...faceOf(null), ...settings },
        },
      })
        .get('[data-layer="FACE_ACCESSORY"]')
        .attributes('transform')

    expect(glasses({})).not.toBe(glasses({ glassesSize: 3 }))
    expect(glasses({})).not.toBe(glasses({ glassesHeight: 1 }))
    expect(glasses({ glassesSize: 3 })).not.toBe(glasses({ glassesHeight: 3 }))
  })
})
