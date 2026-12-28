import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import * as gamificationApi from '@/api/gamification'
import { useApiClient, useAppConfig } from '@/api/injection'
import { backendUrl } from '@/api/urls'
import type {
  Avatar,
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
  'OUTFIT',
  'SHOES',
  'FACE_ACCESSORY',
  'HEADWEAR',
  'PET',
  'BACKGROUND',
]
export const OPTIONAL_CATEGORIES: CosmeticCategory[] = AVATAR_CATEGORIES.filter(
  (category) => !REQUIRED_CATEGORIES.includes(category),
)

/**
 * Eigene Avatare und die Teile, aus denen sie sich zusammensetzen lassen. Man kann mehrere Avatare speichern;
 * der aktive (`avatar`) ist das Profilbild überall in der App. Später können andere Funktionen einen der
 * gespeicherten Avatare wählen, deshalb hat jeder eine ID.
 */
export const useAvatarStore = defineStore('avatar', () => {
  const client = useApiClient()
  const config = useAppConfig()
  const progress = useProgressStore()

  /** Alle eigenen Avatare in der Reihenfolge, in der sie entstanden sind */
  const avatars = ref<Avatar[]>([])
  /** Der aktive Avatar, also das Profilbild; `null`, solange es keinen gibt */
  const avatar = computed<Avatar | null>(
    () => avatars.value.find((candidate) => candidate.active) ?? null,
  )
  const activeId = computed<number | null>(() => avatar.value?.id ?? null)
  /** `true`, sobald feststeht, ob es einen Avatar gibt (auch wenn keiner existiert) */
  const loaded = ref(false)
  const cosmetics = ref<Cosmetic[]>([])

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
    avatars.value = await gamificationApi.fetchAvatars(client)
    loaded.value = true
    return avatar.value
  }

  /** Übernimmt einen gespeicherten Avatar: neu oder ersetzt, und ist er aktiv, verlieren die anderen die Rolle */
  function remember(saved: Avatar): void {
    const rest = avatars.value.map((candidate) =>
      saved.active && candidate.id !== saved.id ? { ...candidate, active: false } : candidate,
    )
    avatars.value = rest.some((candidate) => candidate.id === saved.id)
      ? rest.map((candidate) => (candidate.id === saved.id ? saved : candidate))
      : [...rest, saved]
    loaded.value = true
  }

  async function afterSave(saved: Avatar): Promise<Avatar> {
    remember(saved)
    if (saved.xpAwarded > 0) {
      await progress.refresh()
    }
    return saved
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

  /** Speichert den aktiven Avatar (ohne Avatar den ersten); liefert die XP, die das gebracht hat */
  async function save(next: AvatarDraft): Promise<number> {
    const saved = await afterSave(await gamificationApi.saveAvatar(client, next))
    return saved.xpAwarded
  }

  /**
   * Speichert einen gespeicherten (`id`) oder neuen Avatar (`null`) und macht ihn zum Profilbild;
   * liefert seine ID
   */
  async function saveAs(id: number | null, next: AvatarDraft): Promise<number> {
    const saved =
      id === null
        ? await gamificationApi.createAvatar(client, next)
        : await gamificationApi.updateAvatar(client, id, next)
    return (await afterSave(saved)).id
  }

  /** Macht einen gespeicherten Avatar zum Profilbild */
  async function activate(id: number): Promise<void> {
    remember(await gamificationApi.activateAvatar(client, id))
  }

  /** Löscht gespeicherte Avatare auf einmal (alle oder keinen); der aktive bleibt immer */
  async function remove(ids: readonly number[]): Promise<void> {
    const wanted = ids.filter((id) => id !== activeId.value)
    if (wanted.length === 0) {
      return
    }
    await gamificationApi.deleteAvatars(client, wanted)
    avatars.value = avatars.value.filter((candidate) => !wanted.includes(candidate.id))
  }

  function reset(): void {
    avatars.value = []
    loaded.value = false
    cosmetics.value = []
    setUploadedImages({})
    setPlacements({})
  }

  return {
    avatars,
    avatar,
    activeId,
    loaded,
    cosmetics,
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
    save,
    saveAs,
    activate,
    remove,
    reset,
  }
})
