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
    expect(wrapper.get<HTMLInputElement>('#avatar-part-body_3').element.checked).toBe(true)
    // Die Auswahl zeigt nur das Teil, ohne ganze Figur
    expect(wrapper.find('label[for="avatar-part-body_3"] .avatar-part image').exists()).toBe(true)
    expect(wrapper.find('label[for="avatar-part-body_3"] .avatar-figure').exists()).toBe(false)
    // Freiwillige Ebenen wie „In der Hand“ starten mit „Ohne“
    await pick(wrapper, 'avatar-category-HAND_ITEM')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-none-HAND_ITEM').element.checked).toBe(true)
    wrapper.unmount()
  })

  it('speichert die Auswahl und gibt beim ersten Mal 25 XP', async () => {
    const { harness, wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    await pick(wrapper, 'avatar-hair-color-red')
    await pick(wrapper, 'avatar-part-hair_wavy_red')
    await pick(wrapper, 'avatar-category-BODY')
    await pick(wrapper, 'avatar-part-body_5')
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)?.parts).toMatchObject({
      HAIR_FRONT: 'hair_wavy_red',
      BODY: 'body_5',
    })
    expect(db.bonusXp.get(1)).toBe(25)
    expect(wrapper.text()).toContain(de.avatar.saved)
    expect(useProgressStore(harness.pinia).lastGain).toBe(25)
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('wählt bei Frisuren zuerst die Farbe, dann den Schnitt in dieser Farbe', async () => {
    const { wrapper } = await open()
    const hairTiles = () =>
      wrapper
        .findAll('.avatar-view__options input[type="radio"]')
        .map((input) => input.attributes('value'))
        .filter((key) => /^hair_(shaggy|quiff|swept|wavy)_/.test(key ?? ''))
    const preview = () =>
      wrapper.get('.avatar-view__figure [data-layer="HAIR_FRONT"]').attributes('href')

    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    expect(wrapper.text()).toContain(de.avatar.hairColor)
    // Vorschlag: strubbelig in Braun; alle Kacheln zeigen ihren Schnitt in Braun
    expect(wrapper.get<HTMLInputElement>('#avatar-hair-color-brown').element.checked).toBe(true)
    expect(hairTiles()).toEqual([
      'hair_shaggy_brown',
      'hair_quiff_brown',
      'hair_swept_brown',
      'hair_wavy_brown',
    ])
    expect(preview()).toContain('hair-shaggy-brown')
    // Platzhalter ohne Bild sind ausgeschaltet und erscheinen nicht mehr
    expect(wrapper.find('#avatar-part-hair_curly').exists()).toBe(false)

    await pick(wrapper, 'avatar-part-hair_quiff_brown')
    await pick(wrapper, 'avatar-hair-color-blond')
    // Die gewählte Frisur wechselt mit, Kacheln und Vorschau zeigen Blond
    expect(wrapper.get<HTMLInputElement>('#avatar-part-hair_quiff_blond').element.checked).toBe(
      true,
    )
    expect(hairTiles()).toEqual([
      'hair_shaggy_blond',
      'hair_quiff_blond',
      'hair_swept_blond',
      'hair_wavy_blond',
    ])
    expect(wrapper.find('label[for="avatar-part-hair_quiff_blond"]').text()).toContain(
      de.avatar.hairStyles.quiff,
    )
    expect(preview()).toContain('hair-quiff-blond')
    wrapper.unmount()
  })

  it('sperrt Haare hinten bei kurzen Frisuren und färbt vorne und hinten gemeinsam', async () => {
    const { wrapper } = await open()
    const layer = (name: string) => wrapper.find(`.avatar-view__figure [data-layer="${name}"]`)
    const checked = (id: string) => wrapper.get<HTMLInputElement>(`#${id}`).element.checked

    // Vorschlag ist eine kurze Frisur: Haare hinten sind gesperrt, nur „Ohne“ bleibt
    await pick(wrapper, 'avatar-category-HAIR_BACK')
    expect(wrapper.text()).toContain(de.avatar.hairBackBlocked)
    expect(wrapper.get('#avatar-part-hair_back_long_brown').attributes('disabled')).toBeDefined()
    expect(wrapper.find('#avatar-part-hair_back_ponytail').exists()).toBe(false)

    // Der Mittelscheitel lässt Haare hinten zu; sie liegen hinter der Figur
    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    await pick(wrapper, 'avatar-part-hair_parted_brown')
    await pick(wrapper, 'avatar-category-HAIR_BACK')
    expect(wrapper.text()).not.toContain(de.avatar.hairBackBlocked)
    await pick(wrapper, 'avatar-part-hair_back_long_brown')
    const layers = wrapper
      .findAll('.avatar-view__figure [data-layer]')
      .map((item) => item.attributes('data-layer'))
    expect(layers.indexOf('HAIR_BACK')).toBeLessThan(layers.indexOf('BODY'))
    expect(layer('HAIR_BACK').attributes('href')).toContain('hair-back-long-brown')

    // Eine Haarfarbe für beide Ebenen
    await pick(wrapper, 'avatar-hair-color-red')
    expect(checked('avatar-part-hair_back_long_red')).toBe(true)
    expect(layer('HAIR_FRONT').attributes('href')).toContain('hair-parted-red')

    // Zurück zu einer kurzen Frisur: Die Haare hinten fallen weg
    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    await pick(wrapper, 'avatar-part-hair_wavy_red')
    expect(layer('HAIR_BACK').exists()).toBe(false)
    wrapper.unmount()
  })

  it('stellt Augen, Nase und Mund mit Schiebereglern unabhängig in drei Stufen ein', async () => {
    const { wrapper } = await open()
    const slide = async (setting: string, level: number) => {
      await wrapper.get(`#avatar-slider-${setting}`).setValue(String(level))
    }
    const settings = de.avatar.face.settings

    await pick(wrapper, 'avatar-category-FACE')
    expect(wrapper.text()).toContain(de.avatar.face.eyesTitle)
    const height = wrapper.get<HTMLInputElement>('#avatar-slider-eyeHeight')
    expect(height.attributes('min')).toBe('1')
    expect(height.attributes('max')).toBe('3')
    expect(height.attributes('aria-valuetext')).toBe(de.avatar.face.default)
    // Immer Größe, Höhe, Abstand; die Skala selbst ist nicht beschriftet
    expect(wrapper.findAll('.avatar-view__slider-label').map((label) => label.text())).toEqual([
      settings.eyeSize.label,
      settings.eyeHeight.label,
      settings.eyeSpacing.label,
    ])
    expect(wrapper.find('.avatar-view__face').text()).not.toContain(settings.eyeHeight.more)
    // Zu Beginn steht jeder Regler in der Mitte; drei Kreise zeigen die drei Stufen
    expect(height.element.value).toBe('2')
    expect(wrapper.findAll('.avatar-view__slider')[0]?.findAll('.avatar-view__stop')).toHaveLength(
      3,
    )
    expect(wrapper.findAll('.avatar-view__stop--reached')).toHaveLength(6)
    await slide('eyeHeight', 3)
    expect(height.attributes('aria-valuetext')).toBe(settings.eyeHeight.more)
    await slide('eyeSpacing', 1)
    expect(wrapper.get('#avatar-slider-eyeSpacing').attributes('aria-valuetext')).toBe(
      settings.eyeSpacing.less,
    )
    await pick(wrapper, 'avatar-part-eyes_hearts')
    await pick(wrapper, 'avatar-category-NOSE')
    expect(wrapper.text()).toContain(de.avatar.face.noseTitle)
    expect(wrapper.findAll('.avatar-view__slider-label').map((label) => label.text())).toEqual([
      settings.noseSize.label,
      settings.noseHeight.label,
    ])
    await slide('noseSize', 1)
    await pick(wrapper, 'avatar-part-nose_oval')
    await pick(wrapper, 'avatar-category-MOUTH')
    expect(wrapper.text()).toContain(de.avatar.face.mouthTitle)
    expect(wrapper.find('#avatar-slider-eyeHeight').exists()).toBe(false)
    await slide('mouthSize', 3)
    await pick(wrapper, 'avatar-part-mouth_tongue')
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)).toMatchObject({
      parts: { FACE: 'eyes_hearts', NOSE: 'nose_oval', MOUTH: 'mouth_tongue' },
      face: {
        eyeHeight: 3,
        eyeSpacing: 1,
        eyeSize: 2,
        noseHeight: 2,
        noseSize: 1,
        mouthHeight: 2,
        mouthSize: 3,
      },
    })
    wrapper.unmount()
  })

  it('zeigt die Nase in der Hautfarbe der Figur und ohne Nase keine Regler', async () => {
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-part-body_5')
    await pick(wrapper, 'avatar-category-NOSE')
    const thumb = wrapper.get('label[for="avatar-part-nose_oval"] image')
    expect(thumb.attributes('href')).toContain('nose-oval-5')
    await pick(wrapper, 'avatar-part-none-NOSE')
    expect(wrapper.find('#avatar-slider-noseSize').exists()).toBe(false)
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)?.parts.NOSE).toBeUndefined()
    wrapper.unmount()
  })

  it('zeigt Farbvarianten als ein Teil mit Farbkreisen', async () => {
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-OUTFIT')
    // Eine Kachel „Pulli & Jeans“ statt vier, darüber ein Kreis je Farbe
    expect(wrapper.find('#avatar-part-outfit_sweater_blue_jeans').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-outfit_sweater_black_jeans').exists()).toBe(false)
    expect(wrapper.text()).toContain(de.avatar.families.outfit_sweater_jeans)
    expect(wrapper.findAll('.avatar-view__color')).toHaveLength(4)
    await pick(wrapper, 'avatar-color-outfit_sweater_black_jeans')
    expect(wrapper.find('#avatar-part-outfit_sweater_black_jeans').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-outfit_sweater_blue_jeans').exists()).toBe(false)

    await pick(wrapper, 'avatar-category-SHOES')
    // Sneaker in zwei Farben, rote Sneaker als eigenes Modell, Lederschuhe in zwei Farben
    expect(wrapper.findAll('.avatar-view__color')).toHaveLength(2)
    expect(wrapper.find('#avatar-part-shoes_red_sneaker').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-shoes_loafer_black').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-shoes_loafer_brown').exists()).toBe(false)
    await pick(wrapper, 'avatar-part-shoes_loafer_black')
    await pick(wrapper, 'avatar-color-shoes_loafer_brown')
    await pick(wrapper, 'avatar-part-shoes_red_sneaker')
    expect(wrapper.findAll('.avatar-view__color')).toHaveLength(0)
    await pick(wrapper, 'avatar-part-shoes_loafer_black')
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)?.parts).toMatchObject({
      OUTFIT: 'outfit_sweater_black_jeans',
      SHOES: 'shoes_loafer_black',
    })
    wrapper.unmount()
  })

  it('gibt beim zweiten Speichern keine XP und kann Änderungen verwerfen', async () => {
    db.avatars.set(1, {
      parts: {
        BACKGROUND: 'background_night_sky',
        BODY: 'body_2',
        FACE: 'eyes_dot',
        OUTFIT: 'outfit_usher',
        HAIR_FRONT: 'hair_short',
        FRAME: 'frame_simple',
      },
      face: {
        eyeHeight: 2,
        eyeSpacing: 2,
        eyeSize: 2,
        noseHeight: 2,
        noseSize: 2,
        mouthHeight: 2,
        mouthSize: 2,
      },
      updatedAt: '2026-12-19T15:00:00Z',
      xpAwarded: 0,
    })
    const { harness, wrapper } = await open()

    expect(wrapper.get<HTMLInputElement>('#avatar-part-body_2').element.checked).toBe(true)
    await pick(wrapper, 'avatar-part-body_4')
    expect(wrapper.text()).toContain(de.avatar.unsaved)
    const undo = wrapper.findAll('button').find((b) => b.text() === de.avatar.undo)
    await undo?.trigger('click')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-body_2').element.checked).toBe(true)

    await pick(wrapper, 'avatar-part-body_4')
    await saveButton(wrapper).trigger('click')
    await settle()
    expect(db.avatars.get(1)?.parts.BODY).toBe('body_4')
    expect(db.bonusXp.get(1)).toBeUndefined()
    expect(useProgressStore(harness.pinia).lastGain).toBeNull()
    wrapper.unmount()
  })

  it('graut Teile über dem eigenen Level aus und nennt beim Antippen den Meilenstein', async () => {
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    const locked = wrapper.get<HTMLInputElement>('#avatar-part-hair_popcorn_bun')
    const hint = de.avatar.unlockable(de.milestones.text('LEVEL_REACHED', 5))
    expect(locked.element.disabled).toBe(true)
    expect(wrapper.get('#avatar-lock-hair_popcorn_bun').text()).toBe(hint)
    expect(wrapper.get('#avatar-lock-hair_popcorn_bun').attributes('role')).toBe('tooltip')
    const lock = wrapper.get(`button[aria-label="${hint}"]`)
    expect(lock.attributes('aria-expanded')).toBe('false')
    await lock.trigger('click')
    expect(lock.attributes('aria-expanded')).toBe('true')
    expect(lock.element.closest('.avatar-view__slot')?.classList).toContain(
      'avatar-view__slot--open',
    )
    await lock.trigger('keydown', { key: 'Escape' })
    expect(lock.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('sperrt Teile für Abzeichen und nennt das Abzeichen', async () => {
    db.entries.set(1, [])
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAND_ITEM')
    const locked = wrapper.get<HTMLInputElement>('#avatar-part-hand_ticket_stub')
    expect(locked.element.disabled).toBe(true)
    expect(wrapper.get('#avatar-lock-hand_ticket_stub').text()).toBe(
      de.avatar.unlockable('1 Film gesehen'),
    )
    wrapper.unmount()
  })

  it('schaltet das Teil eines Abzeichens mit dem Abzeichen frei', async () => {
    const { wrapper } = await open()

    // ani hat einen gesehenen Film und damit „Erster Film“
    await pick(wrapper, 'avatar-category-HAND_ITEM')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-hand_ticket_stub').element.disabled).toBe(
      false,
    )
    expect(wrapper.get<HTMLInputElement>('#avatar-part-hand_popcorn_bucket').element.disabled).toBe(
      true,
    )
    wrapper.unmount()
  })

  it('schaltet Teile mit dem Level frei', async () => {
    db.bonusXp.set(1, 1000)
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR_FRONT')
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
        BACKGROUND: 'background_cinema',
        BODY: 'body_3',
        FACE: 'eyes_dot',
        OUTFIT: 'outfit_hoodie',
        HAIR_FRONT: 'hair_popcorn_bun',
        FRAME: 'frame_simple',
      },
      face: {
        eyeHeight: 2,
        eyeSpacing: 2,
        eyeSize: 2,
        noseHeight: 2,
        noseSize: 2,
        mouthHeight: 2,
        mouthSize: 2,
      },
      updatedAt: '2026-12-19T15:00:00Z',
      xpAwarded: 0,
    })
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-part-body_1')
    await saveButton(wrapper).trigger('click')
    await settle()
    expect(wrapper.get('[role="alert"]').text()).toBe('Dieses Teil ist noch nicht freigeschaltet.')
    expect(db.avatars.get(1)?.parts.BODY).toBe('body_3')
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
