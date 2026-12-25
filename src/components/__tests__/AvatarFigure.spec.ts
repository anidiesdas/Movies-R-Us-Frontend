import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { type FaceSettings, faceOf, LAYERS } from '@/composables/useAvatar'

import AvatarFigure from '../AvatarFigure.vue'

const PARTS = {
  BACKGROUND: 'background_drive_in',
  AURA: 'aura_sparkle',
  BODY: 'body_4',
  FACE: 'eyes_dot',
  NOSE: 'nose_round',
  MOUTH: 'mouth_smile',
  SHOES: 'shoes_sneaker_green',
  OUTFIT: 'outfit_sweater_blue_jeans',
  HAIR_FRONT: 'hair_popcorn_bun',
  FRAME: 'frame_gold_reel',
  STATUS: 'status_popcorn',
}

describe('AvatarFigure', () => {
  it('zeichnet die gewählten Ebenen von hinten nach vorne', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS } })

    const order = wrapper.findAll('[data-layer]').map((layer) => layer.attributes('data-layer'))
    expect(order).toEqual([
      'BACKGROUND',
      'AURA',
      'BODY',
      'FACE',
      'NOSE',
      'MOUTH',
      'SHOES',
      'OUTFIT',
      'FRAME',
      'STATUS',
    ])
    expect(order).toEqual(LAYERS.filter((layer) => order.includes(layer)))
    expect(wrapper.find('.avatar-figure__screen').exists()).toBe(true)
    expect(wrapper.get('[data-layer="BODY"]').attributes('href')).toContain('body-4')
    expect(wrapper.get('[data-layer="OUTFIT"]').attributes('href')).toContain(
      'outfit-sweater-blue-jeans',
    )
    expect(wrapper.find('.avatar-figure__frame--gold-reel').exists()).toBe(true)
    expect(wrapper.findAll('.avatar-figure__popcorn')).toHaveLength(5)
  })

  it('ist ohne Beschriftung für Screenreader ausgeblendet, mit Beschriftung ein Bild', () => {
    const hidden = mount(AvatarFigure, { props: { parts: {} } })
    expect(hidden.attributes('aria-hidden')).toBe('true')

    const labelled = mount(AvatarFigure, { props: { parts: {}, label: 'Avatar von @ani' } })
    expect(labelled.attributes('role')).toBe('img')
    expect(labelled.attributes('aria-label')).toBe('Avatar von @ani')
  })

  it('zeichnet ohne Auswahl die Figur im Studio, ohne freiwillige Ebenen', () => {
    const pair = defineComponent({
      render: () => h('div', [h(AvatarFigure, { parts: {} }), h(AvatarFigure, { parts: {} })]),
    })
    const wrapper = mount(pair)
    const [first, second] = wrapper.findAll('clipPath')

    expect(wrapper.get('[data-layer="BACKGROUND"]').attributes('href')).toContain(
      'background-studio-cream',
    )
    expect(wrapper.get('[data-layer="BODY"]').attributes('href')).toContain('body-3')
    expect(wrapper.find('[data-layer="FRAME"]').exists()).toBe(false)
    expect(first?.attributes('id')).not.toBe(second?.attributes('id'))
  })

  it('zeigt im Kopf-Ausschnitt nur den Kopf mit rundem Rahmen', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS, crop: 'head' } })

    // Etwas höher als der Kopf, damit auch hohe Frisuren wie die Tolle ganz zu sehen sind
    expect(wrapper.attributes('viewBox')).toBe('106 40 220 220')
    expect(wrapper.find('circle.avatar-figure__frame').exists()).toBe(true)
  })

  it('zeichnet die Augen als zwei Hälften und verschiebt sie je Stufe', () => {
    const eyes = (settings: Partial<FaceSettings>) => {
      const wrapper = mount(AvatarFigure, { props: { parts: PARTS, face: faceOf(settings) } })
      const [left, right] = wrapper.findAll('[data-layer="FACE"] svg')
      return {
        left: Number(left?.attributes('x')),
        right: Number(right?.attributes('x')),
        y: Number(left?.attributes('y')),
        width: Number(left?.attributes('width')),
        href: wrapper.get('[data-layer="FACE"] image').attributes('href'),
      }
    }
    const middle = eyes({ eyeHeight: 2, eyeSpacing: 2, eyeSize: 2 })
    const wide = eyes({ eyeHeight: 2, eyeSpacing: 3, eyeSize: 2 })
    const high = eyes({ eyeHeight: 3, eyeSpacing: 2, eyeSize: 2 })
    const big = eyes({ eyeHeight: 2, eyeSpacing: 2, eyeSize: 3 })

    expect(middle.href).toContain('eyes-dot')
    expect(wide.right - wide.left).toBeGreaterThan(middle.right - middle.left)
    expect(wide.y).toBe(middle.y)
    expect(high.y).toBeLessThan(middle.y)
    expect(high.left).toBe(middle.left)
    expect(big.width).toBeGreaterThan(middle.width)
  })

  it('zeichnet den Mund und verschiebt ihn je Stufe', () => {
    const mouth = (settings: Partial<FaceSettings>) => {
      const wrapper = mount(AvatarFigure, { props: { parts: PARTS, face: faceOf(settings) } })
      const image = wrapper.get('[data-layer="MOUTH"]')
      return {
        y: Number(image.attributes('y')) + Number(image.attributes('height')) / 2,
        width: Number(image.attributes('width')),
        href: image.attributes('href'),
      }
    }
    const middle = mouth({})

    expect(middle.href).toContain('mouth-smile')
    expect(mouth({ mouthHeight: 3 }).y).toBeLessThan(middle.y)
    expect(mouth({ mouthHeight: 3 }).width).toBe(middle.width)
    expect(mouth({ mouthSize: 1 }).width).toBeLessThan(middle.width)
    expect(mouth({ mouthSize: 1 }).y).toBeCloseTo(middle.y)
  })

  it('zeichnet die Nase im Hautton der Figur und verschiebt sie je Stufe', () => {
    const nose = (parts: Record<string, string>, settings: Partial<FaceSettings> = {}) => {
      const wrapper = mount(AvatarFigure, { props: { parts, face: faceOf(settings) } })
      const image = wrapper.find('[data-layer="NOSE"]')
      return image.exists()
        ? {
            y: Number(image.attributes('y')) + Number(image.attributes('height')) / 2,
            width: Number(image.attributes('width')),
            href: image.attributes('href') ?? '',
          }
        : null
    }
    const middle = nose(PARTS)

    expect(middle?.href).toContain('nose-round-4')
    expect(nose({ ...PARTS, BODY: 'body_1', NOSE: 'nose_oval' })?.href).toContain('nose-oval-1')
    expect(nose({ ...PARTS, NOSE: '' })).toBeNull()
    expect(nose(PARTS, { noseHeight: 1 })?.y).toBeGreaterThan(middle?.y ?? 0)
    expect(nose(PARTS, { noseSize: 3 })?.width).toBeGreaterThan(middle?.width ?? 0)
  })

  it('zeichnet die Schuhe unter der Kleidung', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS } })
    const layers = wrapper.findAll('[data-layer]').map((layer) => layer.attributes('data-layer'))

    expect(wrapper.get('[data-layer="SHOES"]').attributes('href')).toContain('shoes-sneaker-green')
    expect(layers.indexOf('SHOES')).toBeLessThan(layers.indexOf('OUTFIT'))
  })

  it('zeichnet mit `only` nur eine Ebene, z. B. für die Auswahl', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS, only: 'FRAME' } })

    expect(wrapper.findAll('[data-layer]').map((layer) => layer.attributes('data-layer'))).toEqual([
      'FRAME',
    ])
  })

  it('übergeht Teile ohne Grafik, z. B. Frisuren vor den 3D-Grafiken', () => {
    const wrapper = mount(AvatarFigure, {
      props: { parts: { ...PARTS, HAIR_BACK: 'hair_back_long', PET: 'pet_cat' } },
    })

    expect(wrapper.find('[data-layer="HAIR_BACK"]').exists()).toBe(false)
    expect(wrapper.find('[data-layer="PET"]').exists()).toBe(false)
  })
})
