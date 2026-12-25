import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { type FaceSettings, faceOf, LAYERS } from '@/composables/useAvatar'
import { setUploadedImages } from '@/composables/useAvatarImages'

import AvatarFigure from '../AvatarFigure.vue'

const PARTS = {
  BACKGROUND: 'background_drive_in',
  AURA: 'aura_sparkle',
  HAIR_BACK: 'hair_back_long',
  BODY: 'body_base',
  FACE: 'eyes_wide',
  EYEBROWS: 'brows_soft',
  NOSE: 'nose_dot',
  MOUTH: 'mouth_smile',
  SHOES: 'shoes_sneaker_green',
  OUTFIT: 'outfit_sweater_blue_jeans',
  HAIR_FRONT: 'hair_parted',
  FRAME: 'frame_gold_reel',
  STATUS: 'status_popcorn',
}

/** Bilder der Teile, die das Team noch liefert, als hochgeladene Bilder */
const UPLOADS = Object.fromEntries(
  ['hair_back_long', 'nose_dot', 'mouth_smile', 'shoes_sneaker_green']
    .concat('outfit_sweater_blue_jeans', 'hair_parted')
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
      'AURA',
      'HAIR_BACK',
      'BODY',
      'FACE',
      'EYEBROWS',
      'NOSE',
      'MOUTH',
      'SHOES',
      'OUTFIT',
      'HAIR_FRONT',
      'FRAME',
      'STATUS',
    ])
    expect(order).toEqual(LAYERS.filter((layer) => order.includes(layer)))
    expect(wrapper.find('.avatar-figure__screen').exists()).toBe(true)
    expect(wrapper.get('[data-layer="BODY"]').attributes('href')).toContain('body-base')
    expect(wrapper.find('.avatar-figure__frame--gold-reel').exists()).toBe(true)
    expect(wrapper.findAll('.avatar-figure__popcorn')).toHaveLength(5)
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

  it('färbt die Augenbrauen mit der Haarfarbe und verschiebt sie mit den Augen', () => {
    const brows = (settings: Partial<FaceSettings>) => {
      const wrapper = mount(AvatarFigure, {
        props: { parts: PARTS, hairColor: 'LIGHT_BROWN', face: faceOf(settings) },
      })
      const halves = wrapper.findAll('[data-layer="EYEBROWS"] > g')
      const id = /url\(#(.+)\)/.exec(halves[0]?.get('image').attributes('filter') ?? '')?.[1]
      return {
        transforms: halves.map((half) => half.attributes('transform')),
        href: halves[0]?.get('image').attributes('href'),
        flood: wrapper.get(`filter[id="${id ?? ''}"] feFlood`).attributes('style'),
      }
    }

    expect(brows({}).transforms).toEqual(['translate(0 0)', 'translate(0 0)'])
    expect(brows({}).href).toContain('brows-soft')
    expect(brows({}).flood).toContain('var(--color-avatar-hair-light-brown)')
    expect(brows({ eyeHeight: 3 }).transforms[0]).toBe('translate(0 -8)')
    expect(brows({ eyeSpacing: 3 }).transforms).toEqual(['translate(-7 0)', 'translate(7 0)'])
    // Größe der Augen ändert die Brauen nicht
    expect(brows({ eyeSize: 3 }).transforms[0]).toBe('translate(0 0)')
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

    expect(styles.join()).toContain('var(--color-avatar-skin-3)')
    expect(styles.join()).toContain('var(--color-avatar-hair-dark-brown)')
    expect(styles.join()).toContain('var(--color-avatar-eye-dark-brown)')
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

  it('zeigt im Kopf-Ausschnitt nur den Kopf mit rundem Rahmen', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS, crop: 'head' } })

    expect(wrapper.attributes('viewBox')).toBe('96 40 240 240')
    expect(wrapper.find('circle.avatar-figure__frame').exists()).toBe(true)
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

  it('setzt fröhliche Augen standardmäßig eine Stufe höher', () => {
    const lift = (settings: Partial<FaceSettings>) =>
      mount(AvatarFigure, {
        props: { parts: { ...PARTS, FACE: 'eyes_happy' }, face: faceOf(settings) },
      })
        .findAll('[data-layer="FACE"] > g')[0]
        ?.attributes('transform')

    expect(lift({})).toContain('translate(0 -8)')
    expect(lift({ eyeHeight: 3 })).toContain('translate(0 -16)')
    expect(lift({ eyeHeight: 1 })).toContain('translate(0 0)')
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
    expect(transform('NOSE', {})).toContain('scale(0.8)')
    expect(transform('NOSE', { noseSize: 1 })).toContain('scale(0.64)')
    expect(transform('NOSE', { noseSize: 3 })).toContain('scale(1)')
  })

  it('zeichnet die Schuhe unter der Kleidung und die Frisur darüber', () => {
    const order = layers(mount(AvatarFigure, { props: { parts: PARTS } }))

    expect(order.indexOf('SHOES')).toBeLessThan(order.indexOf('OUTFIT'))
    expect(order.indexOf('HAIR_FRONT')).toBeGreaterThan(order.indexOf('OUTFIT'))
    expect(order.indexOf('HAIR_BACK')).toBeLessThan(order.indexOf('BODY'))
  })

  it('zeichnet mit `only` nur eine Ebene im Ausschnitt dieser Ebene', () => {
    const frame = mount(AvatarFigure, { props: { parts: PARTS, only: 'FRAME' } })
    const body = mount(AvatarFigure, { props: { parts: PARTS, only: 'BODY' } })

    expect(layers(frame)).toEqual(['FRAME'])
    expect(frame.attributes('viewBox')).toBe('0 0 432 576')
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
})
