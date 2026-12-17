import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import HomeView from '../HomeView.vue'

describe('HomeView', () => {
  it('begrüßt mit Titel und Einleitung', () => {
    const wrapper = mount(HomeView)

    expect(wrapper.get('h1').text()).toBe('Willkommen bei Movies "R" Us')
    expect(wrapper.text()).toContain('Swipe-Onboarding')
  })
})
