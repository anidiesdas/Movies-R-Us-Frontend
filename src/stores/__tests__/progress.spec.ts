import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'

import XpToast from '@/components/XpToast.vue'
import { de } from '@/i18n/de'
import { createHarness, db, useMockServer } from '@/__tests__/harness'

import { useProgressStore } from '../progress'

useMockServer()

describe('Fortschritts-Store', () => {
  it('meldet ein neues Abzeichen zusammen mit seinen XP', async () => {
    const harness = createHarness()
    await harness.signIn()
    const progress = useProgressStore(harness.pinia)
    const own = db.entries.get(1) ?? []
    db.entries.set(1, [])
    await progress.refresh()
    expect(progress.badges?.some((badge) => badge.earned)).toBe(false)

    db.entries.set(1, own)
    await progress.refresh()

    expect(progress.newBadges.map((badge) => badge.key)).toEqual(['FIRST_MOVIE'])
    // 10 gesehen + 5 bewertet + 25 für das Abzeichen
    expect(progress.lastGain).toBe(40)
    const toast = mount(XpToast, { global: { plugins: [harness.pinia, harness.router] } })
    expect(toast.text()).toContain(de.badges.earnedToast('Klappe, die Erste!'))
    expect(toast.get('a').attributes('href')).toBe('/progress#badges')
    toast.unmount()
  })

  it('meldet bei der ersten Ladung nichts, auch wenn schon Abzeichen da sind', async () => {
    const harness = createHarness()
    await harness.signIn()
    const progress = useProgressStore(harness.pinia)

    await progress.refresh()

    expect(progress.badges?.find((badge) => badge.key === 'FIRST_MOVIE')?.earned).toBe(true)
    expect(progress.newBadges).toEqual([])
    expect(progress.lastGain).toBeNull()
  })

  it('vergisst Abzeichen beim Zurücksetzen', async () => {
    const harness = createHarness()
    await harness.signIn()
    const progress = useProgressStore(harness.pinia)
    await progress.refresh()

    progress.reset()

    expect(progress.badges).toBeNull()
    expect(progress.newBadges).toEqual([])
  })
})
