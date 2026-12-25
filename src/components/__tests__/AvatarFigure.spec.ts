import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import AvatarFigure from '../AvatarFigure.vue'

const PARTS = {
  BASE: 'base_square',
  SKIN_TONE: 'skin_6',
  HAIR: 'hair_popcorn_bun',
  OUTFIT: 'outfit_usher',
  BACKGROUND: 'background_drive_in',
  FRAME: 'frame_gold_reel',
}

describe('AvatarFigure', () => {
  it('zeichnet die gewählten Teile', () => {
    const wrapper = mount(AvatarFigure, { props: { parts: PARTS } })

    expect(wrapper.classes()).toContain('avatar-figure--skin-6')
    expect(wrapper.find('rect.avatar-figure__skin[rx="16"]').exists()).toBe(true)
    expect(wrapper.findAll('.avatar-figure__popcorn')).toHaveLength(5)
    expect(wrapper.find('.avatar-figure__outfit--usher').exists()).toBe(true)
    expect(wrapper.find('.avatar-figure__screen').exists()).toBe(true)
    expect(wrapper.find('.avatar-figure__frame--gold').exists()).toBe(true)
  })

  it('ist ohne Beschriftung für Screenreader ausgeblendet, mit Beschriftung ein Bild', () => {
    const hidden = mount(AvatarFigure, { props: { parts: {} } })
    expect(hidden.attributes('aria-hidden')).toBe('true')

    const labelled = mount(AvatarFigure, { props: { parts: {}, label: 'Avatar von @ani' } })
    expect(labelled.attributes('role')).toBe('img')
    expect(labelled.attributes('aria-label')).toBe('Avatar von @ani')
  })

  it('zeichnet ohne Auswahl den Standard-Avatar mit eigener Clip-ID je Figur', () => {
    const pair = defineComponent({
      render: () => h('div', [h(AvatarFigure, { parts: {} }), h(AvatarFigure, { parts: {} })]),
    })
    const wrapper = mount(pair)
    const [first, second] = wrapper.findAll('clipPath')

    expect(wrapper.find('.avatar-figure__curtain').exists()).toBe(true)
    expect(wrapper.find('.avatar-figure__outfit--hoodie').exists()).toBe(true)
    expect(first?.attributes('id')).not.toBe(second?.attributes('id'))
  })
})
