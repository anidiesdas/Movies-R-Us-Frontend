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

  it('zeigt im Normalfall nur den Punkt; der Text steht für Screenreader und als Tooltip da', async () => {
    const wrapper = mountWith(() =>
      Promise.resolve({ data: { name: 'x', version: '1.0.0', time: '' } }),
    )

    await flushPromises()

    expect(wrapper.get('[role="status"]').attributes('title')).toBe(
      'Mit dem Server verbunden (1.0.0)',
    )
    expect(wrapper.get('[role="status"] > span:not([aria-hidden])').classes()).toContain(
      'visually-hidden',
    )
  })

  it('meldet, wenn der Server nicht erreichbar ist', async () => {
    const wrapper = mountWith(() => Promise.reject(new Error('down')))

    await flushPromises()

    expect(wrapper.text()).toContain('Server nicht erreichbar')
    // Eine Störung steht sichtbar da
    expect(wrapper.get('[role="status"] > span:not([aria-hidden])').classes()).not.toContain(
      'visually-hidden',
    )
  })
})
