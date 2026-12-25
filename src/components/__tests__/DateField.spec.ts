import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'

import { toDay } from '@/composables/useFormat'
import { setLocale } from '@/i18n'
import { de } from '@/i18n/de'
import { en } from '@/i18n/en'

import DateField from '../DateField.vue'

function mountField(initial: string, max: string | null = null) {
  const value = ref(initial)
  const wrapper = mount(DateField, {
    props: {
      label: 'Gesehen am',
      max,
      modelValue: value.value,
      'onUpdate:modelValue': (day: string) => {
        value.value = day
        void wrapper.setProps({ modelValue: day })
      },
    },
  })
  return { wrapper, value }
}

describe('DateField', () => {
  it('zeigt den Tag als TT.MM.JJJJ und liefert ihn als Kalendertag', async () => {
    const { wrapper, value } = mountField('2026-12-01')
    const input = wrapper.get<HTMLInputElement>('input')

    expect(input.element.value).toBe('01.12.2026')
    await input.setValue('24.12.2025')
    expect(value.value).toBe('2025-12-24')
  })

  it('meldet ungültige Daten erst nach dem Verlassen des Feldes', async () => {
    const { wrapper, value } = mountField('2026-12-01')
    const input = wrapper.get<HTMLInputElement>('input')

    await input.setValue('31.02.2026')
    expect(value.value).toBe('')
    expect(input.element.value).toBe('31.02.2026')
    expect(wrapper.text()).not.toContain(de.dateField.invalid)
    await input.trigger('blur')
    expect(wrapper.text()).toContain(de.dateField.invalid)
    expect(input.attributes('aria-invalid')).toBe('true')
  })

  it('lehnt Tage nach dem Höchstdatum ab', async () => {
    const { wrapper, value } = mountField('2026-12-01', '2026-12-19')

    await wrapper.get('input').setValue('20.12.2026')
    expect(value.value).toBe('')
    expect(wrapper.text()).toContain(de.dateField.future)
  })

  it('setzt per Knopf heute oder gestern', async () => {
    const { wrapper, value } = mountField('2026-01-01')
    const [today, yesterday] = wrapper.findAll('button')
    const date = new Date()

    await today?.trigger('click')
    expect(value.value).toBe(toDay(date))
    date.setDate(date.getDate() - 1)
    await yesterday?.trigger('click')
    expect(value.value).toBe(toDay(date))
  })

  it('nutzt auf Englisch DD/MM/YYYY', () => {
    setLocale('en')
    const { wrapper } = mountField('2026-03-04')

    expect(wrapper.get<HTMLInputElement>('input').element.value).toBe('04/03/2026')
    expect(wrapper.get('input').attributes('placeholder')).toBe(en.dateField.placeholder)
    expect(wrapper.text()).toContain(en.dateField.today)
  })
})
