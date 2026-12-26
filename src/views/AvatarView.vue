<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import type {
  AvatarParts,
  Cosmetic,
  CosmeticCategory,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import AvatarFigure from '@/components/AvatarFigure.vue'
import AvatarPart from '@/components/AvatarPart.vue'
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
  hairBackBlocked,
  hairColorVar,
  type FaceSetting,
  MOUTH_SETTINGS,
  NOSE_SETTINGS,
  hasArtwork,
  randomDraft,
  sameDraft,
  SKIN_TONES,
  skinColorVar,
  variantFamily,
  withoutBlockedHairBack,
} from '@/composables/useAvatar'
import { localName, t } from '@/i18n'
import { AVATAR_CATEGORIES, OPTIONAL_CATEGORIES, useAvatarStore } from '@/stores/avatar'

/** XP für den ersten Avatar (Backend: `moviesrus.xp.avatar-created`) */
const FIRST_AVATAR_XP = 25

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

const fromOnboarding = computed(() => route.query.from === 'onboarding')
const isNew = computed(() => store.avatar === null)
const changed = computed(() => isNew.value || !sameDraft(draft.value, store.draft))

/** Kategorien mit mindestens einem Teil; leere Ebenen erscheinen erst, wenn es Teile gibt */
const categories = computed(() =>
  AVATAR_CATEGORIES.filter((candidate) => (store.byCategory.get(candidate) ?? []).length > 0),
)
const options = computed(() => store.byCategory.get(category.value) ?? [])
const optional = computed(() => OPTIONAL_CATEGORIES.includes(category.value))

/**
 * Teile als Kacheln: Farbvarianten derselben Kleidung erscheinen als eine Kachel, und zwar in der gewählten
 * Farbe oder, solange keine gewählt ist, in der ersten Variante der Liste
 */
const tiles = computed(() => {
  const current = draft.value.parts[category.value]
  return options.value.filter((cosmetic) => {
    const family = variantFamily(cosmetic.key)
    if (!family) {
      return true
    }
    if (family === variantFamily(current)) {
      return cosmetic.key === current
    }
    return cosmetic.key === options.value.find((other) => variantFamily(other.key) === family)?.key
  })
})

/** Hautfarbe unter „Körper“ und „Nase“, Haarfarbe unter „Frisur“, „Haare hinten“ und „Augenbrauen“, Augenfarbe unter „Augen“ */
const SKIN_CATEGORIES: CosmeticCategory[] = ['BODY', 'NOSE']
const HAIR_CATEGORIES: CosmeticCategory[] = ['HAIR_FRONT', 'HAIR_BACK', 'EYEBROWS']
const showsSkin = computed(() => SKIN_CATEGORIES.includes(category.value))
const showsHair = computed(() => HAIR_CATEGORIES.includes(category.value))
const showsEyes = computed(() => category.value === 'FACE')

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

/** Kurze Frisuren haben keine Haare hinten: Unter „Haare hinten“ ist dann alles außer „Ohne“ gesperrt */
const backBlocked = computed(
  () => category.value === 'HAIR_BACK' && hairBackBlocked(store.cosmetics, draft.value.parts),
)

/** Name der Kachel: bei Farbvarianten der gemeinsame Name, z. B. „Pulli & Jeans“ */
function tileName(key: string): string {
  const family = variantFamily(key)
  return family ? (t.avatar.families[family.family] ?? store.nameOf(key)) : store.nameOf(key)
}

/** Farbkreise über den Kacheln, wenn das gewählte Teil Farbvarianten hat */
const colorChoice = computed(() => {
  const family = variantFamily(draft.value.parts[category.value])
  if (!family) {
    return null
  }
  return family.variants.flatMap((variant) => {
    const cosmetic = options.value.find((candidate) => candidate.key === variant.key)
    return cosmetic ? [{ ...variant, unlocked: cosmetic.unlocked }] : []
  })
})

async function load(): Promise<void> {
  loading.value = true
  loadError.value = null
  try {
    const [avatar] = await Promise.all([store.load(), store.loadCosmetics()])
    draft.value = draftOf(avatar)
  } catch {
    loadError.value = t.avatar.error
  } finally {
    loading.value = false
  }
}

onMounted(load)

function choose(key: string | null): void {
  const rest = Object.fromEntries(
    Object.entries(draft.value.parts).filter(([candidate]) => candidate !== category.value),
  ) as AvatarParts
  const parts = withoutBlockedHairBack(
    store.cosmetics,
    key === null ? rest : { ...rest, [category.value]: key },
  )
  draft.value = { ...draft.value, parts }
  status.value = null
}

/** Meilenstein, der das Teil freischaltet, z. B. „100 Filme gesehen“ oder „Level 5 erreicht“ */
function milestoneText(cosmetic: Cosmetic): string {
  if (cosmetic.milestone !== null) {
    return t.milestones.text(cosmetic.milestone.type, cosmetic.milestone.target)
  }
  return t.avatar.unlockChallenge
}

/** Hinweis am Schloss: Titel und Voraussetzung, z. B. „Schalte „Erster Film – 1 Film gesehen“ frei“ */
function unlockHint(cosmetic: Cosmetic): string {
  const title = cosmetic.milestone === null ? '' : localName(cosmetic.milestone)
  return t.avatar.unlockable(milestoneText(cosmetic), title === '' ? null : title)
}

function shuffle(): void {
  draft.value = randomDraft(store.cosmetics, draft.value)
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

/** Einstellungen über den Teilen: unter „Augen“, „Augenbrauen“ und „Nase“ (nicht bei „Ohne“) und „Mund“ */
const faceControls = computed(() => {
  if (category.value === 'FACE') {
    return { title: t.avatar.face.eyesTitle, settings: EYE_SETTINGS }
  }
  if (category.value === 'EYEBROWS' && draft.value.parts.EYEBROWS !== undefined) {
    return { title: t.avatar.face.browsTitle, settings: BROW_SETTINGS }
  }
  if (category.value === 'NOSE' && draft.value.parts.NOSE !== undefined) {
    return { title: t.avatar.face.noseTitle, settings: NOSE_SETTINGS }
  }
  if (category.value === 'MOUTH') {
    return { title: t.avatar.face.mouthTitle, settings: MOUTH_SETTINGS }
  }
  return null
})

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

const statusText = computed(() => {
  if (status.value) {
    return status.value
  }
  if (isNew.value) {
    return t.avatar.suggestion
  }
  return changed.value ? t.avatar.unsaved : null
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
        <p v-if="isNew" class="chip chip--accent avatar-view__xp">
          <AppIcon name="sparkle" :size="16" />
          {{ t.avatar.firstXpHint(FIRST_AVATAR_XP) }}
        </p>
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
          <button type="button" class="button" :disabled="saving" @click="shuffle">
            <AppIcon name="sparkle" :size="18" />
            {{ t.avatar.random }}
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
        <h2 id="avatar-category-title" class="visually-hidden">{{ t.avatar.categoriesLabel }}</h2>
        <div
          class="avatar-view__categories"
          role="radiogroup"
          aria-labelledby="avatar-category-title"
        >
          <label
            v-for="candidate in categories"
            :key="candidate"
            class="avatar-view__category"
            :class="{ 'avatar-view__category--active': category === candidate }"
            :for="`avatar-category-${candidate}`"
          >
            <input
              :id="`avatar-category-${candidate}`"
              v-model="category"
              type="radio"
              name="avatar-category"
              class="visually-hidden"
              :value="candidate"
            />
            {{ t.avatar.categories[candidate] }}
          </label>
        </div>

        <fieldset v-if="faceControls" class="avatar-view__face">
          <legend class="avatar-view__subtitle">{{ faceControls.title }}</legend>
          <label
            v-for="setting in faceControls.settings"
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
                '--value': (draft.face[setting] - FACE_STEP_MIN) / (FACE_STEP_MAX - FACE_STEP_MIN),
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
                :aria-label="t.avatar.face.settings[setting].label"
                :aria-valuetext="levelText(setting)"
                @input="setLevel(setting, $event)"
              />
              <span class="avatar-view__thumb-knob" aria-hidden="true"></span>
            </span>
          </label>
        </fieldset>

        <fieldset v-if="showsSkin" class="avatar-view__colors">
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

        <fieldset v-if="showsHair" class="avatar-view__colors">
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

        <fieldset v-if="showsEyes" class="avatar-view__colors">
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

        <fieldset v-if="colorChoice" class="avatar-view__colors">
          <legend class="avatar-view__colors-title">{{ t.avatar.color }}</legend>
          <label
            v-for="variant in colorChoice"
            :key="variant.key"
            class="avatar-view__color"
            :class="{
              'avatar-view__color--active': draft.parts[category] === variant.key,
              'avatar-view__color--locked': !variant.unlocked,
            }"
            :for="`avatar-color-${variant.key}`"
            :title="store.nameOf(variant.key)"
          >
            <input
              :id="`avatar-color-${variant.key}`"
              type="radio"
              class="visually-hidden"
              :name="`avatar-color-${category}`"
              :checked="draft.parts[category] === variant.key"
              :disabled="!variant.unlocked"
              :aria-label="store.nameOf(variant.key)"
              @change="choose(variant.key)"
            />
            <span
              class="avatar-view__swatch"
              :class="`avatar-view__swatch--${variant.color}`"
              aria-hidden="true"
            ></span>
          </label>
        </fieldset>

        <p v-if="backBlocked" class="notice avatar-view__blocked">{{ t.avatar.hairBackBlocked }}</p>

        <div
          v-if="options.length > 0 || optional"
          class="avatar-view__options"
          role="radiogroup"
          :aria-label="t.avatar.categories[category]"
        >
          <label
            v-if="optional"
            class="avatar-view__option"
            :class="{ 'avatar-view__option--active': draft.parts[category] === undefined }"
            :for="`avatar-part-none-${category}`"
          >
            <input
              :id="`avatar-part-none-${category}`"
              type="radio"
              class="visually-hidden"
              :name="`avatar-part-${category}`"
              :checked="draft.parts[category] === undefined"
              @change="choose(null)"
            />
            <span class="avatar-view__thumb avatar-view__none" aria-hidden="true">
              <AppIcon name="close" :size="28" />
            </span>
            <span class="visually-hidden">{{ t.avatar.none }}</span>
          </label>
          <div
            v-for="cosmetic in tiles"
            :key="cosmetic.key"
            class="avatar-view__slot"
            :class="{ 'avatar-view__slot--open': openLock === cosmetic.key }"
          >
            <label
              class="avatar-view__option"
              :class="{
                'avatar-view__option--active': draft.parts[category] === cosmetic.key,
                'avatar-view__option--locked': !cosmetic.unlocked,
                'avatar-view__option--blocked': backBlocked,
              }"
              :for="`avatar-part-${cosmetic.key}`"
            >
              <input
                :id="`avatar-part-${cosmetic.key}`"
                type="radio"
                class="visually-hidden"
                :name="`avatar-part-${category}`"
                :value="cosmetic.key"
                :checked="draft.parts[category] === cosmetic.key"
                :disabled="!cosmetic.unlocked || backBlocked"
                :aria-describedby="cosmetic.unlocked ? undefined : `avatar-lock-${cosmetic.key}`"
                @change="choose(cosmetic.key)"
              />
              <span class="avatar-view__thumb">
                <AvatarPart
                  :category="category"
                  :cosmetic-key="cosmetic.key"
                  :skin-tone="draft.skinTone"
                  :hair-color="draft.hairColor"
                  :eye-color="draft.eyeColor"
                />
              </span>
              <span
                :class="
                  hasArtwork(category, cosmetic.key) ? 'visually-hidden' : 'avatar-view__name'
                "
              >
                {{ tileName(cosmetic.key) }}
              </span>
              <span v-if="!hasArtwork(category, cosmetic.key)" class="avatar-view__note">
                {{ t.avatar.artworkLater }}
              </span>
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
              <span :id="`avatar-lock-${cosmetic.key}`" class="avatar-view__tooltip" role="tooltip">
                {{ unlockHint(cosmetic) }}
              </span>
            </template>
          </div>
        </div>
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

.avatar-view__categories {
  display: flex;
  gap: 0.5rem;
  padding-bottom: 0.25rem;
  overflow-x: auto;
}

.avatar-view__category {
  /* Hält das versteckte Radio in der scrollbaren Leiste; sonst wird die Seite am Handy breiter */
  position: relative;
  flex-shrink: 0;
  padding: 0.5rem 1rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
}

.avatar-view__category--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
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

.avatar-view__swatch--runner-blue {
  background: var(--color-avatar-runner-blue);
}

.avatar-view__swatch--runner-green {
  background: var(--color-avatar-runner-green);
}

.avatar-view__swatch--runner-black {
  background: var(--color-avatar-runner-black);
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

.avatar-view__options {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
  gap: 0.75rem;
}

.avatar-view__subtitle {
  margin-block: 1.25rem 0.75rem;
  font-family: var(--font-sans);
  font-size: 1rem;
}

.avatar-view__blocked {
  margin: 0 0 1rem;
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

.avatar-view__category:has(:focus-visible),
.avatar-view__option:has(:focus-visible) {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.avatar-view__option--active {
  border-color: var(--color-brand-ink);
  box-shadow: 0 0 0 2px var(--color-brand-ink);
}

.avatar-view__option--locked,
.avatar-view__option--blocked {
  cursor: not-allowed;
  background-color: var(--color-surface-muted);
}

.avatar-view__thumb {
  position: relative;
  width: 100%;
  max-width: 5rem;
}

/* Gesperrte Teile ausgegraut; Name und Hinweis bleiben lesbar */
.avatar-view__option--locked .avatar-view__thumb,
.avatar-view__option--blocked .avatar-view__thumb {
  opacity: 50%;
  filter: grayscale(100%);
}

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

.avatar-view__name {
  font-weight: 600;
  hyphens: auto;
}

.avatar-view__note {
  color: var(--color-text-muted);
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
