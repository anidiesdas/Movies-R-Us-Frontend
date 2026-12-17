import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import App from '../App.vue'
import router from '../router'

describe('App', () => {
  it('zeigt Kopfzeile und Startseite', async () => {
    await router.push('/')
    await router.isReady()

    const wrapper = mount(App, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.get('h1').text()).toBe('Willkommen bei Movies "R" Us')
  })
})
