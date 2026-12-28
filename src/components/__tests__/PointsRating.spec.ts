import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'

import { de } from '@/i18n/de'

import PointsRating from '../PointsRating.vue'

type Wrapper = ReturnType<typeof mount<typeof PointsRating>>

function step(wrapper: Wrapper, value: number) {
  return wrapper.get(`[data-value="${String(value)}"]`)
}

function filled(wrapper: Wrapper): number[] {
  return wrapper
    .findAll('.points-rating__step--filled')
    .map((button) => Number(button.attributes('data-value')))
}

describe('PointsRating', () => {
  it('bietet elf Stufen von 0 bis 10 Punkten mit Namen für Screenreader', () => {
    const wrapper = mount(PointsRating, { props: { label: 'Parasite bewerten' } })

    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Parasite bewerten')
    expect(wrapper.findAll('button')).toHaveLength(11)
    expect(step(wrapper, 0).attributes('aria-label')).toBe(de.tracker.points(0))
    expect(step(wrapper, 10).attributes('aria-label')).toBe(de.tracker.points(10))
    expect(wrapper.get('.points-rating__value').text()).toBe(de.tracker.pointsHint)
    // Nur ein Knopf ist per Tab-Taste erreichbar, die Mitte der Leiste
    expect(wrapper.findAll('button[tabindex="0"]').map((b) => b.attributes('data-value'))).toEqual([
      '5',
    ])
    wrapper.unmount()
  })

  it('bewertet per Tipp, füllt die Leiste bis dahin und zeigt die XP', async () => {
    const wrapper = mount(PointsRating, { props: { label: 'Parasite bewerten', xp: 4 } })

    await step(wrapper, 7).trigger('click')

    expect(wrapper.emitted('rate')).toEqual([[7]])
    expect(filled(wrapper)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(wrapper.get('.points-rating__value').text()).toBe(de.tracker.points(7))
    expect(wrapper.get('.points-rating__burst').text()).toBe(de.xp.gained(4))
    expect(wrapper.get('.points-rating__burst').attributes('aria-hidden')).toBe('true')
    wrapper.unmount()
  })

  it('zeigt beim Darüberfahren eine Vorschau, ohne zu bewerten', async () => {
    const wrapper = mount(PointsRating, { props: { label: 'Parasite bewerten' } })

    await step(wrapper, 3).trigger('pointerenter')
    expect(filled(wrapper)).toEqual([0, 1, 2, 3])
    expect(wrapper.emitted('rate')).toBeUndefined()

    await wrapper.get('.points-rating__bar').trigger('pointerleave')
    expect(filled(wrapper)).toEqual([])
    wrapper.unmount()
  })

  it('bewegt mit den Pfeiltasten nur Fokus und Vorschau, Enter bewertet', async () => {
    const wrapper = mount(PointsRating, {
      props: { label: 'Parasite bewerten' },
      attachTo: document.body,
    })

    await step(wrapper, 5).trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(step(wrapper, 6).element)
    expect(wrapper.get('.points-rating__value').text()).toBe(de.tracker.points(6))
    expect(wrapper.emitted('rate')).toBeUndefined()

    await step(wrapper, 6).trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(step(wrapper, 10).element)
    await step(wrapper, 10).trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(step(wrapper, 10).element)
    await step(wrapper, 10).trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(step(wrapper, 0).element)
    await step(wrapper, 0).trigger('keydown', { key: 'ArrowLeft' })
    expect(step(wrapper, 0).attributes('tabindex')).toBe('0')

    // Enter löst bei Knöpfen einen Klick aus
    await step(wrapper, 0).trigger('click')
    expect(wrapper.emitted('rate')).toEqual([[0]])
    wrapper.unmount()
  })

  it('bewertet nicht, solange die Leiste gesperrt ist', async () => {
    const wrapper = mount(PointsRating, { props: { label: 'Parasite bewerten', disabled: true } })

    await step(wrapper, 9).trigger('click')

    expect(wrapper.emitted('rate')).toBeUndefined()
    expect(wrapper.findAll('button:disabled')).toHaveLength(11)
    wrapper.unmount()
  })
})
