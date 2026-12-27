<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import type { Member, MovieSummary, ScoringMode } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import MemberList from '@/components/MemberList.vue'
import MovieCard from '@/components/MovieCard.vue'
import SearchField from '@/components/SearchField.vue'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { useFormErrors } from '@/composables/useFormErrors'
import { shareOrCopy } from '@/composables/useShare'
import { atName } from '@/composables/useUsername'
import { t } from '@/i18n'
import { DEMO_ROOM_CODE } from '@/router/sitemap'
import { useAuthStore } from '@/stores/auth'
import { useCatalogStore } from '@/stores/catalog'
import { useGroupsStore } from '@/stores/groups'

const props = defineProps<{ id: number }>()

const auth = useAuthStore()
const groups = useGroupsStore()
const catalog = useCatalogStore()
const router = useRouter()

const SCORING_MODES: ScoringMode[] = ['ALL_MOVIES', 'GROUP_MOVIES']
const COPIED_DURATION_MS = 2000
const SEARCH_LIMIT = 6

const group = computed(() => (groups.current?.id === props.id ? groups.current : null))
const myUserId = computed(() => auth.user?.id ?? 0)
const shelf = computed(() => new Set(groups.currentMovies.map((entry) => entry.tmdbId)))

watch(
  () => props.id,
  (id) => void groups.open(id),
  { immediate: true },
)

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function copyCode(): Promise<void> {
  if (!group.value) {
    return
  }
  await navigator.clipboard.writeText(group.value.inviteCode)
  copied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => (copied.value = false), COPIED_DURATION_MS)
}

const shareStatus = ref<string | null>(null)
let shareTimer: ReturnType<typeof setTimeout> | undefined

/** Link, der auf „Meine Gruppen“ den Code schon einträgt; ohne Anmeldung führt er über den Login */
function inviteUrl(code: string): string {
  const target = router.resolve({ name: 'groups', query: { join: code } })
  return new URL(target.href, window.location.origin).toString()
}

async function shareInvite(): Promise<void> {
  if (!group.value) {
    return
  }
  const { name, inviteCode } = group.value
  let message: string | null
  try {
    const result = await shareOrCopy({
      title: t.group.inviteTitle(name),
      text: t.group.inviteText(name, inviteCode),
      url: inviteUrl(inviteCode),
    })
    message = result === 'copied' ? t.group.inviteCopied : null
  } catch {
    message = t.group.shareFailed
  }
  shareStatus.value = message
  clearTimeout(shareTimer)
  shareTimer = setTimeout(() => (shareStatus.value = null), COPIED_DURATION_MS)
}

const actionErrors = useFormErrors()
const busy = ref(false)

async function run(action: () => Promise<void>): Promise<boolean> {
  busy.value = true
  actionErrors.reset()
  try {
    await action()
    return true
  } catch (error) {
    actionErrors.capture(error)
    return false
  } finally {
    busy.value = false
  }
}

function changeScoring(mode: ScoringMode): void {
  void run(() => groups.updateScoringMode(mode))
}

const memberToRemove = ref<Member | null>(null)
const leaveOpen = ref(false)
/** Geht das letzte Mitglied, löscht das Backend die ganze Gruppe */
const lastMember = computed(() => group.value?.members.length === 1)

async function confirmRemove(): Promise<void> {
  const member = memberToRemove.value
  if (member && (await run(() => groups.removeMember(member.userId, false)))) {
    memberToRemove.value = null
  }
}

async function confirmLeave(): Promise<void> {
  if (await run(() => groups.removeMember(myUserId.value, true))) {
    leaveOpen.value = false
    await router.replace({ name: 'groups' })
  }
}

const adding = ref(false)
const query = ref('')
const debouncedQuery = useDebouncedRef('')
const suggestions = ref<MovieSummary[]>([])
/** Spätere Eingaben verwerfen ältere Antworten */
let searchRun = 0
watch(query, (value) => (debouncedQuery.value = value))
watch(debouncedQuery, async (value) => {
  const current = ++searchRun
  try {
    const found = await catalog.findMovies(value)
    if (current === searchRun) {
      suggestions.value = found.slice(0, SEARCH_LIMIT)
    }
  } catch (error) {
    if (current === searchRun) {
      suggestions.value = []
      actionErrors.capture(error)
    }
  }
})

function toggleAdding(): void {
  adding.value = !adding.value
  query.value = ''
  suggestions.value = []
}

function addMovie(tmdbId: number): void {
  void run(() => groups.addMovie(tmdbId))
}

const movieToRemove = ref<{ tmdbId: number; title: string } | null>(null)

async function confirmRemoveMovie(): Promise<void> {
  const movie = movieToRemove.value
  if (movie && (await run(() => groups.removeMovie(movie.tmdbId)))) {
    movieToRemove.value = null
  }
}

onBeforeUnmount(() => {
  clearTimeout(copiedTimer)
  clearTimeout(shareTimer)
})
</script>

<template>
  <div class="group-detail-view">
    <RouterLink class="button button--ghost button--small" :to="{ name: 'groups' }">
      <AppIcon name="back" :size="18" />
      {{ t.group.back }}
    </RouterLink>

    <section v-if="groups.currentStatus === 404" class="group-detail-view__not-found">
      <h1 class="group-detail-view__title">{{ t.group.notFoundTitle }}</h1>
      <EmptyState :text="t.group.notFoundText" pose="crying">
        <RouterLink class="button button--primary" :to="{ name: 'groups' }">
          {{ t.group.back }}
        </RouterLink>
      </EmptyState>
    </section>
    <div
      v-else-if="groups.currentError"
      class="notice notice--error group-detail-view__error"
      role="alert"
    >
      <span>{{ groups.currentError }}</span>
      <button type="button" class="button button--small" @click="groups.open(props.id)">
        {{ t.common.retry }}
      </button>
    </div>
    <span v-else-if="!group" class="skeleton group-detail-view__placeholder" aria-busy="true" />

    <template v-if="group">
      <header class="group-detail-view__header">
        <div class="group-detail-view__heading">
          <span class="chip chip--accent">{{ t.groups.roles[group.myRole] }}</span>
          <h1 class="group-detail-view__title">{{ group.name }}</h1>
          <p class="group-detail-view__meta">{{ t.groups.members(group.members.length) }}</p>
        </div>
        <div class="group-detail-view__code">
          <span class="group-detail-view__code-label">{{ t.groups.inviteCode }}</span>
          <span class="group-detail-view__code-value">{{ group.inviteCode }}</span>
          <button type="button" class="button button--accent button--small" @click="copyCode">
            <AppIcon :name="copied ? 'check' : 'copy'" :size="18" />
            {{ copied ? t.group.codeCopied : t.group.copyCode }}
          </button>
          <button type="button" class="button button--small" @click="shareInvite">
            <AppIcon name="share" :size="18" />
            {{ t.group.shareInvite }}
          </button>
          <p v-if="shareStatus" class="group-detail-view__hint" role="status">
            {{ shareStatus }}
          </p>
          <p class="group-detail-view__hint">{{ t.group.shareHint }}</p>
        </div>
      </header>

      <p v-if="actionErrors.message.value" class="notice notice--error" role="alert">
        {{ actionErrors.message.value }}
      </p>

      <section class="group-detail-view__shelf" aria-labelledby="group-shelf-title">
        <div class="group-detail-view__section-head">
          <h2 id="group-shelf-title" class="section-title">{{ t.group.moviesTitle }}</h2>
          <button
            v-if="groups.isAdmin"
            type="button"
            class="button button--primary button--small"
            :aria-expanded="adding"
            @click="toggleAdding"
          >
            <AppIcon :name="adding ? 'close' : 'plus'" :size="18" />
            {{ adding ? t.common.close : t.group.addMovie }}
          </button>
        </div>

        <div v-if="adding" class="card group-detail-view__add">
          <SearchField
            v-model="query"
            :label="t.group.addMovieSearch"
            :placeholder="t.group.addMovieSearch"
          />
          <ul v-if="suggestions.length > 0" class="group-detail-view__suggestions">
            <li
              v-for="movie in suggestions"
              :key="movie.tmdbId"
              class="group-detail-view__suggestion"
            >
              <span>
                {{ movie.title }}
                <span v-if="movie.year" class="group-detail-view__meta">({{ movie.year }})</span>
              </span>
              <span v-if="shelf.has(movie.tmdbId)" class="chip">
                <AppIcon name="check" :size="16" />
                {{ t.group.added }}
              </span>
              <button
                v-else
                type="button"
                class="button button--small"
                :disabled="busy"
                @click="addMovie(movie.tmdbId)"
              >
                <AppIcon name="plus" :size="16" />
                {{ t.group.addMovie }}
              </button>
            </li>
          </ul>
        </div>

        <EmptyState
          v-if="groups.currentMovies.length === 0"
          :text="t.group.moviesEmpty"
          pose="popcorn"
        />
        <ul v-else class="group-detail-view__grid">
          <li
            v-for="entry in groups.currentMovies"
            :key="entry.tmdbId"
            class="group-detail-view__movie"
          >
            <MovieCard v-if="entry.movie" :movie="entry.movie" />
            <span v-else class="card group-detail-view__missing">{{
              t.group.movieUnavailable
            }}</span>
            <span v-if="entry.addedByUsername" class="group-detail-view__meta">
              {{ t.group.addedBy(atName(entry.addedByUsername)) }}
            </span>
            <button
              v-if="groups.isAdmin"
              type="button"
              class="button button--ghost button--small group-detail-view__remove"
              :aria-label="t.group.removeMovie(entry.movie?.title ?? String(entry.tmdbId))"
              :disabled="busy"
              @click="
                movieToRemove = {
                  tmdbId: entry.tmdbId,
                  title: entry.movie?.title ?? String(entry.tmdbId),
                }
              "
            >
              <AppIcon name="trash" :size="16" />
            </button>
          </li>
        </ul>
      </section>

      <div class="group-detail-view__columns">
        <section class="card group-detail-view__panel" aria-labelledby="group-members-title">
          <h2 id="group-members-title" class="section-title">{{ t.group.membersTitle }}</h2>
          <MemberList
            :members="group.members"
            :my-user-id="myUserId"
            :can-manage="groups.isAdmin"
            @remove="memberToRemove = $event"
          />
          <button type="button" class="button button--ghost" @click="leaveOpen = true">
            <AppIcon name="logout" :size="18" />
            {{ t.group.leave }}
          </button>
        </section>

        <section class="card group-detail-view__panel" aria-labelledby="group-settings-title">
          <h2 id="group-settings-title" class="section-title">{{ t.group.settingsTitle }}</h2>
          <fieldset class="group-detail-view__modes" :disabled="!groups.isAdmin || busy">
            <legend class="group-detail-view__meta">{{ t.group.settingsIntro }}</legend>
            <label
              v-for="mode in SCORING_MODES"
              :key="mode"
              class="group-detail-view__mode"
              :for="`scoring-mode-${mode}`"
              :class="{ 'group-detail-view__mode--active': group.scoringMode === mode }"
            >
              <input
                :id="`scoring-mode-${mode}`"
                type="radio"
                name="scoring-mode"
                :value="mode"
                :checked="group.scoringMode === mode"
                @change="changeScoring(mode)"
              />
              {{ t.group.scoringModes[mode] }}
            </label>
          </fieldset>
        </section>
      </div>

      <section class="card group-detail-view__plans" aria-labelledby="group-plans-title">
        <h2 id="group-plans-title" class="section-title">{{ t.groupPlans.title }}</h2>
        <ul class="group-detail-view__plan-list">
          <li v-for="item in t.groupPlans.items" :key="item">{{ item }}</li>
        </ul>
        <p class="group-detail-view__meta">{{ t.groupPlans.screenHint }}</p>
        <RouterLink
          class="button button--primary group-detail-view__screen"
          :to="{ name: 'screen', params: { code: DEMO_ROOM_CODE } }"
        >
          <AppIcon name="qr" :size="18" />
          {{ t.groupPlans.screen }}
        </RouterLink>
      </section>
    </template>

    <ConfirmDialog
      :open="memberToRemove !== null"
      :title="t.group.removeDialogTitle"
      :text="t.group.removeDialogText(memberToRemove ? atName(memberToRemove.username) : '')"
      :confirm-label="t.group.removeDialogConfirm"
      danger
      :busy="busy"
      :error="actionErrors.message.value"
      @cancel="memberToRemove = null"
      @confirm="confirmRemove"
    />
    <ConfirmDialog
      :open="leaveOpen"
      :title="t.group.leaveDialogTitle"
      :text="lastMember ? t.group.leaveLastText : t.group.leaveDialogText"
      :confirm-label="lastMember ? t.group.leaveLastConfirm : t.group.leave"
      danger
      :busy="busy"
      :error="actionErrors.message.value"
      @cancel="leaveOpen = false"
      @confirm="confirmLeave"
    />
    <ConfirmDialog
      :open="movieToRemove !== null"
      :title="t.group.removeMovieDialogTitle"
      :text="t.group.removeMovieDialogText(movieToRemove?.title ?? '')"
      :confirm-label="t.group.removeMovieConfirm"
      danger
      :busy="busy"
      :error="actionErrors.message.value"
      @cancel="movieToRemove = null"
      @confirm="confirmRemoveMovie"
    />
  </div>
</template>

<style scoped>
.group-detail-view {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  align-items: stretch;
}

.group-detail-view > .button {
  align-self: flex-start;
}

.group-detail-view__placeholder {
  display: block;
  height: 12rem;
}

.group-detail-view__header {
  display: grid;
  gap: 1.25rem;
  padding: 1.5rem;
  color: var(--color-on-stage);
  background-color: var(--color-stage);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}

.group-detail-view__heading {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
}

.group-detail-view__not-found {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.group-detail-view__error {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
}

.group-detail-view__title {
  font-size: 2rem;
}

.group-detail-view__meta {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.group-detail-view__code {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  align-items: center;
  padding: 1rem;
  border: 2px dashed var(--color-accent);
  border-radius: var(--radius-field);
}

.group-detail-view__code-label {
  width: 100%;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.group-detail-view__code-value {
  font-family: var(--font-display);
  font-size: 1.5rem;
  color: var(--color-accent);
  letter-spacing: 0.12em;
}

.group-detail-view__hint {
  width: 100%;
  font-size: 0.875rem;
}

.group-detail-view__header .group-detail-view__meta,
.group-detail-view__header .group-detail-view__hint {
  color: inherit;
  opacity: 80%;
}

.group-detail-view__section-head {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.group-detail-view__section-head .section-title {
  margin-bottom: 0;
}

.group-detail-view__add {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.group-detail-view__suggestions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  list-style: none;
}

.group-detail-view__suggestion {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--color-border);
}

.group-detail-view__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 1.25rem;
  list-style: none;
}

.group-detail-view__movie {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  justify-self: start;
  width: max-content;
  max-width: 100%;
}

.group-detail-view__missing {
  display: grid;
  place-items: center;
  aspect-ratio: 2 / 3;
  text-align: center;
}

.group-detail-view__remove {
  position: absolute;
  top: 0.375rem;
  right: 0.375rem;
  width: 2.75rem;
  padding: 0;
  background-color: var(--color-surface-raised);
  box-shadow: var(--shadow-card);
}

.group-detail-view__columns {
  display: grid;
  gap: 1.25rem;
}

.group-detail-view__panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: stretch;
}

.group-detail-view__plans {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  align-items: flex-start;
}

.group-detail-view__plan-list {
  padding-inline-start: 1.25rem;
  list-style: disc;
}

.group-detail-view__modes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  border: 0;
}

.group-detail-view__mode {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  min-height: 3rem;
  padding: 0.5rem 1rem;
  cursor: pointer;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-field);
}

.group-detail-view__mode--active {
  border-color: var(--color-primary);
}

@media (width >= 48rem) {
  .group-detail-view__header {
    grid-template-columns: 1fr auto;
    align-items: center;
  }

  .group-detail-view__columns {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
