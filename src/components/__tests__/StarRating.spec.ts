import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'

import { de } from '@/i18n/de'

import StarRating from '../StarRating.vue'

type Wrapper = ReturnType<typeof mount<typeof StarRating>>

function half(wrapper: Wrapper, value: number) {
  return wrapper.get(`[data-value="${String(value)}"]`)
}

function fills(wrapper: Wrapper): string[] {
  return wrapper.findAll('.star-rating__star').map((star) => star.classes().join(' '))
}

describe('StarRating', () => {
  it('bietet zehn Werte in halben Schritten mit Namen für Screenreader', () => {
    const wrapper = mount(StarRating, { props: { label: 'Parasite bewerten' } })

    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Parasite bewerten')
    expect(wrapper.findAll('button')).toHaveLength(10)
    expect(half(wrapper, 0.5).attributes('aria-label')).toBe(de.tracker.stars(0.5))
    expect(half(wrapper, 5).attributes('aria-label')).toBe(de.tracker.stars(5))
    // Nur ein Knopf ist per Tab-Taste erreichbar
    expect(wrapper.findAll('button[tabindex="0"]')).toHaveLength(1)
  })

  it('bewertet per Tipp und füllt die Sterne bis dahin, den letzten halb', async () => {
    const wrapper = mount(StarRating, { props: { label: 'Parasite bewerten' } })

    await half(wrapper, 3.5).trigger('click')

    expect(wrapper.emitted('rate')).toEqual([[3.5]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[3.5]])
    const stars = fills(wrapper)
    expect(stars[2]).toContain('star-rating__star--full')
    expect(stars[3]).toContain('star-rating__star--half')
    expect(stars[4]).toContain('star-rating__star--empty')
    expect(half(wrapper, 3.5).attributes('aria-pressed')).toBe('true')
  })

  it('zeigt beim Darüberfahren die Bewertung vorher und vergisst sie danach', async () => {
    const wrapper = mount(StarRating, { props: { label: 'Parasite bewerten', modelValue: 1 } })

    await half(wrapper, 5).trigger('mouseenter')
    expect(wrapper.findAll('.star-rating__star--full')).toHaveLength(5)
    await half(wrapper, 5).trigger('mouseleave')
    expect(wrapper.findAll('.star-rating__star--full')).toHaveLength(1)
  })

  it('bewegt mit den Pfeiltasten nur Fokus und Vorschau, erst Enter bewertet', async () => {
    const wrapper = mount(StarRating, {
      props: { label: 'Parasite bewerten' },
      attachTo: document.body,
    })

    await half(wrapper, 3).trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('rate')).toBeUndefined()
    expect(document.activeElement).toBe(half(wrapper, 3.5).element)
    expect(fills(wrapper)[3]).toContain('star-rating__star--half')

    await half(wrapper, 3.5).trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(half(wrapper, 5).element)
    await half(wrapper, 5).trigger('click')
    expect(wrapper.emitted('rate')).toEqual([[5]])
    wrapper.unmount()
  })

  it('sperrt alle Werte, solange gespeichert wird', () => {
    const wrapper = mount(StarRating, { props: { label: 'Parasite bewerten', disabled: true } })

    expect(wrapper.findAll('button:disabled')).toHaveLength(10)
  })
})
