import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import { MASCOTS } from '@/assets/brand/mascot'

import BrandMascot from '../BrandMascot.vue'
import EmptyState from '../EmptyState.vue'

describe('BrandMascot', () => {
  it('zeigt die gewählte Pose als Schmuck ohne Alternativtext', () => {
    const image = mount(BrandMascot, { props: { pose: 'popcorn' } }).get('img')

    expect(image.attributes('src')).toBe(MASCOTS.popcorn)
    expect(image.attributes('alt')).toBe('')
  })

  it('hat für jede Pose ein eigenes Bild', () => {
    const sources = Object.values(MASCOTS)

    expect(new Set(sources).size).toBe(sources.length)
  })
})

describe('EmptyState', () => {
  it('zeigt ohne Angabe die nachdenkliche Fledermaus', () => {
    const wrapper = mount(EmptyState, { props: { text: 'Nichts gefunden' } })

    expect(wrapper.get('img').attributes('src')).toBe(MASCOTS.thinking)
    expect(wrapper.text()).toContain('Nichts gefunden')
  })

  it('zeigt die angegebene Pose', () => {
    const wrapper = mount(EmptyState, { props: { text: 'Leer', pose: 'snacks' } })

    expect(wrapper.get('img').attributes('src')).toBe(MASCOTS.snacks)
  })
})
