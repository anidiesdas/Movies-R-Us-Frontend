import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { LAYERS } from '@/composables/useAvatar'

import AvatarFigure from '../AvatarFigure.vue'

const PARTS = {
  BACKGROUND: 'background_drive_in',
  AURA: 'aura_sparkle',
  BODY: 'body_male_4',
  FACE: 'face_friendly',
  OUTFIT: 'outfit_sweater_blue_jeans',
  HAIR_FRONT: 'hair_popcorn_bun',
  FRAME: 'frame_gold_reel',
  STATUS: 'status_popcorn',
}

describe('AvatarFigure', () => {
  it('zeichnet die gewählten Ebenen von hinten nach vorne', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS } })

    const order = wrapper.findAll('[data-layer]').map((layer) => layer.attributes('data-layer'))
    expect(order).toEqual(['BACKGROUND', 'AURA', 'BODY', 'OUTFIT', 'FRAME', 'STATUS'])
    expect(order).toEqual(LAYERS.filter((layer) => order.includes(layer)))
    expect(wrapper.find('.avatar-figure__screen').exists()).toBe(true)
    expect(wrapper.get('[data-layer="BODY"]').attributes('href')).toContain('body-male-4')
    // Kleidung passt zur Figur
    expect(wrapper.get('[data-layer="OUTFIT"]').attributes('href')).toContain(
      'outfit-sweater-blue-jeans-male',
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

  it('zeichnet ohne Auswahl die weibliche Figur im Kinosaal, ohne freiwillige Ebenen', () => {
    const pair = defineComponent({
      render: () => h('div', [h(AvatarFigure, { parts: {} }), h(AvatarFigure, { parts: {} })]),
    })
    const wrapper = mount(pair)
    const [first, second] = wrapper.findAll('clipPath')

    expect(wrapper.find('.avatar-figure__curtain').exists()).toBe(true)
    expect(wrapper.get('image').attributes('href')).toContain('body-female')
    expect(wrapper.find('[data-layer="FRAME"]').exists()).toBe(false)
    expect(first?.attributes('id')).not.toBe(second?.attributes('id'))
  })

  it('zeigt im Kopf-Ausschnitt nur den Kopf mit rundem Rahmen', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS, crop: 'head' } })

    expect(wrapper.attributes('viewBox')).toBe('106 56 220 220')
    expect(wrapper.find('circle.avatar-figure__frame').exists()).toBe(true)
  })

  it('übergeht Teile ohne Grafik, z. B. Frisuren vor den 3D-Grafiken', () => {
    const wrapper = mount(AvatarFigure, {
      props: { parts: { ...PARTS, HAIR_BACK: 'hair_back_long', PET: 'pet_cat' } },
    })

    expect(wrapper.find('[data-layer="HAIR_BACK"]').exists()).toBe(false)
    expect(wrapper.find('[data-layer="PET"]').exists()).toBe(false)
  })
})
