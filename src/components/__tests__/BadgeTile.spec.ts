import { afterEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'

import { de } from '@/i18n/de'
import { createHarness, useMockServer } from '@/__tests__/harness'

import BadgeTile from '../BadgeTile.vue'

useMockServer()

let wrapper: VueWrapper

function mount() {
  wrapper = createHarness().mount(BadgeTile, { badge: null })
  return { button: wrapper.get('button'), tooltip: wrapper.get('[role="tooltip"]') }
}

const display = () => (wrapper.get('[role="tooltip"]').element as HTMLElement).style.display

afterEach(() => {
  wrapper.unmount()
  vi.restoreAllMocks()
})

describe('BadgeTile', () => {
  it('zeigt den Tooltip beim Zeigen und blendet ihn danach wieder aus', async () => {
    const { button, tooltip } = mount()
    expect(display()).toBe('none')
    expect(button.attributes('aria-describedby')).toBe(tooltip.attributes('id'))
    expect(tooltip.text()).toBe(de.badges.secretHint)

    await wrapper.trigger('mouseenter')
    expect(display()).toBe('')
    await wrapper.trigger('mouseleave')
    expect(display()).toBe('none')
  })

  it('öffnet per Tastatur und schließt mit Escape', async () => {
    const { button } = mount()

    await button.trigger('focus')
    expect(display()).toBe('')
    await button.trigger('keydown', { key: 'a' })
    expect(display()).toBe('')
    await button.trigger('keydown', { key: 'Escape' })
    expect(display()).toBe('none')
  })

  it('öffnet beim Antippen und schließt beim Tippen daneben', async () => {
    const { button } = mount()

    await button.trigger('click')
    await button.trigger('pointerdown')
    expect(display()).toBe('')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(display()).toBe('none')
  })

  it('schiebt den Tooltip am Rand zurück in den Bildschirm', async () => {
    const { tooltip } = mount()
    vi.spyOn(tooltip.element, 'getBoundingClientRect').mockReturnValue(new DOMRect(-40, 0, 240, 80))

    await wrapper.trigger('mouseenter')
    await wrapper.vm.$nextTick()

    expect((tooltip.element as HTMLElement).style.getPropertyValue('--badge-tile-shift')).toBe(
      '48px',
    )
  })
})
