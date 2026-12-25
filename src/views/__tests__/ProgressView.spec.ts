import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { createHarness, db, settle, useMockServer } from '@/__tests__/harness'

import ProgressView from '../ProgressView.vue'

useMockServer()

async function open() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(ProgressView)
  await settle()
  return wrapper
}

describe('ProgressView', () => {
  it('zeigt Level, XP und was bis zum nächsten Level fehlt', async () => {
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.progress.level(1))
    expect(wrapper.text()).toContain(de.progress.xpTotal(15))
    expect(wrapper.text()).toContain(de.progress.toNext(85, 2))
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('15')
    wrapper.unmount()
  })

  it('zeigt das Spielfeld der Welt mit aktuellem Feld und Belohnungsfeldern', async () => {
    db.bonusXp.set(1, 1000)
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.progress.world(1, 'Kinosaal'))
    const fields = wrapper.findAll('.progress-view__field')
    expect(fields).toHaveLength(10)
    // 1015 XP: Level 5 (ab 1000 XP)
    expect(fields[4]?.attributes('aria-current')).toBe('step')
    expect(fields[4]?.classes()).toContain('progress-view__field--reward')
    expect(fields.filter((field) => field.classes('progress-view__field--done'))).toHaveLength(4)
    wrapper.unmount()
  })

  it('zeigt in Welt 2 die Felder 11 bis 20', async () => {
    db.bonusXp.set(1, 5500)
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.progress.world(2, 'Autokino'))
    expect(wrapper.findAll('.progress-view__field-number').map((field) => field.text())[0]).toBe(
      '11',
    )
    wrapper.unmount()
  })
})
