import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import App from '../App.vue'
import type { ApiClient } from '@/api/client'
import { API_CLIENT } from '@/api/injection'
import router from '../router'

describe('App', () => {
  it('zeigt Kopfzeile, Startseite und Verbindungsstatus', async () => {
    const client = {
      get: vi.fn<() => Promise<unknown>>(() =>
        Promise.resolve({ data: { name: 'x', version: '1.0.0', time: '' } }),
      ),
    } as unknown as ApiClient
    await router.push('/')
    await router.isReady()

    const wrapper = mount(App, {
      global: { plugins: [router], provide: { [API_CLIENT as symbol]: client } },
    })
    await flushPromises()

    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.get('h1').text()).toBe('Willkommen bei Movies "R" Us')
    expect(wrapper.text()).toContain('Mit dem Server verbunden')
  })
})
