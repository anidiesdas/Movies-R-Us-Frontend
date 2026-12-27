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

/** Gibt einem Teil ohne Grafik ein hochgeladenes Bild, damit es im Editor erscheint */
function withUpload(key: string) {
  const cosmetic = db.cosmetics.find((candidate) => candidate.key === key)
  if (cosmetic) {
    cosmetic.imageUrl = `/api/cosmetics/${key}/image?v=1`
  }
}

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

/** Verbindet ein Teil mit einem Meilenstein wie später das Team in der Verwaltung */
function link(key: string, milestoneKey: string) {
  const cosmetic = db.cosmetics.find((candidate) => candidate.key === key)
  if (!cosmetic) {
    throw new Error(`Teil ${key} fehlt`)
  }
  cosmetic.milestoneKey = milestoneKey
}

describe('AvatarView', () => {
  it('schlägt ohne Avatar den Standard des Teams vor, ohne Hinweise', async () => {
    const { wrapper } = await open()

    // Weder Vorschlag noch XP werden eigens erwähnt
    expect(wrapper.get('.avatar-view__status').text()).toBe('')
    expect(wrapper.find('.chip--accent').exists()).toBe(false)
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(de.avatar.previewLabel)
    expect(wrapper.get<HTMLInputElement>('#avatar-part-body_base').element.checked).toBe(true)
    expect(wrapper.get<HTMLInputElement>('#avatar-skin-SKIN_2').element.checked).toBe(true)
    // Die Auswahl zeigt nur das Teil, ohne Hintergrund und Rahmen
    const tile = wrapper.get('label[for="avatar-part-body_base"] .avatar-part')
    expect(tile.findAll('[data-layer]').map((layer) => layer.attributes('data-layer'))).toEqual([
      'BODY',
    ])
    // Bei „Körper“ ist nichts gesperrt, also gibt es keinen Filter
    expect(wrapper.find('.avatar-view__filter').exists()).toBe(false)
    // Große Augen, große und etwas höhere Brauen
    await pick(wrapper, 'avatar-category-FACE')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-eyes_annoyed').element.checked).toBe(true)
    expect(wrapper.get<HTMLInputElement>('#avatar-part-brows_soft').element.checked).toBe(true)
    expect(wrapper.get<HTMLInputElement>('#avatar-slider-eyeSize').element.value).toBe('3')
    expect(wrapper.get<HTMLInputElement>('#avatar-slider-browHeight').element.value).toBe('3')
    // Freiwillige Ebenen wie „Kopfbedeckung“ starten mit „Ohne“
    await pick(wrapper, 'avatar-category-HEADWEAR')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-none-HEADWEAR').element.checked).toBe(true)
    // Teile ohne Grafik erscheinen nicht; Ebenen nur mit solchen Teilen und Haare hinten haben kein Symbol
    await pick(wrapper, 'avatar-category-HAND_ITEM')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-none-HAND_ITEM').element.checked).toBe(true)
    expect(wrapper.find('#avatar-part-hand_phone').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-hand_ticket_stub').exists()).toBe(false)
    expect(wrapper.find('#avatar-category-HAIR_BACK').exists()).toBe(false)
    expect(wrapper.find('#avatar-category-EYEBROWS').exists()).toBe(false)
    wrapper.unmount()
  })

  it('speichert die Auswahl und gibt beim ersten Mal 25 XP', async () => {
    const { harness, wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    await pick(wrapper, 'avatar-hair-color-GINGER')
    await pick(wrapper, 'avatar-part-hair_wavy')
    await pick(wrapper, 'avatar-category-BODY')
    await pick(wrapper, 'avatar-skin-SKIN_5')
    await pick(wrapper, 'avatar-category-FACE')
    await pick(wrapper, 'avatar-eye-color-DARK_GREEN')
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)).toMatchObject({
      parts: { HAIR_FRONT: 'hair_wavy', BODY: 'body_base' },
      skinTone: 'SKIN_5',
      hairColor: 'GINGER',
      eyeColor: 'DARK_GREEN',
    })
    expect(db.bonusXp.get(1)).toBe(25)
    expect(wrapper.text()).toContain(de.avatar.saved)
    expect(useProgressStore(harness.pinia).lastGain).toBe(25)
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('färbt Körper und Nase mit der Hautfarbe, Frisur und Augenbrauen mit der Haarfarbe', async () => {
    const { wrapper } = await open()
    const floods = () =>
      wrapper
        .findAll('.avatar-view__figure feFlood')
        .map((flood) => flood.attributes('style'))
        .join()
    const swatches = () => wrapper.findAll('.avatar-view__colors .avatar-view__color')

    // Sechs Hautfarben unter „Körper“ und „Nase“
    expect(wrapper.text()).toContain(de.avatar.skinTone)
    expect(swatches()).toHaveLength(6)
    await pick(wrapper, 'avatar-skin-SKIN_4')
    expect(floods()).toContain('var(--color-avatar-skin-4)')
    expect(wrapper.get('label[for="avatar-part-body_base"] feFlood').attributes('style')).toContain(
      'var(--color-avatar-skin-4)',
    )
    await pick(wrapper, 'avatar-category-NOSE')
    expect(wrapper.get<HTMLInputElement>('#avatar-skin-SKIN_4').element.checked).toBe(true)

    // Neun Haarfarben unter „Frisur“, die Frisuren gibt es nur einmal
    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    expect(wrapper.text()).toContain(de.avatar.hairColor)
    expect(swatches()).toHaveLength(9)
    expect(wrapper.get<HTMLInputElement>('#avatar-hair-color-DARK_BROWN').element.checked).toBe(
      true,
    )
    expect(wrapper.find('#avatar-part-hair_quiff').exists()).toBe(true)
    // Platzhalter ohne Bild sind ausgeschaltet und erscheinen nicht mehr
    expect(wrapper.find('#avatar-part-hair_curly').exists()).toBe(false)
    await pick(wrapper, 'avatar-hair-color-TEAL')
    expect(floods()).toContain('var(--color-avatar-hair-teal)')
    // Neun Augenfarben unter „Augen“; die Augenbrauen darunter haben die Haarfarbe ohne eigene Auswahl
    await pick(wrapper, 'avatar-category-FACE')
    expect(wrapper.text()).toContain(de.avatar.eyeColor)
    expect(swatches()).toHaveLength(9)
    expect(wrapper.find('#avatar-hair-color-TEAL').exists()).toBe(false)
    expect(wrapper.find('#avatar-part-brows_bushy').exists()).toBe(true)
    const browTile = wrapper.findAll('label[for="avatar-part-brows_bushy"] feFlood')
    expect(browTile.map((flood) => flood.attributes('style')).join()).toContain(
      'var(--color-avatar-hair-teal)',
    )
    expect(wrapper.get<HTMLInputElement>('#avatar-eye-color-DARK_BROWN').element.checked).toBe(true)
    await pick(wrapper, 'avatar-eye-color-RED')
    expect(floods()).toContain('var(--color-avatar-eye-red)')
    expect(
      wrapper.get('label[for="avatar-part-eyes_lashes"] [data-iris]').attributes('filter'),
    ).toBeDefined()
    // Unter „Mund“ gibt es keine Farben
    await pick(wrapper, 'avatar-category-MOUTH')
    expect(swatches()).toHaveLength(0)
    wrapper.unmount()
  })

  it('lässt die Frisur weg (Glatze) und behält die Haarfarbe für die Augenbrauen', async () => {
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    await pick(wrapper, 'avatar-hair-color-BLOND')
    await pick(wrapper, 'avatar-part-none-HAIR_FRONT')
    expect(wrapper.find('.avatar-view__figure [data-layer="HAIR_FRONT"]').exists()).toBe(false)
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)?.parts.HAIR_FRONT).toBeUndefined()
    expect(db.avatars.get(1)?.hairColor).toBe('BLOND')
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
    // Unter „Augen“ auch die Regler der Augenbrauen
    expect(wrapper.findAll('.avatar-view__slider-label').map((label) => label.text())).toEqual([
      settings.eyeSize.label,
      settings.eyeHeight.label,
      settings.eyeSpacing.label,
      settings.browSize.label,
      settings.browHeight.label,
      settings.browSpacing.label,
    ])
    expect(wrapper.text()).toContain(de.avatar.face.browsTitle)
    expect(wrapper.find('.avatar-view__face').text()).not.toContain(settings.eyeHeight.more)
    // Höhe und Abstand stehen in der Mitte, Augen und Brauen sind größer; drei Kreise zeigen die drei Stufen
    expect(height.element.value).toBe('2')
    expect(wrapper.findAll('.avatar-view__slider')[0]?.findAll('.avatar-view__stop')).toHaveLength(
      3,
    )
    expect(wrapper.findAll('.avatar-view__stop--reached')).toHaveLength(15)
    await slide('eyeHeight', 3)
    expect(height.attributes('aria-valuetext')).toBe(settings.eyeHeight.more)
    await slide('eyeSpacing', 1)
    expect(wrapper.get('#avatar-slider-eyeSpacing').attributes('aria-valuetext')).toBe(
      settings.eyeSpacing.less,
    )
    await pick(wrapper, 'avatar-part-eyes_sparkle')
    await slide('browHeight', 1)
    await pick(wrapper, 'avatar-category-NOSE')
    expect(wrapper.text()).toContain(de.avatar.face.noseTitle)
    expect(wrapper.findAll('.avatar-view__slider-label').map((label) => label.text())).toEqual([
      settings.noseSize.label,
      settings.noseHeight.label,
    ])
    await slide('noseSize', 1)
    await pick(wrapper, 'avatar-part-nose_hook')
    await pick(wrapper, 'avatar-category-MOUTH')
    expect(wrapper.text()).toContain(de.avatar.face.mouthTitle)
    expect(wrapper.find('#avatar-slider-eyeHeight').exists()).toBe(false)
    await slide('mouthSize', 3)
    await pick(wrapper, 'avatar-part-mouth_laugh')
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)).toMatchObject({
      parts: { FACE: 'eyes_sparkle', NOSE: 'nose_hook', MOUTH: 'mouth_laugh' },
      face: {
        eyeHeight: 3,
        eyeSpacing: 1,
        eyeSize: 3,
        browHeight: 1,
        browSpacing: 2,
        browSize: 3,
        noseHeight: 2,
        noseSize: 1,
        mouthHeight: 2,
        mouthSize: 3,
        glassesHeight: 2,
        glassesSize: 2,
      },
    })
    wrapper.unmount()
  })

  it('zeigt ohne Nase keine Regler und speichert sie ohne Nase', async () => {
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-NOSE')
    expect(wrapper.find('#avatar-slider-noseSize').exists()).toBe(true)
    await pick(wrapper, 'avatar-part-none-NOSE')
    expect(wrapper.find('#avatar-slider-noseSize').exists()).toBe(false)
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)?.parts.NOSE).toBeUndefined()
    wrapper.unmount()
  })

  it('sortiert Frisuren nach Länge und filtert nach Länge, Struktur und Form', async () => {
    const { wrapper } = await open()
    await pick(wrapper, 'avatar-category-HAIR_FRONT')
    const hairstyles = () =>
      wrapper
        .findAll('.avatar-view__options input[type="radio"]')
        .map((input) => input.attributes('id')?.replace('avatar-part-', ''))
    const toggle = async (id: string) => {
      await wrapper.get(`#avatar-hair-${id}`).setValue(true)
      await settle()
    }

    // Kurze zuerst, dann mittellange, dann lange; „Ohne“ (Glatze) vorne
    const all = hairstyles()
    expect(all).toHaveLength(21)
    expect(all.slice(0, 3)).toEqual(['none-HAIR_FRONT', 'hair_crew_cut', 'hair_curls_tight'])
    expect(all.at(-1)).toBe('hair_wavy')

    await toggle('length-LONG')
    expect(hairstyles()).toEqual(['hair_curls_long', 'hair_pigtails', 'hair_straight', 'hair_wavy'])
    // Innerhalb einer Gruppe reicht ein Treffer, zwischen den Gruppen müssen alle passen
    await toggle('length-MEDIUM')
    await toggle('texture-CURLY')
    expect(hairstyles()).toEqual([
      'hair_curls_short',
      'hair_afro',
      'hair_curls_medium',
      'hair_curls_long',
    ])
    await toggle('shape-UPDO')
    expect(hairstyles()).toEqual([])
    expect(wrapper.text()).toContain(de.avatar.hairFilter.empty)

    const reset = wrapper.findAll('button').find((b) => b.text() === de.avatar.hairFilter.reset)
    await reset?.trigger('click')
    await settle()
    expect(hairstyles()).toEqual(all)
    expect(wrapper.find('.avatar-view__hair-reset').exists()).toBe(false)
    wrapper.unmount()
  })

  it('stellt Größe und Höhe der Brille ein, nur wenn eine gewählt ist', async () => {
    const { wrapper } = await open()
    const settings = de.avatar.face.settings

    await pick(wrapper, 'avatar-category-FACE_ACCESSORY')
    await pick(wrapper, 'avatar-part-none-FACE_ACCESSORY')
    expect(wrapper.find('#avatar-slider-glassesSize').exists()).toBe(false)
    await pick(wrapper, 'avatar-part-glasses_aviator')
    expect(wrapper.text()).toContain(de.avatar.face.glassesTitle)
    expect(wrapper.findAll('.avatar-view__slider-label').map((label) => label.text())).toEqual([
      settings.glassesSize.label,
      settings.glassesHeight.label,
    ])
    await wrapper.get('#avatar-slider-glassesSize').setValue('3')
    await wrapper.get('#avatar-slider-glassesHeight').setValue('1')
    expect(wrapper.get('#avatar-slider-glassesHeight').attributes('aria-valuetext')).toBe(
      settings.glassesHeight.less,
    )
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)).toMatchObject({
      parts: { FACE_ACCESSORY: 'glasses_aviator' },
      face: { glassesSize: 3, glassesHeight: 1, noseSize: 2 },
    })
    wrapper.unmount()
  })

  it('wählt Ebenen über Symbole und setzt auf den Standard zurück', async () => {
    const { wrapper } = await open()
    const button = (text: string) => wrapper.findAll('button').find((b) => b.text() === text)

    // Jede Ebene mit Teilen ist ein Symbol in der Leiste, dazu „Meine Outfits“
    const tabs = wrapper.findAll('.avatar-view__tab')
    expect(tabs.length).toBeGreaterThan(10)
    expect(wrapper.get('label[for="avatar-category-SHOES"]').attributes('title')).toBe(
      de.avatar.categories.SHOES,
    )
    expect(wrapper.find('#avatar-category-LOOKS').exists()).toBe(true)

    await pick(wrapper, 'avatar-category-SHOES')
    expect(wrapper.get('#avatar-category-title').text()).toBe(de.avatar.categories.SHOES)
    expect(button(de.avatar.reset)?.attributes('disabled')).toBeDefined()
    await pick(wrapper, 'avatar-part-shoes_fluffy')
    expect(button(de.avatar.reset)?.attributes('disabled')).toBeUndefined()

    await button(de.avatar.reset)?.trigger('click')
    await settle()
    expect(
      wrapper.get<HTMLInputElement>('#avatar-part-shoes_slip_on_checker_black').element.checked,
    ).toBe(true)
    expect(button(de.avatar.reset)?.attributes('disabled')).toBeDefined()

    await button(de.avatar.random)?.trigger('click')
    await settle()
    expect(button(de.avatar.reset)?.attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('filtert die Teile nach freigeschaltet und gesperrt', async () => {
    const { wrapper } = await open()
    await pick(wrapper, 'avatar-category-HEADWEAR')
    const tiles = () => wrapper.findAll('.avatar-view__options .avatar-view__option')

    const all = tiles().length
    await pick(wrapper, 'avatar-filter-locked')
    expect(tiles().length).toBeLessThan(all)
    expect(wrapper.find('.avatar-view__option--locked').exists()).toBe(true)
    // „Ohne“ ist immer frei und steht deshalb nicht unter „Gesperrt“
    expect(wrapper.find('#avatar-part-none-HEADWEAR').exists()).toBe(false)

    await pick(wrapper, 'avatar-filter-unlocked')
    expect(wrapper.find('.avatar-view__option--locked').exists()).toBe(false)
    expect(wrapper.text()).toContain(de.avatar.filter.emptyUnlocked)

    // Der Filter gilt auch auf anderen Ebenen mit gesperrten Teilen
    await pick(wrapper, 'avatar-category-FRAME')
    expect(wrapper.find('.avatar-view__filter').exists()).toBe(true)
    expect(wrapper.find('.avatar-view__option--locked').exists()).toBe(false)
    // Ebenen ohne gesperrte Teile haben keinen Filter und zeigen alles
    await pick(wrapper, 'avatar-category-MOUTH')
    expect(wrapper.find('.avatar-view__filter').exists()).toBe(false)
    expect(tiles()).toHaveLength(10)
    wrapper.unmount()
  })

  it('speichert ein Outfit, zieht es wieder an und löscht es', async () => {
    const { wrapper } = await open()
    await pick(wrapper, 'avatar-category-OUTFIT')
    await pick(wrapper, 'avatar-part-outfit_bee')
    await pick(wrapper, 'avatar-category-LOOKS')
    expect(wrapper.text()).toContain(de.avatar.looks.empty)

    await wrapper.get('.avatar-view__look-form input').setValue('  Biene  ')
    await wrapper.get('.avatar-view__look-form').trigger('submit')
    await settle()
    expect(db.looks.get(1)?.[0]).toMatchObject({ name: 'Biene', parts: { OUTFIT: 'outfit_bee' } })
    expect(db.looks.get(1)?.[0]?.parts.BODY).toBeUndefined()
    expect(wrapper.get('.avatar-view__look-name').text()).toBe('Biene')

    await pick(wrapper, 'avatar-category-OUTFIT')
    await pick(wrapper, 'avatar-part-outfit_dress_red')
    await pick(wrapper, 'avatar-category-LOOKS')
    const wearButton = wrapper.get('.avatar-view__look-wear')
    expect(wearButton.attributes('aria-pressed')).toBe('false')
    await wearButton.trigger('click')
    await settle()
    expect(wrapper.get('.avatar-view__look-wear').attributes('aria-pressed')).toBe('true')
    expect(wrapper.text()).toContain(de.avatar.looks.worn('Biene'))

    await wrapper.get('.avatar-view__look-delete').trigger('click')
    await settle()
    const confirm = document.body.querySelectorAll('dialog button')
    const remove = [...confirm].find((b) => b.textContent.includes(de.avatar.looks.deleteTitle))
    ;(remove as HTMLButtonElement | undefined)?.click()
    await settle()
    expect(db.looks.get(1)).toEqual([])
    wrapper.unmount()
  })

  it('zeigt Farbvarianten als ein Teil mit Farbkreisen', async () => {
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-OUTFIT')
    await pick(wrapper, 'avatar-part-outfit_sweater_blue_jeans')
    // Eine Kachel „Pulli & Jeans“ statt vier, darüber ein Kreis je Farbe
    expect(wrapper.find('#avatar-part-outfit_sweater_blue_jeans').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-outfit_sweater_black_jeans').exists()).toBe(false)
    expect(wrapper.text()).toContain(de.avatar.families.outfit_sweater_jeans)
    expect(wrapper.findAll('.avatar-view__color')).toHaveLength(4)
    await pick(wrapper, 'avatar-color-outfit_sweater_black_jeans')
    expect(wrapper.find('#avatar-part-outfit_sweater_black_jeans').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-outfit_sweater_blue_jeans').exists()).toBe(false)

    await pick(wrapper, 'avatar-category-SHOES')
    // Slip-ons in vier Farben, Lederschuhe in zwei, Plüschschuhe in einer
    expect(wrapper.findAll('.avatar-view__color')).toHaveLength(4)
    expect(wrapper.find('#avatar-part-shoes_fluffy').exists()).toBe(true)
    expect(wrapper.find('#avatar-part-shoes_slip_on_white').exists()).toBe(false)
    await pick(wrapper, 'avatar-part-shoes_loafer_brown')
    expect(wrapper.findAll('.avatar-view__color')).toHaveLength(2)
    expect(wrapper.find('#avatar-part-shoes_runner_blue').exists()).toBe(false)
    await pick(wrapper, 'avatar-part-shoes_slip_on_checker_black')
    await pick(wrapper, 'avatar-color-shoes_slip_on_white')
    // Ohne andere Farben steht trotzdem der eine Farbkreis da
    await pick(wrapper, 'avatar-part-shoes_fluffy')
    expect(wrapper.findAll('.avatar-view__color')).toHaveLength(1)
    expect(wrapper.get<HTMLInputElement>('#avatar-color-shoes_fluffy').element.checked).toBe(true)
    await pick(wrapper, 'avatar-part-shoes_slip_on_checker_black')
    await saveButton(wrapper).trigger('click')
    await settle()

    expect(db.avatars.get(1)?.parts).toMatchObject({
      OUTFIT: 'outfit_sweater_black_jeans',
      SHOES: 'shoes_slip_on_checker_black',
    })
    wrapper.unmount()
  })

  it('gibt beim zweiten Speichern keine XP und kann Änderungen verwerfen', async () => {
    db.avatars.set(1, {
      parts: {
        BACKGROUND: 'background_night_sky',
        BODY: 'body_base',
        FACE: 'eyes_wide',
        OUTFIT: 'outfit_usher',
        HAIR_FRONT: 'hair_short',
        FRAME: 'frame_simple',
      },
      skinTone: 'SKIN_2',
      hairColor: 'BLOND',
      eyeColor: 'GREY',
      face: {
        eyeHeight: 2,
        eyeSpacing: 2,
        eyeSize: 2,
        browHeight: 2,
        browSpacing: 2,
        browSize: 2,
        noseHeight: 2,
        noseSize: 2,
        mouthHeight: 2,
        mouthSize: 2,
        glassesHeight: 2,
        glassesSize: 2,
      },
      updatedAt: '2026-12-19T15:00:00Z',
      xpAwarded: 0,
    })
    const { harness, wrapper } = await open()

    expect(wrapper.get<HTMLInputElement>('#avatar-skin-SKIN_2').element.checked).toBe(true)
    await pick(wrapper, 'avatar-skin-SKIN_4')
    expect(wrapper.text()).toContain(de.avatar.unsaved)
    const undo = wrapper.findAll('button').find((b) => b.text() === de.avatar.undo)
    await undo?.trigger('click')
    expect(wrapper.get<HTMLInputElement>('#avatar-skin-SKIN_2').element.checked).toBe(true)

    await pick(wrapper, 'avatar-skin-SKIN_4')
    await saveButton(wrapper).trigger('click')
    await settle()
    // Die Frisur ist ausgeschaltet, darf aber bleiben, weil sie schon getragen wird
    expect(db.avatars.get(1)).toMatchObject({
      skinTone: 'SKIN_4',
      hairColor: 'BLOND',
      parts: { HAIR_FRONT: 'hair_short' },
    })
    expect(db.bonusXp.get(1)).toBeUndefined()
    expect(useProgressStore(harness.pinia).lastGain).toBeNull()
    wrapper.unmount()
  })

  it('graut Teile über dem eigenen Level aus und nennt beim Antippen den Meilenstein', async () => {
    link('frame_gold_reel', 'LEVEL_11')
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-FRAME')
    const locked = wrapper.get<HTMLInputElement>('#avatar-part-frame_gold_reel')
    const hint = 'Schalte „Level 11 erreicht“ frei'
    expect(locked.element.disabled).toBe(true)
    expect(wrapper.get('#avatar-lock-frame_gold_reel').text()).toBe(hint)
    expect(wrapper.get('#avatar-lock-frame_gold_reel').attributes('role')).toBe('tooltip')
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
    link('hand_ticket_stub', 'FIRST_MOVIE')
    db.entries.set(1, [])
    withUpload('hand_ticket_stub')
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAND_ITEM')
    const locked = wrapper.get<HTMLInputElement>('#avatar-part-hand_ticket_stub')
    expect(locked.element.disabled).toBe(true)
    expect(wrapper.get('#avatar-lock-hand_ticket_stub').text()).toBe(
      'Schalte „Klappe, die Erste! – Den ersten Film als gesehen eintragen“ frei',
    )
    wrapper.unmount()
  })

  it('verrät bei gesperrten Teilen keinen versteckten Meilenstein', async () => {
    db.entries.set(1, [])
    link('hand_ticket_stub', 'ZERO_POINTS')
    withUpload('hand_ticket_stub')
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAND_ITEM')

    expect(wrapper.get('#avatar-lock-hand_ticket_stub').text()).toBe(de.avatar.unlockSecret)
    wrapper.unmount()
  })

  it('sperrt Teile ohne verbundenen Meilenstein, auch wenn man viel erreicht hat', async () => {
    db.bonusXp.set(1, 100000)
    withUpload('hand_ticket_stub')
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-HAND_ITEM')

    expect(wrapper.get<HTMLInputElement>('#avatar-part-hand_ticket_stub').element.disabled).toBe(
      true,
    )
    expect(wrapper.get('#avatar-lock-hand_ticket_stub').text()).toBe(de.avatar.unlockSecret)
    wrapper.unmount()
  })

  it('schaltet das Teil eines Abzeichens mit dem Abzeichen frei', async () => {
    link('hand_ticket_stub', 'FIRST_MOVIE')
    withUpload('hand_ticket_stub')
    const { wrapper } = await open()

    // ani hat einen gesehenen Film und damit „Erster Film“
    await pick(wrapper, 'avatar-category-HAND_ITEM')
    // Der Popcorn-Eimer hat noch keine Grafik und erscheint deshalb nicht
    expect(wrapper.find('#avatar-part-hand_popcorn_bucket').exists()).toBe(false)
    expect(wrapper.get<HTMLInputElement>('#avatar-part-hand_ticket_stub').element.disabled).toBe(
      false,
    )
    wrapper.unmount()
  })

  it('schaltet Teile mit dem Level frei', async () => {
    link('frame_gold_reel', 'LEVEL_5')
    link('aura_sparkle', 'LEVEL_10')
    db.bonusXp.set(1, 200)
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-category-FRAME')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-frame_gold_reel').element.disabled).toBe(
      false,
    )
    await pick(wrapper, 'avatar-category-AURA')
    expect(wrapper.get<HTMLInputElement>('#avatar-part-aura_sparkle').element.disabled).toBe(true)
    wrapper.unmount()
  })

  it('zeigt Fehler vom Server, z. B. für ein wieder gesperrtes Teil', async () => {
    // Popcorn-Dutt gab es ab Level 5; nach gelöschten Einträgen ist die Person wieder Level 1
    db.avatars.set(1, {
      parts: {
        BACKGROUND: 'background_cinema',
        BODY: 'body_base',
        FACE: 'eyes_wide',
        OUTFIT: 'outfit_hoodie',
        HAIR_FRONT: 'hair_popcorn_bun',
        FRAME: 'frame_simple',
      },
      skinTone: 'SKIN_3',
      hairColor: 'BLACK',
      eyeColor: 'DARK_BROWN',
      face: {
        eyeHeight: 2,
        eyeSpacing: 2,
        eyeSize: 2,
        browHeight: 2,
        browSpacing: 2,
        browSize: 2,
        noseHeight: 2,
        noseSize: 2,
        mouthHeight: 2,
        mouthSize: 2,
        glassesHeight: 2,
        glassesSize: 2,
      },
      updatedAt: '2026-12-19T15:00:00Z',
      xpAwarded: 0,
    })
    const { wrapper } = await open()

    await pick(wrapper, 'avatar-skin-SKIN_1')
    await saveButton(wrapper).trigger('click')
    await settle()
    expect(wrapper.get('[role="alert"]').text()).toBe('Dieses Teil ist noch nicht freigeschaltet.')
    expect(db.avatars.get(1)?.skinTone).toBe('SKIN_3')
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
