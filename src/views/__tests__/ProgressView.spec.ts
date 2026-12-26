import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { server } from '@/mocks/node'
import type { Entry } from '@/api/types'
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
    // 15 XP aus der Filmliste und 25 XP für das Abzeichen „Erster Film“
    expect(wrapper.text()).toContain(de.progress.xpTotal(40))
    expect(wrapper.text()).toContain(de.progress.toNext(60, 2))
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('40')
    wrapper.unmount()
  })

  it('zeigt das Spielfeld der Welt mit aktuellem Feld und Belohnungsfeldern', async () => {
    db.bonusXp.set(1, 1000)
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.progress.world(1, 'Kinosaal'))
    const fields = wrapper.findAll('.progress-view__field')
    expect(fields).toHaveLength(10)
    // 1040 XP: Level 5 (ab 1000 XP)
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

  it('zeigt alle Abzeichen nach Gruppen mit Fortschritt und Hinweis, wie man sie bekommt', async () => {
    const wrapper = await open()

    expect(wrapper.text()).toContain(de.badges.summary(1, 12))
    const groups = wrapper.findAll('.progress-view__group-title').map((title) => title.text())
    expect(groups).toEqual(['Filme', 'Vielfalt', 'Momente', 'Gemeinsam'])
    const first = wrapper.findAll('.badge-card')[0]
    expect(first?.classes()).toContain('badge-card--earned')
    expect(first?.text()).toContain('Erster Film')
    const ten = wrapper.findAll('.badge-card').find((card) => card.text().includes('10 Filme'))
    expect(ten?.text()).toContain(de.milestones.text('MOVIES_WATCHED', 10))
    expect(ten?.text()).toContain(de.badges.progress(1, 10))
    expect(ten?.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('1')
    expect(ten?.text()).toContain(de.badges.reward(de.avatar.parts.outfit_usher_vest ?? ''))
    wrapper.unmount()
  })

  it('zeigt Abzeichen für spätere Funktionen als „Kommt bald“ ohne Balken', async () => {
    const wrapper = await open()

    const quiz = wrapper.findAll('.badge-card').find((card) => card.text().includes('Posterprofi'))
    expect(quiz?.classes()).toContain('badge-card--soon')
    expect(quiz?.text()).toContain(de.badges.comingSoon)
    expect(quiz?.find('[role="progressbar"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('zählt einen Marathon, wenn drei Filme am selben Tag gesehen wurden', async () => {
    const own = db.entries.get(1) ?? []
    const day = own[0]?.watchedOn ?? '2026-11-21'
    const copy = (tmdbId: number, id: number): Entry => ({
      ...(own[0] as Entry),
      id,
      tmdbId,
      watchedOn: day,
    })
    db.entries.set(1, [...own, copy(157336, 901), copy(120, 902)])
    const wrapper = await open()

    const marathon = wrapper.findAll('.badge-card').find((card) => card.text().includes('Marathon'))
    expect(marathon?.classes()).toContain('badge-card--earned')
    wrapper.unmount()
  })

  // Fehler: Lädt der Fortschritt nicht (500/503 oder Netzwerkfehler), zeigt die Seite nur die Meldung,
  // aber keinen Knopf „Nochmal versuchen“ (gefunden von der QS). `it.fails` hält
  // den Befund fest: Der Test wird rot, sobald der Fehler behoben ist; dann `.fails` entfernen.
  it.fails(
    'bietet bei einem Serverfehler „Nochmal versuchen“ an und lädt dann den Fortschritt',
    async () => {
      let fail = true
      server.use(http.get('*/api/me/progress', () => (fail ? HttpResponse.error() : undefined)))
      const wrapper = await open()
      expect(wrapper.get('[role="alert"]').text()).toBe(de.progress.error)

      fail = false
      const retry = wrapper.findAll('button').find((button) => button.text() === de.common.retry)
      expect(retry).toBeDefined()
      await retry?.trigger('click')
      await settle()

      expect(wrapper.text()).toContain(de.progress.level(1))
      wrapper.unmount()
    },
  )
})
