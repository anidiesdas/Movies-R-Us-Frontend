<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import type {
  AvatarLook,
  AvatarParts,
  Cosmetic,
  CosmeticCategory,
  EyeColor,
  HairColor,
  HairLength,
  HairShape,
  HairTexture,
  SkinTone,
} from '@/api/types'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import AvatarFigure from '@/components/AvatarFigure.vue'
import AvatarPart from '@/components/AvatarPart.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FormField from '@/components/FormField.vue'
import {
  type AvatarDraft,
  DEFAULT_FACE,
  draftOf,
  BROW_SETTINGS,
  EYE_SETTINGS,
  FACE_STEP_MAX,
  FACE_STEP_MIN,
  EYE_COLORS,
  eyeColorVar,
  HAIR_COLORS,
  hairColorVar,
  type FaceSetting,
  MOUTH_SETTINGS,
  GLASSES_SETTINGS,
  NOSE_SETTINGS,
  hasArtwork,
  MAX_LOOKS,
  randomDraft,
  sameDraft,
  SKIN_TONES,
  skinColorVar,
  variantFamily,
  wearLook,
  wearsLook,
  withoutBlockedHairBack,
} from '@/composables/useAvatar'
import { localName, requirementText, t } from '@/i18n'
import { AVATAR_CATEGORIES, OPTIONAL_CATEGORIES, useAvatarStore } from '@/stores/avatar'

const store = useAvatarStore()
const route = useRoute()

const loading = ref(true)
const loadError = ref<string | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)
const status = ref<string | null>(null)

/** Auswahl im Editor mit Haut- und Haarfarbe und Gesicht; gespeichert wird erst mit dem Knopf */
const draft = ref<AvatarDraft>(draftOf(null))
/** Gesperrtes Teil, dessen Hinweis gerade offen ist (Antippen am Handy, Tastatur) */
const openLock = ref<string | null>(null)
const category = ref<CosmeticCategory>('BODY')
/** Statt einer Ebene sind die gespeicherten Outfits offen */
const showLooks = ref(false)

/** Symbol je Ebene in der Leiste oben, wie in einem Shop */
const CATEGORY_ICONS: Record<CosmeticCategory, IconName> = {
  BACKGROUND: 'layer-background',
  AURA: 'layer-aura',
  HAIR_BACK: 'layer-hair-back',
  BODY: 'layer-body',
  FACE: 'layer-eyes',
  EYEBROWS: 'layer-eyebrows',
  NOSE: 'layer-nose',
  MOUTH: 'layer-mouth',
  HAIR_FRONT: 'layer-hair',
  OUTFIT: 'layer-outfit',
  SHOES: 'layer-shoes',
  HAND_ITEM: 'layer-hand-item',
  FACE_ACCESSORY: 'layer-glasses',
  HEADWEAR: 'layer-headwear',
  PET: 'layer-pet',
  FRAME: 'layer-frame',
  STATUS: 'layer-status',
}

function openCategory(next: CosmeticCategory): void {
  category.value = next
  showLooks.value = false
  openLock.value = null
}

/** Welche Teile die Auswahl zeigt: alle, nur freigeschaltete oder nur gesperrte; gilt für jede Ebene */
type Ownership = 'all' | 'unlocked' | 'locked'
const OWNERSHIPS: Ownership[] = ['all', 'unlocked', 'locked']
const ownership = ref<Ownership>('all')

const fromOnboarding = computed(() => route.query.from === 'onboarding')
const isNew = computed(() => store.avatar === null)
const changed = computed(() => isNew.value || !sameDraft(draft.value, store.draft))

/** Ebenen, die unter einer anderen mit ausgewählt werden und kein eigenes Symbol haben */
const NESTED_LAYERS: Partial<Record<CosmeticCategory, CosmeticCategory[]>> = { FACE: ['EYEBROWS'] }
const NESTED = Object.values(NESTED_LAYERS).flat()

/** Teile einer Ebene, die man sehen kann; Teile ohne Grafik erscheinen erst mit ihrem Bild */
function optionsOf(layer: CosmeticCategory): Cosmetic[] {
  return (store.byCategory.get(layer) ?? []).filter((cosmetic) => hasArtwork(layer, cosmetic.key))
}

/**
 * Filter für Frisuren nach Länge, Struktur und Form. Innerhalb einer Gruppe genügt eins der gewählten
 * Merkmale, über die Gruppen hinweg müssen alle passen; eine leere Gruppe filtert nicht.
 */
const HAIR_LENGTHS: HairLength[] = ['SHORT', 'MEDIUM', 'LONG']
const HAIR_TEXTURES: HairTexture[] = ['STRAIGHT', 'WAVY', 'CURLY']
const HAIR_SHAPES: HairShape[] = ['OPEN', 'UPDO']
const hairFilter = reactive({
  length: [] as HairLength[],
  texture: [] as HairTexture[],
  shape: [] as HairShape[],
})
const hairFiltering = computed(
  () => hairFilter.length.length + hairFilter.texture.length + hairFilter.shape.length > 0,
)
/** Die Filter gibt es, sobald eine Frisur Merkmale vom Backend hat */
const hairFilterable = computed(() =>
  optionsOf('HAIR_FRONT').some((cosmetic) => cosmetic.hair !== null),
)

function matchesHair(cosmetic: Cosmetic): boolean {
  const traits = cosmetic.hair
  if (!hairFiltering.value) {
    return true
  }
  if (traits === null) {
    return false
  }
  return (
    (hairFilter.length.length === 0 || hairFilter.length.includes(traits.length)) &&
    (hairFilter.texture.length === 0 ||
      (traits.texture !== null && hairFilter.texture.includes(traits.texture))) &&
    (hairFilter.shape.length === 0 || hairFilter.shape.includes(traits.shape))
  )
}

/** Teile zur Auswahl, Frisuren nach den gewählten Merkmalen gefiltert */
function choicesOf(layer: CosmeticCategory): Cosmetic[] {
  const list = optionsOf(layer)
  return layer === 'HAIR_FRONT' ? list.filter(matchesHair) : list
}

/** Eine Gruppe je Merkmal, jede Option schaltet ihr Merkmal an oder aus */
function toggled<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}
const hairFilterGroups = computed(() => [
  {
    name: 'length',
    title: t.avatar.hairFilter.length,
    options: HAIR_LENGTHS.map((value) => ({
      value,
      label: t.avatar.hairFilter.lengths[value],
      checked: hairFilter.length.includes(value),
      toggle: () => (hairFilter.length = toggled(hairFilter.length, value)),
    })),
  },
  {
    name: 'texture',
    title: t.avatar.hairFilter.texture,
    options: HAIR_TEXTURES.map((value) => ({
      value,
      label: t.avatar.hairFilter.textures[value],
      checked: hairFilter.texture.includes(value),
      toggle: () => (hairFilter.texture = toggled(hairFilter.texture, value)),
    })),
  },
  {
    name: 'shape',
    title: t.avatar.hairFilter.shape,
    options: HAIR_SHAPES.map((value) => ({
      value,
      label: t.avatar.hairFilter.shapes[value],
      checked: hairFilter.shape.includes(value),
      toggle: () => (hairFilter.shape = toggled(hairFilter.shape, value)),
    })),
  },
])

function resetHairFilter(): void {
  hairFilter.length = []
  hairFilter.texture = []
  hairFilter.shape = []
}

/** Symbole der Leiste: Ebenen mit mindestens einem Teil, ohne die eingebetteten */
const categories = computed(() =>
  AVATAR_CATEGORIES.filter(
    (candidate) => !NESTED.includes(candidate) && optionsOf(candidate).length > 0,
  ),
)
/** Abschnitte der gewählten Ebene, z. B. unter „Augen“ auch die Augenbrauen */
const sections = computed(() =>
  [category.value, ...(NESTED_LAYERS[category.value] ?? [])].filter(
    (layer) => layer === category.value || optionsOf(layer).length > 0,
  ),
)

/**
 * Teile als Kacheln: Farbvarianten derselben Kleidung erscheinen als eine Kachel, und zwar in der gewählten
 * Farbe oder, solange keine gewählt ist, in der ersten Variante der Liste
 */
function tilesOf(layer: CosmeticCategory, list: Cosmetic[]): Cosmetic[] {
  const current = draft.value.parts[layer]
  return list.filter((cosmetic) => {
    const family = variantFamily(cosmetic.key)
    if (!family) {
      return true
    }
    if (family === variantFamily(current) && list.some((other) => other.key === current)) {
      return cosmetic.key === current
    }
    return cosmetic.key === list.find((other) => variantFamily(other.key) === family)?.key
  })
}

function owned(list: Cosmetic[], filter: Ownership): Cosmetic[] {
  return filter === 'all'
    ? list
    : list.filter((cosmetic) => cosmetic.unlocked === (filter === 'unlocked'))
}

/** Den Filter gibt es nur, wenn in der Ebene etwas gesperrt ist; sonst zeigt sie alle Teile */
const filterable = computed(() =>
  sections.value.some((layer) => optionsOf(layer).some((cosmetic) => !cosmetic.unlocked)),
)
const activeOwnership = computed<Ownership>(() => (filterable.value ? ownership.value : 'all'))

function tilesFor(layer: CosmeticCategory): Cosmetic[] {
  return tilesOf(layer, owned(choicesOf(layer), activeOwnership.value))
}
/** Anzahl der Kacheln je Filter über alle Abschnitte, z. B. „Gesperrt (3)“ */
const ownershipCounts = computed(
  () =>
    Object.fromEntries(
      OWNERSHIPS.map((filter) => [
        filter,
        sections.value.reduce(
          (sum, layer) => sum + tilesOf(layer, owned(choicesOf(layer), filter)).length,
          0,
        ),
      ]),
    ) as Record<Ownership, number>,
)
/** Freiwillige Ebenen haben „Ohne“ (bei der Frisur eine Glatze); „Ohne“ ist immer frei, also nicht unter „Gesperrt“ */
function showsNone(layer: CosmeticCategory): boolean {
  return (
    OPTIONAL_CATEGORIES.includes(layer) &&
    activeOwnership.value !== 'locked' &&
    !(layer === 'HAIR_FRONT' && hairFiltering.value)
  )
}
/** Ob ein Abschnitt etwas zum Wählen hat */
function hasChoices(layer: CosmeticCategory): boolean {
  return tilesFor(layer).length > 0 || showsNone(layer)
}
/** Leer durch die Frisur-Filter meldet der Filter selbst */
const empty = computed(
  () =>
    !(category.value === 'HAIR_FRONT' && hairFiltering.value) &&
    sections.value.every((layer) => tilesFor(layer).length === 0),
)

/**
 * Hautfarbe unter „Körper“ und „Nase“, Haarfarbe unter „Frisur“, Augenfarbe unter „Augen“. Die Augenbrauen
 * haben immer die Haarfarbe und deshalb keine eigene Auswahl.
 */
const SKIN_CATEGORIES: CosmeticCategory[] = ['BODY', 'NOSE']
function showsSkin(layer: CosmeticCategory): boolean {
  return SKIN_CATEGORIES.includes(layer)
}
function showsHair(layer: CosmeticCategory): boolean {
  return layer === 'HAIR_FRONT'
}
function showsEyes(layer: CosmeticCategory): boolean {
  return layer === 'FACE'
}

function chooseSkin(tone: SkinTone): void {
  draft.value = { ...draft.value, skinTone: tone }
  status.value = null
}

function chooseHair(color: HairColor): void {
  draft.value = { ...draft.value, hairColor: color }
  status.value = null
}

function chooseEyes(color: EyeColor): void {
  draft.value = { ...draft.value, eyeColor: color }
  status.value = null
}

/** Name der Kachel: bei Farbvarianten der gemeinsame Name, z. B. „Pulli & Jeans“ */
function tileName(key: string): string {
  const family = variantFamily(key)
  return family ? (t.avatar.families[family.family] ?? store.nameOf(key)) : store.nameOf(key)
}

/**
 * Farbkreise über den Kacheln, wenn das gewählte Teil Farbvarianten hat; Kleidung in nur einer Farbe zeigt
 * ihren einen Kreis trotzdem
 */
function colorChoice(layer: CosmeticCategory) {
  const family = variantFamily(draft.value.parts[layer])
  if (!family) {
    return null
  }
  return family.variants.flatMap((variant) => {
    const cosmetic = optionsOf(layer).find((candidate) => candidate.key === variant.key)
    return cosmetic ? [{ ...variant, unlocked: cosmetic.unlocked }] : []
  })
}

const looksLoadError = ref<string | null>(null)

/** Outfits lädt der Editor getrennt: Fehlen sie, bleibt nur „Meine Outfits“ leer, der Editor geht weiter */
async function loadLooks(): Promise<void> {
  looksLoadError.value = null
  try {
    await store.loadLooks()
  } catch {
    looksLoadError.value = t.avatar.looks.loadError
  }
}

async function load(): Promise<void> {
  loading.value = true
  loadError.value = null
  try {
    const [avatar] = await Promise.all([store.load(), store.loadCosmetics(), loadLooks()])
    draft.value = draftOf(avatar)
  } catch {
    loadError.value = t.avatar.error
  } finally {
    loading.value = false
  }
}

onMounted(load)

function choose(layer: CosmeticCategory, key: string | null): void {
  const rest = Object.fromEntries(
    Object.entries(draft.value.parts).filter(([candidate]) => candidate !== layer),
  ) as AvatarParts
  const parts = withoutBlockedHairBack(
    store.cosmetics,
    key === null ? rest : { ...rest, [layer]: key },
  )
  draft.value = { ...draft.value, parts }
  status.value = null
}

/** Hinweis am Schloss: Titel und Voraussetzung, z. B. „Schalte „Erster Film – 1 Film gesehen“ frei“ */
function unlockHint(cosmetic: Cosmetic): string {
  if (cosmetic.milestone !== null) {
    const title = localName(cosmetic.milestone)
    return t.avatar.unlockable(requirementText(cosmetic.milestone), title === '' ? null : title)
  }
  return cosmetic.unlockType === 'MILESTONE'
    ? t.avatar.unlockSecret
    : t.avatar.unlockable(t.avatar.unlockChallenge)
}

/** Würfelt alles neu: Teile, freiwillige Ebenen, Farben und Regler */
function shuffle(): void {
  draft.value = randomDraft(store.cosmetics, draft.value)
  openLock.value = null
  status.value = null
}

/** Der Vorschlag für neue Avatare */
const isDefault = computed(() => sameDraft(draft.value, draftOf(null)))

function reset(): void {
  draft.value = draftOf(null)
  openLock.value = null
  status.value = null
}

/** Stufen 1 bis 3, als Kreise auf dem Schieberegler */
const FACE_LEVELS = Array.from(
  { length: FACE_STEP_MAX - FACE_STEP_MIN + 1 },
  (_, index) => FACE_STEP_MIN + index,
)

/** Neue Stufe aus dem Schieberegler; jede Einstellung ist unabhängig von den anderen */
function setLevel(setting: FaceSetting, event: Event): void {
  const level = Number((event.target as HTMLInputElement).value)
  if (level < FACE_STEP_MIN || level > FACE_STEP_MAX) {
    return
  }
  draft.value = { ...draft.value, face: { ...draft.value.face, [setting]: level } }
  status.value = null
}

function levelText(setting: FaceSetting): string {
  const level = draft.value.face[setting]
  const texts = t.avatar.face.settings[setting]
  if (level < DEFAULT_FACE[setting]) {
    return texts.less
  }
  return level > DEFAULT_FACE[setting] ? texts.more : t.avatar.face.default
}

/** Einstellungen über den Teilen: bei Augen, Mund, Augenbrauen, Nase und Brille (nicht bei „Ohne“) */
function faceControls(layer: CosmeticCategory) {
  if (layer === 'FACE') {
    return { title: t.avatar.face.eyesTitle, settings: EYE_SETTINGS }
  }
  if (layer === 'EYEBROWS' && draft.value.parts.EYEBROWS !== undefined) {
    return { title: t.avatar.face.browsTitle, settings: BROW_SETTINGS }
  }
  if (layer === 'NOSE' && draft.value.parts.NOSE !== undefined) {
    return { title: t.avatar.face.noseTitle, settings: NOSE_SETTINGS }
  }
  if (layer === 'MOUTH') {
    return { title: t.avatar.face.mouthTitle, settings: MOUTH_SETTINGS }
  }
  if (layer === 'FACE_ACCESSORY' && draft.value.parts.FACE_ACCESSORY !== undefined) {
    return { title: t.avatar.face.glassesTitle, settings: GLASSES_SETTINGS }
  }
  return null
}

function toggleLock(key: string): void {
  openLock.value = openLock.value === key ? null : key
}

function undo(): void {
  draft.value = { ...store.draft }
  openLock.value = null
  status.value = null
}

async function save(): Promise<void> {
  if (saving.value) {
    return
  }
  saving.value = true
  saveError.value = null
  try {
    await store.save(draft.value)
    status.value = t.avatar.saved
  } catch (error) {
    saveError.value = error instanceof Error ? error.message : t.common.unknownError
  } finally {
    saving.value = false
  }
}

const lookName = ref('')
const lookBusy = ref(false)
const lookError = ref<string | null>(null)
const lookToDelete = ref<AvatarLook | null>(null)
const looksFull = computed(() => store.looks.length >= MAX_LOOKS)

/** Speichert Haare, Kleidung, Schuhe und Zubehör der aktuellen Auswahl als Outfit */
async function saveLook(): Promise<void> {
  const name = lookName.value.trim()
  if (lookBusy.value || name === '' || looksFull.value) {
    return
  }
  lookBusy.value = true
  lookError.value = null
  try {
    await store.saveLook(name, draft.value)
    lookName.value = ''
    status.value = t.avatar.looks.saved(name)
  } catch (error) {
    lookError.value = error instanceof Error ? error.message : t.common.unknownError
  } finally {
    lookBusy.value = false
  }
}

/** Zieht ein Outfit an; gespeichert wird der Avatar wie immer mit dem Knopf */
function wear(look: AvatarLook): void {
  draft.value = wearLook(store.cosmetics, draft.value, look)
  openLock.value = null
  status.value = t.avatar.looks.worn(look.name)
}

/** Vorschau: die eigene Figur mit dem Outfit */
function lookPreview(look: AvatarLook): AvatarDraft {
  return wearLook(store.cosmetics, draft.value, look)
}

async function confirmDeleteLook(): Promise<void> {
  const look = lookToDelete.value
  if (!look || lookBusy.value) {
    return
  }
  lookBusy.value = true
  lookError.value = null
  try {
    await store.removeLook(look.id)
    lookToDelete.value = null
  } catch (error) {
    lookError.value = error instanceof Error ? error.message : t.common.unknownError
  } finally {
    lookBusy.value = false
  }
}

const statusText = computed(() => {
  if (status.value) {
    return status.value
  }
  return changed.value && !isNew.value ? t.avatar.unsaved : null
})
</script>

<template>
  <div class="avatar-view">
    <header class="avatar-view__header">
      <h1>{{ t.avatar.title }}</h1>
      <p class="avatar-view__intro">{{ t.avatar.intro }}</p>
    </header>

    <p v-if="loading" class="notice" role="status">{{ t.common.loading }}</p>

    <div v-else-if="loadError" class="notice notice--error avatar-view__error" role="alert">
      <span>{{ loadError }}</span>
      <button type="button" class="button button--small" @click="load">
        {{ t.common.retry }}
      </button>
    </div>

    <div v-else class="avatar-view__editor">
      <section class="card avatar-view__stage" :aria-label="t.avatar.previewLabel">
        <div class="avatar-view__figure">
          <AvatarFigure
            :parts="draft.parts"
            :skin-tone="draft.skinTone"
            :hair-color="draft.hairColor"
            :eye-color="draft.eyeColor"
            :face="draft.face"
            :label="t.avatar.previewLabel"
          />
        </div>
        <p class="avatar-view__status" role="status">{{ statusText }}</p>
        <p v-if="saveError" class="notice notice--error" role="alert">{{ saveError }}</p>
        <div class="avatar-view__actions">
          <button
            type="button"
            class="button button--primary"
            :disabled="saving || !changed"
            @click="save"
          >
            <AppIcon name="check" :size="18" />
            {{ saving ? t.avatar.saving : t.avatar.save }}
          </button>
          <button
            v-if="changed && !isNew"
            type="button"
            class="button button--ghost"
            :disabled="saving"
            @click="undo"
          >
            {{ t.avatar.undo }}
          </button>
        </div>
        <RouterLink
          v-if="fromOnboarding && !isNew"
          :to="{ name: 'onboarding' }"
          class="button button--accent avatar-view__next"
        >
          {{ t.avatar.toOnboarding }}
        </RouterLink>
        <RouterLink v-else-if="!isNew" :to="{ name: 'progress' }" class="avatar-view__link">
          <AppIcon name="trophy" :size="18" />
          {{ t.avatar.toProgress }}
        </RouterLink>
      </section>

      <section class="card avatar-view__parts" aria-labelledby="avatar-category-title">
        <div class="avatar-view__tabs" role="radiogroup" :aria-label="t.avatar.categoriesLabel">
          <label
            v-for="candidate in categories"
            :key="candidate"
            class="avatar-view__tab"
            :class="{ 'avatar-view__tab--active': !showLooks && category === candidate }"
            :for="`avatar-category-${candidate}`"
            :title="t.avatar.categories[candidate]"
          >
            <input
              :id="`avatar-category-${candidate}`"
              type="radio"
              class="visually-hidden"
              name="avatar-category"
              :value="candidate"
              :checked="!showLooks && category === candidate"
              @change="openCategory(candidate)"
            />
            <AppIcon :name="CATEGORY_ICONS[candidate]" :size="26" />
            <span class="visually-hidden">{{ t.avatar.categories[candidate] }}</span>
          </label>
          <label
            class="avatar-view__tab avatar-view__tab--looks"
            :class="{ 'avatar-view__tab--active': showLooks }"
            for="avatar-category-LOOKS"
            :title="t.avatar.looks.tab"
          >
            <input
              id="avatar-category-LOOKS"
              type="radio"
              class="visually-hidden"
              name="avatar-category"
              value="LOOKS"
              :checked="showLooks"
              @change="showLooks = true"
            />
            <AppIcon name="hanger" :size="26" />
            <span class="visually-hidden">{{ t.avatar.looks.tab }}</span>
          </label>
        </div>
        <div class="avatar-view__toolbar">
          <h2 id="avatar-category-title" class="avatar-view__category-title">
            {{ showLooks ? t.avatar.looks.tab : t.avatar.categories[category] }}
          </h2>
          <button
            type="button"
            class="button button--small"
            :title="t.avatar.randomLabel"
            :disabled="saving"
            @click="shuffle"
          >
            <AppIcon name="dice" :size="18" />
            {{ t.avatar.random }}
          </button>
          <button
            type="button"
            class="button button--small"
            :title="t.avatar.resetLabel"
            :disabled="saving || isDefault"
            @click="reset"
          >
            <AppIcon name="reset" :size="18" />
            {{ t.avatar.reset }}
          </button>
        </div>

        <div v-if="showLooks" class="avatar-view__looks">
          <form class="avatar-view__look-form" @submit.prevent="saveLook">
            <FormField
              v-model="lookName"
              :label="t.avatar.looks.nameLabel"
              :placeholder="t.avatar.looks.namePlaceholder"
              :maxlength="30"
              :hint="
                looksFull
                  ? t.avatar.looks.full(MAX_LOOKS)
                  : t.avatar.looks.hint(store.looks.length, MAX_LOOKS)
              "
              :error="lookError"
            />
            <button
              type="submit"
              class="button button--primary"
              :disabled="lookBusy || lookName.trim() === '' || looksFull"
            >
              <AppIcon name="plus" :size="18" />
              {{ t.avatar.looks.save }}
            </button>
          </form>
          <p v-if="looksLoadError" class="notice notice--error" role="alert">
            {{ looksLoadError }}
          </p>
          <p v-else-if="store.looks.length === 0" class="avatar-view__empty">
            {{ t.avatar.looks.empty }}
          </p>
          <ul v-else class="avatar-view__look-list" :aria-label="t.avatar.looks.listLabel">
            <li
              v-for="look in store.looks"
              :key="look.id"
              class="avatar-view__look"
              :class="{ 'avatar-view__look--active': wearsLook(draft, look) }"
            >
              <button
                type="button"
                class="avatar-view__look-wear"
                :aria-label="t.avatar.looks.wearLabel(look.name)"
                :aria-pressed="wearsLook(draft, look)"
                @click="wear(look)"
              >
                <span class="avatar-view__look-figure">
                  <AvatarFigure
                    :parts="lookPreview(look).parts"
                    :skin-tone="draft.skinTone"
                    :hair-color="look.hairColor"
                    :eye-color="draft.eyeColor"
                    :face="draft.face"
                    :label="null"
                  />
                </span>
                <span class="avatar-view__look-name">{{ look.name }}</span>
              </button>
              <button
                type="button"
                class="avatar-view__look-delete"
                :aria-label="t.avatar.looks.deleteLabel(look.name)"
                :title="t.avatar.looks.deleteLabel(look.name)"
                @click="lookToDelete = look"
              >
                <AppIcon name="trash" :size="16" />
              </button>
            </li>
          </ul>
          <ConfirmDialog
            :open="lookToDelete !== null"
            :title="t.avatar.looks.deleteTitle"
            :text="t.avatar.looks.deleteText(lookToDelete?.name ?? '')"
            :confirm-label="t.avatar.looks.deleteTitle"
            danger
            :busy="lookBusy"
            :error="lookError"
            @cancel="lookToDelete = null"
            @confirm="confirmDeleteLook"
          />
        </div>

        <template v-else>
          <fieldset v-if="filterable" class="avatar-view__filter">
            <legend class="visually-hidden">{{ t.avatar.filter.label }}</legend>
            <label
              v-for="filter in OWNERSHIPS"
              :key="filter"
              class="avatar-view__filter-option"
              :class="{ 'avatar-view__filter-option--active': ownership === filter }"
              :for="`avatar-filter-${filter}`"
            >
              <input
                :id="`avatar-filter-${filter}`"
                v-model="ownership"
                type="radio"
                class="visually-hidden"
                name="avatar-filter"
                :value="filter"
              />
              {{ t.avatar.filter[filter] }}
              <span class="avatar-view__filter-count">{{ ownershipCounts[filter] }}</span>
            </label>
          </fieldset>

          <section
            v-for="layer in sections"
            :key="layer"
            class="avatar-view__section"
            :aria-label="sections.length > 1 ? t.avatar.categories[layer] : undefined"
          >
            <!-- Nur eingebettete Ebenen bekommen eine Überschrift; die erste heißt wie die Ebene oben -->
            <h3 v-if="layer !== category" class="avatar-view__section-title">
              {{ t.avatar.categories[layer] }}
            </h3>
            <fieldset v-if="faceControls(layer)" class="avatar-view__face">
              <legend class="visually-hidden">{{ faceControls(layer)?.title }}</legend>
              <label
                v-for="setting in faceControls(layer)?.settings"
                :key="setting"
                class="avatar-view__slider"
                :for="`avatar-slider-${setting}`"
              >
                <span class="avatar-view__slider-label">
                  {{ t.avatar.face.settings[setting].label }}
                </span>
                <span
                  class="avatar-view__track"
                  :style="{
                    '--value':
                      (draft.face[setting] - FACE_STEP_MIN) / (FACE_STEP_MAX - FACE_STEP_MIN),
                  }"
                >
                  <span class="avatar-view__line" aria-hidden="true"></span>
                  <span
                    v-for="level in FACE_LEVELS"
                    :key="level"
                    class="avatar-view__stop"
                    :class="{ 'avatar-view__stop--reached': level <= draft.face[setting] }"
                    :style="{ '--stop': (level - FACE_STEP_MIN) / (FACE_STEP_MAX - FACE_STEP_MIN) }"
                    aria-hidden="true"
                  ></span>
                  <input
                    :id="`avatar-slider-${setting}`"
                    type="range"
                    class="avatar-view__range"
                    :min="FACE_STEP_MIN"
                    :max="FACE_STEP_MAX"
                    step="1"
                    :value="draft.face[setting]"
                    :aria-label="t.avatar.face.settings[setting].name"
                    :aria-valuetext="levelText(setting)"
                    @input="setLevel(setting, $event)"
                  />
                  <span class="avatar-view__thumb-knob" aria-hidden="true"></span>
                </span>
              </label>
            </fieldset>

            <fieldset v-if="showsSkin(layer)" class="avatar-view__colors">
              <legend class="avatar-view__colors-title">{{ t.avatar.skinTone }}</legend>
              <label
                v-for="(tone, index) in SKIN_TONES"
                :key="tone"
                class="avatar-view__color"
                :class="{ 'avatar-view__color--active': draft.skinTone === tone }"
                :for="`avatar-skin-${tone}`"
                :title="t.avatar.skinTones(index + 1)"
              >
                <input
                  :id="`avatar-skin-${tone}`"
                  type="radio"
                  class="visually-hidden"
                  name="avatar-skin-tone"
                  :checked="draft.skinTone === tone"
                  :aria-label="t.avatar.skinTones(index + 1)"
                  @change="chooseSkin(tone)"
                />
                <span
                  class="avatar-view__swatch"
                  :style="{ backgroundColor: skinColorVar(tone) }"
                  aria-hidden="true"
                ></span>
              </label>
            </fieldset>

            <fieldset v-if="showsHair(layer)" class="avatar-view__colors">
              <legend class="avatar-view__colors-title">{{ t.avatar.hairColor }}</legend>
              <label
                v-for="color in HAIR_COLORS"
                :key="color"
                class="avatar-view__color"
                :class="{ 'avatar-view__color--active': draft.hairColor === color }"
                :for="`avatar-hair-color-${color}`"
                :title="t.avatar.hairColors[color]"
              >
                <input
                  :id="`avatar-hair-color-${color}`"
                  type="radio"
                  class="visually-hidden"
                  name="avatar-hair-color"
                  :checked="draft.hairColor === color"
                  :aria-label="t.avatar.hairColors[color]"
                  @change="chooseHair(color)"
                />
                <span
                  class="avatar-view__swatch"
                  :style="{ backgroundColor: hairColorVar(color) }"
                  aria-hidden="true"
                ></span>
              </label>
            </fieldset>

            <div
              v-if="showsHair(layer) && hairFilterable"
              class="avatar-view__hair-filter"
              role="group"
              :aria-label="t.avatar.hairFilter.label"
            >
              <fieldset
                v-for="group in hairFilterGroups"
                :key="group.name"
                class="avatar-view__filter avatar-view__hair-group"
              >
                <legend class="avatar-view__colors-title">{{ group.title }}</legend>
                <label
                  v-for="option in group.options"
                  :key="option.value"
                  class="avatar-view__filter-option"
                  :class="{ 'avatar-view__filter-option--active': option.checked }"
                  :for="`avatar-hair-${group.name}-${option.value}`"
                >
                  <input
                    :id="`avatar-hair-${group.name}-${option.value}`"
                    type="checkbox"
                    class="visually-hidden"
                    :checked="option.checked"
                    @change="option.toggle()"
                  />
                  {{ option.label }}
                </label>
              </fieldset>
              <button
                v-if="hairFiltering"
                type="button"
                class="button button--ghost avatar-view__hair-reset"
                @click="resetHairFilter"
              >
                {{ t.avatar.hairFilter.reset }}
              </button>
              <!-- Die Live-Region bleibt im DOM, damit Screenreader den Hinweis sicher ansagen -->
              <p class="avatar-view__empty avatar-view__hair-status" role="status">
                {{ hairFiltering && tilesFor(layer).length === 0 ? t.avatar.hairFilter.empty : '' }}
              </p>
            </div>

            <fieldset v-if="showsEyes(layer)" class="avatar-view__colors">
              <legend class="avatar-view__colors-title">{{ t.avatar.eyeColor }}</legend>
              <label
                v-for="color in EYE_COLORS"
                :key="color"
                class="avatar-view__color"
                :class="{ 'avatar-view__color--active': draft.eyeColor === color }"
                :for="`avatar-eye-color-${color}`"
                :title="t.avatar.eyeColors[color]"
              >
                <input
                  :id="`avatar-eye-color-${color}`"
                  type="radio"
                  class="visually-hidden"
                  name="avatar-eye-color"
                  :checked="draft.eyeColor === color"
                  :aria-label="t.avatar.eyeColors[color]"
                  @change="chooseEyes(color)"
                />
                <span
                  class="avatar-view__swatch"
                  :style="{ backgroundColor: eyeColorVar(color) }"
                  aria-hidden="true"
                ></span>
              </label>
            </fieldset>

            <fieldset v-if="colorChoice(layer)" class="avatar-view__colors">
              <legend class="avatar-view__colors-title">{{ t.avatar.color }}</legend>
              <label
                v-for="variant in colorChoice(layer)"
                :key="variant.key"
                class="avatar-view__color"
                :class="{
                  'avatar-view__color--active': draft.parts[layer] === variant.key,
                  'avatar-view__color--locked': !variant.unlocked,
                }"
                :for="`avatar-color-${variant.key}`"
                :title="store.nameOf(variant.key)"
              >
                <input
                  :id="`avatar-color-${variant.key}`"
                  type="radio"
                  class="visually-hidden"
                  :name="`avatar-color-${layer}`"
                  :checked="draft.parts[layer] === variant.key"
                  :disabled="!variant.unlocked"
                  :aria-label="store.nameOf(variant.key)"
                  @change="choose(layer, variant.key)"
                />
                <span
                  class="avatar-view__swatch"
                  :class="`avatar-view__swatch--${variant.color}`"
                  aria-hidden="true"
                ></span>
              </label>
            </fieldset>

            <div
              v-if="hasChoices(layer)"
              class="avatar-view__options"
              role="radiogroup"
              :aria-label="t.avatar.categories[layer]"
            >
              <label
                v-if="showsNone(layer)"
                class="avatar-view__option"
                :class="{ 'avatar-view__option--active': draft.parts[layer] === undefined }"
                :for="`avatar-part-none-${layer}`"
              >
                <input
                  :id="`avatar-part-none-${layer}`"
                  type="radio"
                  class="visually-hidden"
                  :name="`avatar-part-${layer}`"
                  :checked="draft.parts[layer] === undefined"
                  @change="choose(layer, null)"
                />
                <span class="avatar-view__thumb avatar-view__none" aria-hidden="true">
                  <AppIcon name="close" :size="28" />
                </span>
                <span class="visually-hidden">{{ t.avatar.none }}</span>
              </label>
              <div
                v-for="cosmetic in tilesFor(layer)"
                :key="cosmetic.key"
                class="avatar-view__slot"
                :class="{ 'avatar-view__slot--open': openLock === cosmetic.key }"
              >
                <label
                  class="avatar-view__option"
                  :class="{
                    'avatar-view__option--active': draft.parts[layer] === cosmetic.key,
                    'avatar-view__option--locked': !cosmetic.unlocked,
                  }"
                  :for="`avatar-part-${cosmetic.key}`"
                >
                  <input
                    :id="`avatar-part-${cosmetic.key}`"
                    type="radio"
                    class="visually-hidden"
                    :name="`avatar-part-${layer}`"
                    :value="cosmetic.key"
                    :checked="draft.parts[layer] === cosmetic.key"
                    :disabled="!cosmetic.unlocked"
                    :aria-describedby="
                      cosmetic.unlocked ? undefined : `avatar-lock-${cosmetic.key}`
                    "
                    @change="choose(layer, cosmetic.key)"
                  />
                  <span class="avatar-view__thumb">
                    <AvatarPart
                      :category="layer"
                      :cosmetic-key="cosmetic.key"
                      :skin-tone="draft.skinTone"
                      :hair-color="draft.hairColor"
                      :eye-color="draft.eyeColor"
                    />
                  </span>
                  <span class="visually-hidden">{{ tileName(cosmetic.key) }}</span>
                  <span
                    v-if="cosmetic.unlocked && cosmetic.rarity !== 'COMMON'"
                    class="avatar-view__rarity"
                    :class="`avatar-view__rarity--${cosmetic.rarity.toLowerCase()}`"
                  >
                    {{ t.avatar.rarity[cosmetic.rarity] }}
                  </span>
                </label>
                <template v-if="!cosmetic.unlocked">
                  <button
                    type="button"
                    class="avatar-view__lock"
                    :aria-label="unlockHint(cosmetic)"
                    :aria-expanded="openLock === cosmetic.key"
                    :aria-controls="`avatar-lock-${cosmetic.key}`"
                    @click="toggleLock(cosmetic.key)"
                    @keydown.escape="openLock = null"
                  >
                    <AppIcon name="lock" :size="14" />
                  </button>
                  <span
                    :id="`avatar-lock-${cosmetic.key}`"
                    class="avatar-view__tooltip"
                    role="tooltip"
                  >
                    {{ unlockHint(cosmetic) }}
                  </span>
                </template>
              </div>
            </div>
          </section>
          <p v-if="empty" class="avatar-view__empty">
            {{
              activeOwnership === 'locked'
                ? t.avatar.filter.emptyLocked
                : t.avatar.filter.emptyUnlocked
            }}
          </p>
        </template>
      </section>
    </div>
  </div>
</template>

<style scoped>
.avatar-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.avatar-view__intro,
.avatar-view__status {
  color: var(--color-text-muted);
}

.avatar-view__error {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}

.avatar-view__editor {
  display: grid;

  /* minmax(0, …): sonst macht die breite Kategorie-Leiste die Seite am Handy breiter */
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
  align-items: start;
}

.avatar-view__stage {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  align-items: center;
  text-align: center;
}

.avatar-view__figure {
  width: min(24rem, 82vw);
}

.avatar-view__status {
  min-height: 1.5rem;
}

.avatar-view__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: center;
}

.avatar-view__link {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  font-weight: 600;
  color: var(--color-link);
}

.avatar-view__parts {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
}

.avatar-view__tabs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(3rem, 1fr));
  gap: 0.5rem;
}

.avatar-view__tab {
  /* Hält das versteckte Radio in der Kachel, sonst wird die Seite am Handy breiter */
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  color: var(--color-text-muted);
  cursor: pointer;
  background-color: var(--color-surface-muted);
  border: 2px solid transparent;
  border-radius: var(--radius-card);
  transition:
    color 150ms,
    background-color 150ms;
}

.avatar-view__tab:hover {
  color: var(--color-text);
}

.avatar-view__tab--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
}

.avatar-view__tab--active:hover {
  color: var(--color-on-primary);
}

.avatar-view__filter {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0;
  margin: 0;
  border: 0;
}

.avatar-view__filter-option {
  position: relative;
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  justify-content: center;
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.375rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
}

.avatar-view__filter-option--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.avatar-view__filter-count {
  font-weight: 400;
  opacity: 80%;
}

.avatar-view__hair-filter {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.avatar-view__hair-group {
  align-items: center;
}

.avatar-view__hair-reset {
  align-self: flex-start;
}

.avatar-view__empty {
  margin: 0;
  color: var(--color-text-muted);
}

/* Leer nimmt die Live-Region keinen Platz ein, bleibt aber für Screenreader da */
.avatar-view__hair-status:empty {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.avatar-view__looks {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.avatar-view__look-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: flex-end;
}

.avatar-view__look-form > :first-child {
  flex: 1 1 14rem;
}

.avatar-view__look-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
  gap: 0.75rem;
  padding: 0;
  margin: 0;
  list-style: none;
}

.avatar-view__look {
  position: relative;
}

.avatar-view__look-wear {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  align-items: center;
  width: 100%;
  padding: 0.5rem;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-card);
}

.avatar-view__look--active .avatar-view__look-wear {
  border-color: var(--color-brand-ink);
  box-shadow: 0 0 0 2px var(--color-brand-ink);
}

.avatar-view__look-figure {
  width: 100%;
  overflow: hidden;
  border-radius: calc(var(--radius-card) - 0.25rem);
}

.avatar-view__look-name {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
  white-space: nowrap;
}

.avatar-view__look-delete {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--color-danger);
  cursor: pointer;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 50%;
}

.avatar-view__tab:has(:focus-visible),
.avatar-view__filter-option:has(:focus-visible),
.avatar-view__look-wear:focus-visible,
.avatar-view__look-delete:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.avatar-view__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.avatar-view__category-title {
  flex: 1 1 100%;
  margin: 0;
  font-size: 1.125rem;
}

.avatar-view__colors {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  padding: 0;
  margin: 0 0 1rem;
  border: 0;
}

.avatar-view__colors-title {
  width: 100%;
  margin-block: 0.5rem 0.25rem;
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 600;
}

.avatar-view__color {
  position: relative;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: 50%;
  transition: border-color var(--duration-fast) ease;
}

.avatar-view__color:has(:focus-visible) {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.avatar-view__color--active {
  border-color: var(--color-brand-ink);
}

.avatar-view__color--locked {
  cursor: not-allowed;
  opacity: 40%;
}

.avatar-view__swatch {
  width: 2rem;
  height: 2rem;
  border: 1px solid var(--color-border-field);
  border-radius: 50%;
}

.avatar-view__swatch--jeans-blue {
  background: var(--color-avatar-jeans-blue);
}

.avatar-view__swatch--jeans-light-blue {
  background: var(--color-avatar-jeans-light-blue);
}

.avatar-view__swatch--jeans-grey {
  background: var(--color-avatar-jeans-grey);
}

.avatar-view__swatch--jeans-black {
  background: var(--color-avatar-jeans-black);
}

.avatar-view__swatch--dress-red {
  background: var(--color-avatar-dress-red);
}

.avatar-view__swatch--dress-black {
  background: var(--color-avatar-dress-black);
}

.avatar-view__swatch--dress-blue {
  background: var(--color-avatar-dress-blue);
}

.avatar-view__swatch--dress-pink {
  background: var(--color-avatar-dress-pink);
}

.avatar-view__swatch--suit-navy {
  background: var(--color-avatar-suit-navy);
}

.avatar-view__swatch--suit-white {
  background: var(--color-avatar-suit-white);
}

.avatar-view__swatch--suit-black {
  background: var(--color-avatar-suit-black);
}

.avatar-view__swatch--high-top-red {
  background: var(--color-avatar-high-top-red);
}

.avatar-view__swatch--high-top-navy {
  background: var(--color-avatar-high-top-navy);
}

.avatar-view__swatch--high-top-green {
  background: var(--color-avatar-high-top-green);
}

.avatar-view__swatch--boot-wheat {
  background: var(--color-avatar-boot-wheat);
}

.avatar-view__swatch--boot-black {
  background: var(--color-avatar-boot-black);
}

.avatar-view__swatch--loafer-brown {
  background: var(--color-avatar-loafer-brown);
}

.avatar-view__swatch--loafer-black {
  background: var(--color-avatar-loafer-black);
}

.avatar-view__swatch--trainer-white {
  background: var(--color-avatar-trainer-white);
}

.avatar-view__swatch--canvas-black {
  background: var(--color-avatar-canvas-black);
}

.avatar-view__swatch--slip-on-black {
  background: var(--color-avatar-slip-on-black);
}

.avatar-view__swatch--slip-on-white {
  background: var(--color-avatar-slip-on-white);
}

.avatar-view__swatch--slip-on-checker-black {
  background: repeating-conic-gradient(
      var(--color-avatar-slip-on-checker-dark) 0 25%,
      var(--color-avatar-slip-on-white) 0 50%
    )
    50% / 50% 50%;
}

.avatar-view__swatch--slip-on-checker-pink {
  background: repeating-conic-gradient(
      var(--color-avatar-slip-on-checker-pink) 0 25%,
      var(--color-avatar-slip-on-white) 0 50%
    )
    50% / 50% 50%;
}

.avatar-view__swatch--bee {
  background: repeating-linear-gradient(
    to bottom,
    var(--color-avatar-bee-yellow) 0 25%,
    var(--color-avatar-bee-black) 25% 50%
  );
}

.avatar-view__swatch--fluffy {
  background: var(--color-avatar-fluffy-black);
}

.avatar-view__options {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
  gap: 0.75rem;
}

.avatar-view__section + .avatar-view__section {
  padding-top: 1.25rem;
  margin-top: 1.25rem;
  border-top: 1px solid var(--color-border);
}

.avatar-view__section-title {
  margin: 0 0 0.75rem;
  font-family: var(--font-sans);
  font-size: 1rem;
}

.avatar-view__face {
  display: grid;
  gap: 0.5rem;
  padding: 0;
  margin: 0 0 1.25rem;
  border: 0;
}

.avatar-view__slider {
  display: grid;
  grid-template-columns: 5rem minmax(8rem, 1fr);
  gap: 0.75rem;
  align-items: center;
}

.avatar-view__slider-label {
  font-weight: 600;
}

@media (width >= 40rem) {
  .avatar-view__category-title {
    flex-basis: auto;
  }

  .avatar-view__slider {
    grid-template-columns: 5rem minmax(8rem, 18rem);
    justify-content: start;
  }
}

.avatar-view__track {
  /* Abstand der äußeren Kreise zum Rand: so groß wie der halbe Schieber */
  --inset: 0.875rem;

  position: relative;
  display: block;
  min-height: 2.75rem;
}

.avatar-view__line,
.avatar-view__stop,
.avatar-view__thumb-knob {
  position: absolute;
  top: 50%;
  pointer-events: none;
}

.avatar-view__line {
  right: var(--inset);
  left: var(--inset);
  height: 0.25rem;
  background: linear-gradient(
    to right,
    var(--color-primary) calc(var(--value) * 100%),
    var(--color-border-field) 0
  );
  border-radius: 0.125rem;
  transform: translateY(-50%);
}

.avatar-view__stop {
  left: calc(var(--inset) + (100% - 2 * var(--inset)) * var(--stop));
  width: 1rem;
  height: 1rem;
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: 50%;
  transform: translate(-50%, -50%);
}

.avatar-view__stop--reached {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.avatar-view__thumb-knob {
  left: calc(var(--inset) + (100% - 2 * var(--inset)) * var(--value));
  width: calc(2 * var(--inset));
  height: calc(2 * var(--inset));
  background-color: var(--color-primary);
  border: 3px solid var(--color-surface);
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--color-primary);
  transform: translate(-50%, -50%);
  transition: left 120ms ease-out;
}

/* Das echte Eingabefeld liegt unsichtbar darüber und nimmt Ziehen, Tippen und Pfeiltasten an */
.avatar-view__range {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  cursor: pointer;
  opacity: 0%;
}

.avatar-view__track:has(:focus-visible) {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
  border-radius: var(--radius-button);
}

.avatar-view__none {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  color: var(--color-text-muted);
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-card);
}

.avatar-view__option {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  align-items: center;
  padding: 0.5rem;
  font-size: 0.875rem;
  text-align: center;
  cursor: pointer;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-card);
}

.avatar-view__option:has(:focus-visible) {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.avatar-view__option--active {
  border-color: var(--color-brand-ink);
  box-shadow: 0 0 0 2px var(--color-brand-ink);
}

.avatar-view__option--locked,
.avatar-view__thumb {
  position: relative;
  width: 100%;
  max-width: 5rem;
}

/* Gesperrte Teile ausgegraut; Name und Hinweis bleiben lesbar */
.avatar-view__option--locked .avatar-view__thumb,
.avatar-view__slot {
  position: relative;
  display: grid;
}

.avatar-view__lock {
  position: absolute;
  top: 0.375rem;
  right: 0.375rem;
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  color: var(--color-on-accent);
  cursor: help;
  background-color: var(--color-accent);
  border: 0;
  border-radius: 50%;
}

.avatar-view__lock::after {
  position: absolute;
  inset: -0.5rem;
  content: '';
}

.avatar-view__lock:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.avatar-view__tooltip {
  position: absolute;
  top: 2.5rem;
  right: 0;
  z-index: 2;
  visibility: hidden;
  width: max-content;
  max-width: 12rem;
  padding: 0.375rem 0.625rem;
  font-size: 0.8125rem;
  color: var(--color-surface);
  pointer-events: none;
  background-color: var(--color-text);
  border-radius: var(--radius-button);
  opacity: 0%;
  transition: opacity 120ms ease-out;
}

.avatar-view__slot--open .avatar-view__tooltip,
.avatar-view__slot:hover .avatar-view__tooltip,
.avatar-view__lock:focus-visible + .avatar-view__tooltip {
  visibility: visible;
  opacity: 100%;
}

.avatar-view__rarity {
  padding: 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: var(--radius-button);
}

.avatar-view__rarity--rare,
.avatar-view__rarity--epic,
.avatar-view__rarity--legendary {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}

/* Nebeneinander erst mit Platz für eine große Vorschau; am Handy und Tablet steht sie oben */
@media (width >= 64rem) {
  .avatar-view__editor {
    grid-template-columns: minmax(22rem, 28rem) minmax(0, 1fr);
  }

  .avatar-view__figure {
    width: 100%;
  }

  .avatar-view__stage {
    position: sticky;
    top: 5.5rem;
  }
}
</style>
