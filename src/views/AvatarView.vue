<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import type { AvatarParts, Cosmetic, CosmeticCategory } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import AvatarFigure from '@/components/AvatarFigure.vue'
import { cosmeticName, DEFAULT_PARTS, randomParts, sameParts } from '@/composables/useAvatar'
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
const category = ref<CosmeticCategory>('BASE')

const fromOnboarding = computed(() => route.query.from === 'onboarding')
const isNew = computed(() => store.avatar === null)
const changed = computed(() => !store.parts || !sameParts(draft.value, store.parts))

/** Kategorien mit mindestens einem Teil; Zubehör erscheint erst, wenn es welches gibt */
const categories = computed(() =>
  AVATAR_CATEGORIES.filter((candidate) => (store.byCategory.get(candidate) ?? []).length > 0),
)
const options = computed(() => store.byCategory.get(category.value) ?? [])
const optional = computed(() => OPTIONAL_CATEGORIES.includes(category.value))

async function load(): Promise<void> {
  loading.value = true
  loadError.value = null
  try {
    const [avatar] = await Promise.all([store.load(), store.loadCosmetics()])
    draft.value = avatar ? { ...avatar.parts } : { ...DEFAULT_PARTS }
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

function lockText(cosmetic: Cosmetic): string {
  if (cosmetic.unlockType === 'LEVEL' && cosmetic.unlockValue !== null) {
    return t.avatar.unlockLevel(cosmetic.unlockValue)
  }
  if (cosmetic.unlockType === 'BADGE' && cosmetic.unlockBadge !== null) {
    return t.avatar.unlockNamedBadge(t.badges.items[cosmetic.unlockBadge].name)
  }
  return cosmetic.unlockType === 'CHALLENGE' ? t.avatar.unlockChallenge : t.avatar.unlockBadge
}

function shuffle(): void {
  draft.value = randomParts(store.cosmetics, draft.value)
  status.value = null
}

function undo(): void {
  draft.value = store.parts ? { ...store.parts } : { ...DEFAULT_PARTS }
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
          <AvatarFigure :parts="draft" :label="t.avatar.previewLabel" />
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

        <div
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
              <AvatarFigure :parts="{ ...draft, [category]: undefined }" />
            </span>
            <span class="avatar-view__name">{{ t.avatar.none }}</span>
          </label>
          <label
            v-for="cosmetic in options"
            :key="cosmetic.key"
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
              <AvatarFigure class="avatar-view__drawing" :parts="preview(cosmetic)" />
              <span v-if="!cosmetic.unlocked" class="avatar-view__lock" aria-hidden="true">
                <AppIcon name="lock" :size="20" />
              </span>
            </span>
            <span class="avatar-view__name">{{ cosmeticName(cosmetic.key) }}</span>
            <span
              v-if="!cosmetic.unlocked"
              :id="`avatar-lock-${cosmetic.key}`"
              class="avatar-view__unlock"
            >
              {{ lockText(cosmetic) }}
            </span>
            <span
              v-else-if="cosmetic.rarity !== 'COMMON'"
              class="avatar-view__rarity"
              :class="`avatar-view__rarity--${cosmetic.rarity.toLowerCase()}`"
            >
              {{ t.avatar.rarity[cosmetic.rarity] }}
            </span>
          </label>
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

.avatar-view__option--locked {
  cursor: not-allowed;
}

.avatar-view__thumb {
  position: relative;
  width: 100%;
  max-width: 5rem;
}

.avatar-view__option--locked .avatar-view__drawing {
  opacity: 45%;
}

.avatar-view__lock {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--color-on-stage);
}

.avatar-view__name {
  font-weight: 600;
  hyphens: auto;
}

.avatar-view__unlock {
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
