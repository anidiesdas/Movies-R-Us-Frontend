import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'

import XpToast from '@/components/XpToast.vue'
import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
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
    expect(toast.text()).toContain(de.badges.earnedToast('Erster Film'))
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

  it('meldet genau die gewonnenen XP und einen Aufstieg, nach 3,5 Sekunden nichts mehr', async () => {
    const harness = createHarness()
    await harness.signIn()
    const progress = useProgressStore(harness.pinia)
    const answers = [
      { xp: 95, level: 1 },
      { xp: 105, level: 2 },
      { xp: 107, level: 2 },
    ]
    server.use(
      http.get('*/api/me/progress', () => HttpResponse.json(answers.shift())),
      http.get('*/api/me/badges', () => HttpResponse.json([])),
    )
    await progress.refresh()
    expect(progress.lastGain).toBeNull()
    vi.useFakeTimers()

    try {
      // 95 → 105 XP: Level 2 beginnt bei 50 × 2 × 1 = 100 XP
      await progress.refresh()
      expect(progress.lastGain).toBe(10)
      expect(progress.levelUp).toBe(2)
      const toast = mount(XpToast, { global: { plugins: [harness.pinia, harness.router] } })
      expect(toast.text()).toContain('+10 XP')
      expect(toast.text()).toContain('Level 2 erreicht!')
      toast.unmount()

      // Nochmal gesehen: +2 XP ohne Aufstieg
      await progress.refresh()
      expect(progress.lastGain).toBe(2)
      expect(progress.levelUp).toBeNull()

      vi.advanceTimersByTime(3499)
      expect(progress.lastGain).toBe(2)
      vi.advanceTimersByTime(1)
      expect(progress.lastGain).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('meldet weniger XP (Eintrag gelöscht) und Fehler nicht', async () => {
    const harness = createHarness()
    await harness.signIn()
    const progress = useProgressStore(harness.pinia)
    const answers = [
      { xp: 40, level: 1 },
      { xp: 25, level: 1 },
    ]
    server.use(
      http.get('*/api/me/progress', () =>
        answers.length > 0 ? HttpResponse.json(answers.shift()) : HttpResponse.error(),
      ),
      http.get('*/api/me/badges', () => HttpResponse.json([])),
    )
    await progress.refresh()

    await progress.refresh()
    expect(progress.lastGain).toBeNull()
    expect(progress.progress?.xp).toBe(25)

    await progress.refresh()
    expect(progress.lastGain).toBeNull()
    expect(progress.progress?.xp).toBe(25)
  })
})
