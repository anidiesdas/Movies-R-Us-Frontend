import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { createHarness, db, settle, useMockServer, visit } from '@/__tests__/harness'
import { useProgressStore } from '@/stores/progress'

import AvatarView from '../AvatarView.vue'
import App from '../../App.vue'

useMockServer()

async function open(path = '/avatar') {
  const harness = createHarness()
  await harness.signIn()
  await useProgressStore(harness.pinia).load()
  await harness.router.push(path)
  const wrapper = harness.mount(AvatarView)
  await settle()
  return { harness, wrapper }
}

type Wrapper = Awaited<ReturnType<typeof open>>['wrapper']

async function pick(wrapper: Wrapper, id: string) {
  await wrapper.get(`#${id}`).setValue(true)
  await settle()
}

function saveButton(wrapper: Wrapper) {
  const button = wrapper.findAll('button').find((b) => b.text().includes(de.avatar.save))
  if (!button) {
    throw new Error('Knopf „Avatar speichern“ fehlt')
  }
  return button
}

describe('AvatarView', () => {
  it('schlägt ohne Avatar einen Starter-Avatar vor und nennt die XP', async () => {
    const { wrapper } = await open()

    expect(wrapper.text()).toContain(de.avatar.suggestion)
    expect(wrapper.text()).toContain(de.avatar.firstXpHint(25))
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(de.avatar.previewLabel)
    expect(wrapper.get<HTMLInputElement>('#avatar-part-base_round').element.checked).toBe(true)
    // Zubehör gibt es durch die Abzeichen; es ist freiwillig und startet mit „Ohne“
    await pick(wrapper, 'avatar-category-ACCESSORY')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-none-ACCESSORY').element.checked).toBe(true)
    wrapper.unmount()
  })

  it('speichert die Auswahl und gibt beim ersten Mal 25 XP', async () => {
    const { harness, wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR')
    await pick(wrapper, 'avatar-part-hair_curly')
    await pick(wrapper, 'avatar-category-SKIN_TONE')
    await pick(wrapper, 'avatar-part-skin_5')
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)?.parts).toMatchObject({ HAIR: 'hair_curly', SKIN_TONE: 'skin_5' })
    expect(db.bonusXp.get(1)).toBe(25)
    expect(wrapper.text()).toContain(de.avatar.saved)
    expect(useProgressStore(harness.pinia).lastGain).toBe(25)
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('gibt beim zweiten Speichern keine XP und kann Änderungen verwerfen', async () => {
    db.avatars.set(1, {
      parts: {
        BASE: 'base_oval',
        SKIN_TONE: 'skin_2',
        HAIR: 'hair_bun',
        OUTFIT: 'outfit_usher',
        BACKGROUND: 'background_night_sky',
        FRAME: 'frame_simple',
      },
      updatedAt: '2026-12-19T15:00:00Z',
      xpAwarded: 0,
    })
    const { harness, wrapper } = await open()

    expect(wrapper.get<HTMLInputElement>('#avatar-part-base_oval').element.checked).toBe(true)
    await pick(wrapper, 'avatar-part-base_square')
    expect(wrapper.text()).toContain(de.avatar.unsaved)
    const undo = wrapper.findAll('button').find((b) => b.text() === de.avatar.undo)
    await undo?.trigger('click')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-base_oval').element.checked).toBe(true)

    await pick(wrapper, 'avatar-part-base_square')
    await saveButton(wrapper).trigger('click')
    await settle()
    expect(db.avatars.get(1)?.parts.BASE).toBe('base_square')
    expect(db.bonusXp.get(1)).toBeUndefined()
    expect(useProgressStore(harness.pinia).lastGain).toBeNull()
    wrapper.unmount()
  })

  it('sperrt Teile über dem eigenen Level und nennt das Level', async () => {
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR')
    const locked = wrapper.get<HTMLInputElement>('#avatar-part-hair_popcorn_bun')
    expect(locked.element.disabled).toBe(true)
    expect(wrapper.get('#avatar-lock-hair_popcorn_bun').text()).toBe(de.avatar.unlockLevel(5))
    wrapper.unmount()
  })

  it('sperrt Teile für Abzeichen und nennt das Abzeichen', async () => {
    db.entries.set(1, [])
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-ACCESSORY')
    const locked = wrapper.get<HTMLInputElement>('#avatar-part-accessory_ticket_stub')
    expect(locked.element.disabled).toBe(true)
    expect(wrapper.get('#avatar-lock-accessory_ticket_stub').text()).toBe(
      de.avatar.unlockNamedBadge(de.badges.items.FIRST_MOVIE.name),
    )
    wrapper.unmount()
  })

  it('schaltet das Teil eines Abzeichens mit dem Abzeichen frei', async () => {
    const { wrapper } = await open()

    // ani hat einen gesehenen Film und damit „Erster Film“
    await pick(wrapper, 'avatar-category-ACCESSORY')
    expect(
      wrapper.get<HTMLInputElement>('#avatar-part-accessory_ticket_stub').element.disabled,
    ).toBe(false)
    expect(
      wrapper.get<HTMLInputElement>('#avatar-part-accessory_popcorn_bucket').element.disabled,
    ).toBe(true)
    wrapper.unmount()
  })

  it('schaltet Teile mit dem Level frei', async () => {
    db.bonusXp.set(1, 1000)
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-hair_popcorn_bun').element.disabled).toBe(
      false,
    )
    await pick(wrapper, 'avatar-category-FRAME')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-frame_gold_reel').element.disabled).toBe(
      true,
    )
    wrapper.unmount()
  })

  it('zeigt Fehler vom Server, z. B. für ein wieder gesperrtes Teil', async () => {
    // Popcorn-Dutt gab es ab Level 5; nach gelöschten Einträgen ist die Person wieder Level 1
    db.avatars.set(1, {
      parts: {
        BASE: 'base_round',
        SKIN_TONE: 'skin_3',
        HAIR: 'hair_popcorn_bun',
        OUTFIT: 'outfit_hoodie',
        BACKGROUND: 'background_cinema',
        FRAME: 'frame_simple',
      },
      updatedAt: '2026-12-19T15:00:00Z',
      xpAwarded: 0,
    })
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-part-base_oval')
    await saveButton(wrapper).trigger('click')
    await settle()
    expect(wrapper.get('[role="alert"]').text()).toBe('Dieses Teil ist noch nicht freigeschaltet.')
    expect(db.avatars.get(1)?.parts.BASE).toBe('base_round')
    wrapper.unmount()
  })

  it('führt aus dem Onboarding zurück zur Checkliste', async () => {
    const { wrapper } = await open('/avatar?from=onboarding')

    await saveButton(wrapper).trigger('click')
    await settle()
    const next = wrapper.findAll('a').find((link) => link.text() === de.avatar.toOnboarding)
    expect(next?.attributes('href')).toBe('/onboarding')
    wrapper.unmount()
  })

  it('zeigt den gespeicherten Avatar im Profilmenü statt der Initialen', async () => {
    const harness = createHarness()
    await harness.signIn()
    const wrapper = harness.mount(App)
    await visit(harness.router, '/avatar')
    const trigger = () => wrapper.get(`[aria-label="${de.menu.open}"]`)
    expect(trigger().find('svg.avatar-figure').exists()).toBe(false)

    await saveButton(wrapper).trigger('click')
    await settle()
    expect(trigger().find('svg.avatar-figure').exists()).toBe(true)
    wrapper.unmount()
  })
})
