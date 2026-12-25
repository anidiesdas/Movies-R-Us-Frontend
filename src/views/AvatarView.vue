<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import type { AvatarParts, Cosmetic, CosmeticCategory } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import AvatarFigure from '@/components/AvatarFigure.vue'
import {
  bodyVariant,
  cosmeticName,
  DEFAULT_FACE,
  DEFAULT_PARTS,
  EYE_SETTINGS,
  FACE_SETTINGS,
  FACE_STEP_MAX,
  FACE_STEP_MIN,
  type FaceSetting,
  type FaceSettings,
  faceOf,
  MOUTH_SETTINGS,
  hasArtwork,
  randomParts,
  sameParts,
} from '@/composables/useAvatar'
import { t } from '@/i18n'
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

/** Auswahl im Editor; gespeichert wird erst mit dem Knopf */
const draft = ref<AvatarParts>({ ...DEFAULT_PARTS })
const face = ref<FaceSettings>({ ...DEFAULT_FACE })
/** Gesperrtes Teil, dessen Hinweis gerade offen ist (Antippen am Handy, Tastatur) */
const openLock = ref<string | null>(null)
const category = ref<CosmeticCategory>('BODY')

const fromOnboarding = computed(() => route.query.from === 'onboarding')
const isNew = computed(() => store.avatar === null)
const changed = computed(
  () =>
    !store.parts ||
    !sameParts(draft.value, store.parts) ||
    FACE_SETTINGS.some((setting) => face.value[setting] !== store.face[setting]),
)

/** Kategorien mit mindestens einem Teil; leere Ebenen erscheinen erst, wenn es Teile gibt */
const categories = computed(() =>
  AVATAR_CATEGORIES.filter((candidate) => (store.byCategory.get(candidate) ?? []).length > 0),
)
/** Figuren in Hautfarben wählt man getrennt nach Figur und Hautfarbe, alle anderen Teile im Raster */
const options = computed(() =>
  (store.byCategory.get(category.value) ?? []).filter(
    (cosmetic) => category.value !== 'BODY' || bodyVariant(cosmetic.key) === null,
  ),
)
const FIGURES = ['female', 'male'] as const
const body = computed(() => bodyVariant(draft.value.BODY ?? DEFAULT_PARTS.BODY))
const tone = computed(() => body.value?.tone ?? 3)
const figure = computed(() => body.value?.figure ?? null)
const tones = computed(() =>
  (store.byCategory.get('BODY') ?? [])
    .map((cosmetic) => bodyVariant(cosmetic.key))
    .filter((variant) => variant !== null && variant.figure === (figure.value ?? 'female'))
    .map((variant) => variant?.tone ?? 0)
    .sort((a, b) => a - b),
)

function bodyKey(name: string, skin: number): string {
  return `body_${name}_${String(skin)}`
}

function chooseBody(key: string): void {
  draft.value = { ...draft.value, BODY: key }
  status.value = null
}
const optional = computed(() => OPTIONAL_CATEGORIES.includes(category.value))

async function load(): Promise<void> {
  loading.value = true
  loadError.value = null
  try {
    const [avatar] = await Promise.all([store.load(), store.loadCosmetics()])
    draft.value = avatar ? { ...avatar.parts } : { ...DEFAULT_PARTS }
    face.value = faceOf(avatar?.face)
  } catch {
    loadError.value = t.avatar.error
  } finally {
    loading.value = false
  }
}

onMounted(load)

function preview(cosmetic: Cosmetic): AvatarParts {
  return { ...draft.value, [cosmetic.category]: cosmetic.key }
}

function choose(key: string | null): void {
  const next = Object.fromEntries(
    Object.entries(draft.value).filter(([candidate]) => candidate !== category.value),
  ) as AvatarParts
  draft.value = key === null ? next : { ...next, [category.value]: key }
  status.value = null
}

/** Meilenstein, der das Teil freischaltet, z. B. „100 Filme gesehen“ oder „Level 5 erreicht“ */
function milestoneText(cosmetic: Cosmetic): string {
  if (cosmetic.unlockType === 'LEVEL' && cosmetic.unlockValue !== null) {
    return t.avatar.unlockLevel(cosmetic.unlockValue)
  }
  if (cosmetic.unlockType === 'BADGE' && cosmetic.unlockBadge !== null) {
    return t.badges.items[cosmetic.unlockBadge].milestone
  }
  return cosmetic.unlockType === 'CHALLENGE' ? t.avatar.unlockChallenge : t.avatar.unlockBadge
}

function shuffle(): void {
  draft.value = randomParts(store.cosmetics, draft.value)
  status.value = null
}

/** Eine Stufe weniger (-1) oder mehr (+1); jede Einstellung ist unabhängig von den anderen */
function step(setting: FaceSetting, delta: -1 | 1): void {
  const next = face.value[setting] + delta
  if (next < FACE_STEP_MIN || next > FACE_STEP_MAX) {
    return
  }
  face.value = { ...face.value, [setting]: next }
  status.value = null
}

function levelText(setting: FaceSetting): string {
  const level = face.value[setting]
  const texts = t.avatar.face.settings[setting]
  if (level < DEFAULT_FACE[setting]) {
    return texts.less
  }
  return level > DEFAULT_FACE[setting] ? texts.more : t.avatar.face.default
}

/** Pfeile je Einstellung: Höhe nach unten und oben, Abstand nach links und rechts, Größe minus und plus */
const STEP_ICONS = {
  eyeHeight: { less: 'arrow-down', more: 'arrow-up' },
  eyeSpacing: { less: 'arrow-left', more: 'arrow-right' },
  eyeSize: { less: 'minus', more: 'plus' },
  mouthHeight: { less: 'arrow-down', more: 'arrow-up' },
  mouthSize: { less: 'minus', more: 'plus' },
} as const

/** Einstellungen unter den Teilen einer Kategorie: Augen unter „Augen“, Mund unter „Mund“ */
const faceControls = computed(() => {
  if (category.value === 'FACE') {
    return { title: t.avatar.face.eyesTitle, settings: EYE_SETTINGS }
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
  draft.value = store.parts ? { ...store.parts } : { ...DEFAULT_PARTS }
  face.value = { ...store.face }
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
    await store.save(draft.value, face.value)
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
          <AvatarFigure :parts="draft" :face="face" :label="t.avatar.previewLabel" />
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

        <template v-if="category === 'BODY'">
          <div class="avatar-view__options" role="radiogroup" :aria-label="t.avatar.figure">
            <label
              v-for="name in FIGURES"
              :key="name"
              class="avatar-view__option"
              :class="{ 'avatar-view__option--active': figure === name }"
              :for="`avatar-figure-${name}`"
            >
              <input
                :id="`avatar-figure-${name}`"
                type="radio"
                class="visually-hidden"
                name="avatar-figure"
                :checked="figure === name"
                @change="chooseBody(bodyKey(name, tone))"
              />
              <span class="avatar-view__thumb">
                <AvatarFigure :parts="{ ...draft, BODY: bodyKey(name, tone) }" :face="face" />
              </span>
              <span class="avatar-view__name">{{ t.avatar.figures[name] }}</span>
            </label>
          </div>
          <h3 id="avatar-tone-title" class="avatar-view__subtitle">{{ t.avatar.skinTone }}</h3>
          <div class="avatar-view__tones" role="radiogroup" aria-labelledby="avatar-tone-title">
            <label
              v-for="skin in tones"
              :key="skin"
              class="avatar-view__tone"
              :class="{ 'avatar-view__tone--active': tone === skin }"
              :for="`avatar-tone-${skin}`"
            >
              <input
                :id="`avatar-tone-${skin}`"
                type="radio"
                class="visually-hidden"
                name="avatar-tone"
                :checked="tone === skin"
                @change="chooseBody(bodyKey(figure ?? 'female', skin))"
              />
              <AvatarFigure
                :parts="{ BODY: bodyKey(figure ?? 'female', skin) }"
                crop="head"
                :label="t.avatar.skinToneNumber(skin)"
              />
            </label>
          </div>
        </template>

        <fieldset v-if="faceControls" class="avatar-view__face">
          <legend class="avatar-view__subtitle">{{ faceControls.title }}</legend>
          <div
            v-for="setting in faceControls.settings"
            :key="setting"
            class="avatar-view__step-row"
            role="group"
            :aria-labelledby="`avatar-step-${setting}`"
          >
            <span :id="`avatar-step-${setting}`" class="avatar-view__step-label">
              {{ t.avatar.face.settings[setting].label }}
            </span>
            <button
              type="button"
              class="avatar-view__step"
              :aria-label="t.avatar.face.settings[setting].less"
              :title="t.avatar.face.settings[setting].less"
              :disabled="face[setting] <= FACE_STEP_MIN"
              @click="step(setting, -1)"
            >
              <AppIcon :name="STEP_ICONS[setting].less" :size="18" />
            </button>
            <span class="avatar-view__step-level">
              <span class="avatar-view__step-dots" aria-hidden="true">
                <span
                  v-for="level in FACE_STEP_MAX"
                  :key="level"
                  class="avatar-view__step-dot"
                  :class="{ 'avatar-view__step-dot--active': face[setting] === level }"
                />
              </span>
              <span class="avatar-view__step-value" aria-live="polite">
                {{ levelText(setting) }}
              </span>
            </span>
            <button
              type="button"
              class="avatar-view__step"
              :aria-label="t.avatar.face.settings[setting].more"
              :title="t.avatar.face.settings[setting].more"
              :disabled="face[setting] >= FACE_STEP_MAX"
              @click="step(setting, 1)"
            >
              <AppIcon :name="STEP_ICONS[setting].more" :size="18" />
            </button>
          </div>
        </fieldset>

        <div
          v-if="options.length > 0 || optional"
          class="avatar-view__options"
          role="radiogroup"
          :aria-label="t.avatar.categories[category]"
        >
          <label
            v-if="optional"
            class="avatar-view__option"
            :class="{ 'avatar-view__option--active': draft[category] === undefined }"
            :for="`avatar-part-none-${category}`"
          >
            <input
              :id="`avatar-part-none-${category}`"
              type="radio"
              class="visually-hidden"
              :name="`avatar-part-${category}`"
              :checked="draft[category] === undefined"
              @change="choose(null)"
            />
            <span class="avatar-view__thumb">
              <AvatarFigure :parts="{ ...draft, [category]: undefined }" :face="face" />
            </span>
            <span class="avatar-view__name">{{ t.avatar.none }}</span>
          </label>
          <div
            v-for="cosmetic in options"
            :key="cosmetic.key"
            class="avatar-view__slot"
            :class="{ 'avatar-view__slot--open': openLock === cosmetic.key }"
          >
            <label
              class="avatar-view__option"
              :class="{
                'avatar-view__option--active': draft[category] === cosmetic.key,
                'avatar-view__option--locked': !cosmetic.unlocked,
              }"
              :for="`avatar-part-${cosmetic.key}`"
            >
              <input
                :id="`avatar-part-${cosmetic.key}`"
                type="radio"
                class="visually-hidden"
                :name="`avatar-part-${category}`"
                :value="cosmetic.key"
                :checked="draft[category] === cosmetic.key"
                :disabled="!cosmetic.unlocked"
                :aria-describedby="cosmetic.unlocked ? undefined : `avatar-lock-${cosmetic.key}`"
                @change="choose(cosmetic.key)"
              />
              <span class="avatar-view__thumb">
                <AvatarFigure
                  class="avatar-view__drawing"
                  :parts="preview(cosmetic)"
                  :face="face"
                />
              </span>
              <span class="avatar-view__name">{{ cosmeticName(cosmetic.key) }}</span>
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
                :aria-label="t.avatar.unlockable(milestoneText(cosmetic))"
                :aria-expanded="openLock === cosmetic.key"
                :aria-controls="`avatar-lock-${cosmetic.key}`"
                @click="toggleLock(cosmetic.key)"
                @keydown.escape="openLock = null"
              >
                <AppIcon name="lock" :size="14" />
              </button>
              <span :id="`avatar-lock-${cosmetic.key}`" class="avatar-view__tooltip" role="tooltip">
                {{ t.avatar.unlockable(milestoneText(cosmetic)) }}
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
  width: min(14rem, 60vw);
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

.avatar-view__tones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.avatar-view__tone {
  position: relative;
  width: 3.5rem;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid var(--color-border);
  border-radius: 50%;
}

.avatar-view__tone--active {
  border-color: var(--color-brand-ink);
  box-shadow: 0 0 0 2px var(--color-brand-ink);
}

.avatar-view__face {
  display: grid;
  gap: 0.5rem;
  padding: 0;
  margin: 0 0 1.25rem;
  border: 0;
}

.avatar-view__step-row {
  display: grid;
  grid-template-columns: 5rem auto 7rem auto;
  gap: 0.75rem;
  align-items: center;
  justify-content: start;
}

.avatar-view__step-label {
  font-weight: 600;
}

.avatar-view__step {
  display: inline-grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: 50%;
}

.avatar-view__step:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.avatar-view__step:disabled {
  cursor: not-allowed;
  opacity: 40%;
}

.avatar-view__step:hover:not(:disabled) {
  border-color: var(--color-primary);
}

.avatar-view__step-level {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: center;
}

.avatar-view__step-dots {
  display: flex;
  gap: 0.375rem;
}

.avatar-view__step-dot {
  width: 0.625rem;
  height: 0.625rem;
  background-color: var(--color-border);
  border-radius: 50%;
}

.avatar-view__step-dot--active {
  background-color: var(--color-primary);
}

.avatar-view__step-value {
  font-size: 0.875rem;
  color: var(--color-text-muted);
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
.avatar-view__option:has(:focus-visible),
.avatar-view__tone:has(:focus-visible) {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.avatar-view__option--active {
  border-color: var(--color-brand-ink);
  box-shadow: 0 0 0 2px var(--color-brand-ink);
}

.avatar-view__option--locked {
  cursor: not-allowed;
  background-color: var(--color-surface-muted);
}

.avatar-view__thumb {
  position: relative;
  width: 100%;
  max-width: 5rem;
}

/* Gesperrte Teile ausgegraut; Name und Hinweis bleiben lesbar */
.avatar-view__option--locked .avatar-view__thumb {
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

@media (width >= 48rem) {
  .avatar-view__editor {
    grid-template-columns: minmax(16rem, 20rem) minmax(0, 1fr);
  }

  .avatar-view__stage {
    position: sticky;
    top: 5.5rem;
  }
}
</style>
