import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import * as gamificationApi from '@/api/gamification'
import { useApiClient, useAppConfig } from '@/api/injection'
import { backendUrl } from '@/api/urls'
import type {
  Avatar,
  AvatarLook,
  AvatarParts,
  Cosmetic,
  CosmeticCategory,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/api/types'
import {
  type AvatarDraft,
  cosmeticName,
  DEFAULT_EYE_COLOR,
  DEFAULT_HAIR_COLOR,
  DEFAULT_SKIN_TONE,
  draftOf,
  type FaceSettings,
  faceOf,
  REQUIRED_CATEGORIES,
  WEARABLE_CATEGORIES,
} from '@/composables/useAvatar'
import { setPlacements, setUploadedImages } from '@/composables/useAvatarImages'
import { localName } from '@/i18n'
import { useProgressStore } from '@/stores/progress'

/** Kategorien in der Reihenfolge des Editors: erst die Figur, dann Haare, Kleidung und Extras */
export const AVATAR_CATEGORIES: CosmeticCategory[] = [
  'BODY',
  'FACE',
  'EYEBROWS',
  'NOSE',
  'MOUTH',
  'HAIR_FRONT',
  'HAIR_BACK',
  'OUTFIT',
  'SHOES',
  'HAND_ITEM',
  'FACE_ACCESSORY',
  'HEADWEAR',
  'AURA',
  'PET',
  'BACKGROUND',
  'FRAME',
  'STATUS',
]
export const OPTIONAL_CATEGORIES: CosmeticCategory[] = AVATAR_CATEGORIES.filter(
  (category) => !REQUIRED_CATEGORIES.includes(category),
)

/** Eigener Avatar und die Teile, aus denen er sich zusammensetzen lässt */
export const useAvatarStore = defineStore('avatar', () => {
  const client = useApiClient()
  const config = useAppConfig()
  const progress = useProgressStore()

  const avatar = ref<Avatar | null>(null)
  /** `true`, sobald feststeht, ob es einen Avatar gibt (auch wenn keiner existiert) */
  const loaded = ref(false)
  const cosmetics = ref<Cosmetic[]>([])
  /** Gespeicherte Outfits, neueste zuerst */
  const looks = ref<AvatarLook[]>([])

  const parts = computed<AvatarParts | null>(() => avatar.value?.parts ?? null)
  const face = computed<FaceSettings>(() => faceOf(avatar.value?.face))
  const skinTone = computed<SkinTone>(() => avatar.value?.skinTone ?? DEFAULT_SKIN_TONE)
  const hairColor = computed<HairColor>(() => avatar.value?.hairColor ?? DEFAULT_HAIR_COLOR)
  const eyeColor = computed<EyeColor>(() => avatar.value?.eyeColor ?? DEFAULT_EYE_COLOR)
  /** Gespeicherter Stand als Entwurf für den Editor, ohne Avatar der Vorschlag für den ersten */
  const draft = computed<AvatarDraft>(() => draftOf(avatar.value))

  /** In der Verwaltung hochgeladene Bilder je Teil, als vollständige Adresse beim Backend */
  const images = computed<Record<string, string>>(() =>
    Object.fromEntries(
      cosmetics.value
        .filter((cosmetic) => cosmetic.imageUrl !== null)
        .map((cosmetic) => [cosmetic.key, backendUrl(cosmetic.imageUrl ?? '', config.apiBaseUrl)]),
    ),
  )

  /** Name eines Teils aus der Verwaltung in der aktuellen Sprache, sonst aus den Texten der App */
  function nameOf(key: string): string {
    const cosmetic = cosmetics.value.find((candidate) => candidate.key === key)
    return cosmetic ? localName(cosmetic) || cosmeticName(key) : cosmeticName(key)
  }

  /** Teile je Kategorie, freigeschaltete zuerst, sonst in der Reihenfolge der Verwaltung */
  const byCategory = computed(() => {
    const groups = new Map<CosmeticCategory, Cosmetic[]>()
    for (const cosmetic of cosmetics.value) {
      groups.set(cosmetic.category, [...(groups.get(cosmetic.category) ?? []), cosmetic])
    }
    for (const [category, list] of groups) {
      groups.set(
        category,
        [...list].sort((a, b) => Number(b.unlocked) - Number(a.unlocked)),
      )
    }
    return groups
  })

  async function load(): Promise<Avatar | null> {
    avatar.value = await gamificationApi.fetchAvatar(client)
    loaded.value = true
    return avatar.value
  }

  /**
   * Lädt den Avatar und die Teile (für hochgeladene Bilder) einmal; Fehler bleiben still, dann
   * zeigt die App weiter die Initialen bzw. ihre eigenen Bilder
   */
  async function ensureLoaded(): Promise<void> {
    if (loaded.value) {
      return
    }
    await Promise.allSettled([load(), cosmetics.value.length > 0 ? null : loadCosmetics()])
  }

  async function loadCosmetics(): Promise<Cosmetic[]> {
    cosmetics.value = await gamificationApi.fetchCosmetics(client)
    setUploadedImages(images.value)
    setPlacements(
      Object.fromEntries(cosmetics.value.map((cosmetic) => [cosmetic.key, cosmetic.placement])),
    )
    return cosmetics.value
  }

  /** Speichert den Avatar; liefert die XP, die das Speichern gebracht hat (nur beim ersten Mal) */
  async function save(next: AvatarDraft): Promise<number> {
    avatar.value = await gamificationApi.saveAvatar(client, next)
    loaded.value = true
    if (avatar.value.xpAwarded > 0) {
      await progress.refresh()
    }
    return avatar.value.xpAwarded
  }

  async function loadLooks(): Promise<AvatarLook[]> {
    looks.value = await gamificationApi.fetchLooks(client)
    return looks.value
  }

  /** Speichert Haare, Kleidung, Schuhe und Zubehör des Entwurfs mit seiner Haarfarbe als Outfit */
  async function saveLook(name: string, from: AvatarDraft): Promise<AvatarLook> {
    const parts = Object.fromEntries(
      WEARABLE_CATEGORIES.flatMap((category) => {
        const key = from.parts[category]
        return key ? [[category, key]] : []
      }),
    ) as AvatarParts
    const look = await gamificationApi.createLook(client, {
      name: name.trim(),
      parts,
      hairColor: from.hairColor,
    })
    looks.value = [look, ...looks.value]
    return look
  }

  async function removeLook(id: number): Promise<void> {
    await gamificationApi.deleteLook(client, id)
    looks.value = looks.value.filter((look) => look.id !== id)
  }

  function reset(): void {
    avatar.value = null
    looks.value = []
    loaded.value = false
    cosmetics.value = []
    setUploadedImages({})
    setPlacements({})
  }

  return {
    avatar,
    loaded,
    cosmetics,
    looks,
    parts,
    face,
    skinTone,
    hairColor,
    eyeColor,
    draft,
    byCategory,
    images,
    nameOf,
    load,
    ensureLoaded,
    loadCosmetics,
    loadLooks,
    saveLook,
    removeLook,
    save,
    reset,
  }
})
