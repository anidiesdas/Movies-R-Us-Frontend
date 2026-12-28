import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { CosmeticCategory, CosmeticPlacement } from '@/api/types'
import { de } from '@/i18n/de'

import AdminCosmeticPlacement from '../AdminCosmeticPlacement.vue'

function open(category: CosmeticCategory, cosmeticKey: string, placement?: CosmeticPlacement) {
  const updates: CosmeticPlacement[] = []
  const wrapper = mount(AdminCosmeticPlacement, {
    props: {
      category,
      cosmeticKey,
      modelValue: placement ?? { height: 0, size: 100, spacing: 0 },
      'onUpdate:modelValue': (value: CosmeticPlacement) => {
        updates.push(value)
        void wrapper.setProps({ modelValue: value })
      },
    },
  })
  return { wrapper, updates }
}

function field(wrapper: ReturnType<typeof open>['wrapper'], label: string) {
  const match = wrapper.findAll('label').find((candidate) => candidate.text() === label)
  if (!match) {
    throw new Error(`Feld ${label} fehlt`)
  }
  return match.get('input')
}

const texts = de.admin.cosmetics.placement

describe('AdminCosmeticPlacement', () => {
  it('zeigt bei Augenbrauen drei Felder und alle drei Stufen', () => {
    const { wrapper } = open('EYEBROWS', 'brows_soft')

    expect(wrapper.get('legend').text()).toBe(texts.title)
    expect(wrapper.findAll('input[type="number"]')).toHaveLength(3)
    expect(wrapper.findAll('[role="img"]').map((image) => image.attributes('aria-label'))).toEqual([
      texts.level(1),
      texts.level(2),
      texts.level(3),
    ])
  })

  it('zeigt bei Brillen Höhe und Größe mit allen drei Stufen', () => {
    const { wrapper } = open('FACE_ACCESSORY', 'glasses_round')

    expect(wrapper.findAll('input[type="number"]')).toHaveLength(2)
    expect(wrapper.findAll('[role="img"]')).toHaveLength(3)
  })

  it('zeigt Frisuren und Kopfbedeckungen nur auf der Standardstufe mit ganzer Figur', () => {
    for (const [category, key] of [
      ['HAIR_FRONT', 'hair_bob'],
      ['HEADWEAR', 'headwear_cap'],
    ] as const) {
      const { wrapper } = open(category, key)

      expect(wrapper.findAll('input[type="number"]')).toHaveLength(2)
      const previews = wrapper.findAll('[role="img"]')
      expect(previews).toHaveLength(1)
      expect(previews[0]?.attributes('aria-label')).toBe(texts.preview)
      wrapper.unmount()
    }
  })

  it('begrenzt Werte, rundet und lässt leere oder ungültige Eingaben beim alten Wert', async () => {
    const { wrapper, updates } = open('NOSE', 'nose_dot', { height: 4, size: 80, spacing: 0 })

    const size = field(wrapper, texts.size)
    await size.setValue('500')
    const height = field(wrapper, texts.height)
    await height.setValue('-12.6')
    await height.setValue('')

    expect(updates).toEqual([
      { height: 4, size: 200, spacing: 0 },
      { height: -13, size: 200, spacing: 0 },
    ])
  })

  it('setzt mit „Wie gezeichnet“ auf die Zeichnung zurück', async () => {
    const { wrapper, updates } = open('MOUTH', 'mouth_smile', { height: 10, size: 120, spacing: 0 })

    const reset = wrapper.findAll('button').find((button) => button.text() === texts.reset)
    await reset?.trigger('click')

    expect(updates).toEqual([{ height: 0, size: 100, spacing: 0 }])
  })
})
