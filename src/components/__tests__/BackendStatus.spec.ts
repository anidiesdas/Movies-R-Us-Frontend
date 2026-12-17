import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import BackendStatus from '../BackendStatus.vue'
import type { ApiClient } from '@/api/client'
import { API_CLIENT } from '@/api/injection'

function mountWith(get: () => Promise<unknown>) {
  const client = { get: vi.fn<() => Promise<unknown>>(get) } as unknown as ApiClient
  return mount(BackendStatus, { global: { provide: { [API_CLIENT as symbol]: client } } })
}

describe('BackendStatus', () => {
  it('zeigt die Version, wenn der Server antwortet', async () => {
    const wrapper = mountWith(() =>
      Promise.resolve({ data: { name: 'x', version: '1.0.0', time: '' } }),
    )

    await flushPromises()

    expect(wrapper.text()).toContain('Mit dem Server verbunden')
    expect(wrapper.text()).toContain('1.0.0')
  })

  it('meldet, wenn der Server nicht erreichbar ist', async () => {
    const wrapper = mountWith(() => Promise.reject(new Error('down')))

    await flushPromises()

    expect(wrapper.text()).toContain('Server nicht erreichbar')
  })
})
