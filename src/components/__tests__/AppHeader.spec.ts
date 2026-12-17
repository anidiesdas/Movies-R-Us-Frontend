import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'

import AppHeader from '../AppHeader.vue'

describe('AppHeader', () => {
  it('zeigt das Logo mit Alternativtext', () => {
    const wrapper = mount(AppHeader, { global: { stubs: { RouterLink: RouterLinkStub } } })

    const logo = wrapper.get('img')

    expect(logo.attributes('alt')).toBe('Movies "R" Us mit dem Wolf-Maskottchen')
  })
})
