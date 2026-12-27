import { setActivePinia } from 'pinia'
import { afterEach, describe, expect, it } from 'vitest'

import { createHarness, useMockServer } from '@/__tests__/harness'
import * as gamificationApi from '@/api/gamification'
import { MOCK_ADMIN_EMAIL, MOCK_ADMIN_PASSWORD } from '@/mocks/data'

import { ADMIN_STORAGE_KEY, moved, useAdminStore } from '../admin'

useMockServer()

afterEach(() => {
  sessionStorage.clear()
})

async function signedInAdmin() {
  const harness = createHarness()
  setActivePinia(harness.pinia)
  const admin = useAdminStore()
  await admin.login({ email: MOCK_ADMIN_EMAIL, password: MOCK_ADMIN_PASSWORD })
  await admin.load()
  return { harness, admin }
}

describe('moved', () => {
  it('verschiebt einen Schlüssel um einen Platz und hält an den Rändern an', () => {
    expect(moved(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(moved(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b'])
    expect(moved(['a', 'b'], 'a', -1)).toBeNull()
    expect(moved(['a', 'b'], 'x', 1)).toBeNull()
  })
})

describe('Verwaltungs-Store', () => {
  it('lehnt falsche Zugangsdaten mit derselben Meldung wie der Login ab', async () => {
    const harness = createHarness()
    setActivePinia(harness.pinia)
    const admin = useAdminStore()

    const error = await admin
      .login({ email: MOCK_ADMIN_EMAIL, password: 'falsch-falsch-falsch' })
      .catch((caught: unknown) => caught)

    expect(error).toMatchObject({ status: 401, message: 'E-Mail oder Passwort falsch.' })
    expect(admin.isAuthenticated).toBe(false)
  })

  it('merkt sich die Anmeldung nur im Tab und lädt Meilensteine und Cosmetics', async () => {
    const { admin } = await signedInAdmin()

    expect(admin.isAuthenticated).toBe(true)
    expect(sessionStorage.getItem(ADMIN_STORAGE_KEY)).toContain('mock-admin')
    expect(admin.milestones.map((milestone) => milestone.key)).toContain('FIRST_MOVIE')
    expect(admin.cosmeticsByCategory.get('SHOES')?.map((cosmetic) => cosmetic.key)[0]).toBe(
      'shoes_trainer_white',
    )

    admin.logout()
    expect(sessionStorage.getItem(ADMIN_STORAGE_KEY)).toBeNull()
  })

  it('legt einen Meilenstein an, verbindet ein neues Teil damit und schaltet beide frei', async () => {
    const { harness, admin } = await signedInAdmin()

    const milestone = await admin.createMilestone({
      key: 'RATED_1',
      type: 'MOVIES_RATED',
      target: 1,
      badgeCategory: 'MOVIES',
      nameDe: 'Kritiker',
      nameEn: 'Critic',
      enabled: true,
    })
    await admin.createCosmetic({
      key: 'hand_critic_pen',
      category: 'HAND_ITEM',
      rarity: 'RARE',
      unlockType: 'MILESTONE',
      milestoneKey: milestone.key,
      nameDe: 'Kritikerstift',
      nameEn: 'Critic pen',
      enabled: true,
    })

    expect(admin.milestones.find((item) => item.key === 'RATED_1')?.rewards).toEqual([
      'hand_critic_pen',
    ])
    // Die Beispielperson hat schon einen Film bewertet: Teil und Abzeichen sind frei
    await harness.signIn()
    const cosmetics = await gamificationApi.fetchCosmetics(harness.client)
    expect(cosmetics.find((cosmetic) => cosmetic.key === 'hand_critic_pen')).toMatchObject({
      unlocked: true,
      milestone: { key: 'RATED_1', type: 'MOVIES_RATED', target: 1 },
    })
    const badges = await gamificationApi.fetchBadges(harness.client)
    expect(badges.find((badge) => badge.key === 'RATED_1')).toMatchObject({
      earned: true,
      nameDe: 'Kritiker',
      rewards: ['hand_critic_pen'],
    })
  })

  it('verlangt Namen für Abzeichen und meldet vergebene Schlüssel', async () => {
    const { admin } = await signedInAdmin()

    await expect(
      admin.createMilestone({
        key: 'NO_NAME',
        type: 'MOVIES_WATCHED',
        target: 5,
        badgeCategory: 'MOVIES',
      }),
    ).rejects.toMatchObject({ status: 400 })
    await expect(
      admin.createMilestone({ key: 'FIRST_MOVIE', type: 'MOVIES_WATCHED', target: 1 }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('löscht nur Meilensteine ohne Teile und ohne Erreichte', async () => {
    const { admin } = await signedInAdmin()
    await admin.createMilestone({ key: 'UNUSED', type: 'GENRES_WATCHED', target: 20 })
    await admin.createMilestone({ key: 'LINKED', type: 'GENRES_WATCHED', target: 21 })
    await admin.createCosmetic({
      key: 'hand_linked',
      category: 'HAND_ITEM',
      rarity: 'RARE',
      unlockType: 'MILESTONE',
      milestoneKey: 'LINKED',
      nameDe: 'Verbunden',
      nameEn: 'Linked',
      enabled: false,
    })

    await expect(admin.deleteMilestone('LINKED')).rejects.toMatchObject({ status: 409 })
    await admin.deleteMilestone('UNUSED')
    expect(admin.milestones.some((milestone) => milestone.key === 'UNUSED')).toBe(false)
  })

  it('verschiebt Teile innerhalb ihrer Ebene und Meilensteine in der Liste', async () => {
    const { admin } = await signedInAdmin()

    await admin.moveCosmetic('shoes_trainer_black', -1)
    await admin.moveMilestone('ONBOARDING_DONE', -1)

    expect(admin.cosmeticsByCategory.get('SHOES')?.map((cosmetic) => cosmetic.key)[0]).toBe(
      'shoes_trainer_black',
    )
    expect(admin.milestones[0]?.key).toBe('ONBOARDING_DONE')
  })

  it('blendet ausgeschaltete Teile in der App aus', async () => {
    const { harness, admin } = await signedInAdmin()
    const shoe = admin.cosmetics.find((cosmetic) => cosmetic.key === 'shoes_canvas_black')
    expect(shoe).toBeDefined()
    if (!shoe) {
      return
    }

    await admin.updateCosmetic(shoe.key, {
      ...shoe,
      milestoneKey: undefined,
      hair: undefined,
      enabled: false,
    })

    await harness.signIn()
    const cosmetics = await gamificationApi.fetchCosmetics(harness.client)
    expect(cosmetics.some((cosmetic) => cosmetic.key === 'shoes_canvas_black')).toBe(false)
  })

  it('lädt ein PNG hoch, das die App dann statt ihres Bildes zeigt, und entfernt es wieder', async () => {
    const { harness, admin } = await signedInAdmin()
    const png = new Blob(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])],
      { type: 'image/png' },
    )

    await admin.uploadImage('hair_curly', png)

    expect(admin.cosmetics.find((cosmetic) => cosmetic.key === 'hair_curly')?.imageUrl).toMatch(
      /^data:image\/png;base64,/,
    )
    await harness.signIn()
    const cosmetics = await gamificationApi.fetchCosmetics(harness.client)
    expect(cosmetics.find((cosmetic) => cosmetic.key === 'hair_curly')?.imageUrl).not.toBeNull()

    await admin.removeImage('hair_curly')
    expect(admin.cosmetics.find((cosmetic) => cosmetic.key === 'hair_curly')?.imageUrl).toBeNull()
  })

  it('lehnt Dateien ab, die weder WebP noch PNG sind', async () => {
    const { admin } = await signedInAdmin()

    await expect(
      admin.uploadImage('hair_curly', new Blob(['kein Bild'], { type: 'image/png' })),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('beendet die Sitzung der Verwaltung, wenn das Backend das Token ablehnt', async () => {
    const { admin } = await signedInAdmin()
    admin.session = { token: 'mock-access-1', expiresAt: admin.session?.expiresAt ?? '' }

    await expect(admin.load()).rejects.toMatchObject({ status: 403 })

    expect(admin.expired).toBe(true)
    expect(admin.isAuthenticated).toBe(false)
  })
})
