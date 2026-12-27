<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import type { Entry, EntryStatus } from '@/api/types'
import type { MascotPose } from '@/assets/brand/mascot'
import AppIcon from '@/components/AppIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import PointsRating from '@/components/PointsRating.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { useAvatarStore } from '@/stores/avatar'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { formatDateTime, formatDay, toDay } from '@/composables/useFormat'
import { t } from '@/i18n'
import { lastMonth, type PageTarget } from '@/router/sitemap'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { RATING_XP, useProgressStore } from '@/stores/progress'

const entries = useEntriesStore()
const auth = useAuthStore()
const avatar = useAvatarStore()
const progress = useProgressStore()

/** Weitere Seiten rund um die eigenen Filme (Gerüst, siehe Seitenplan) */
const TOOLS: PageTarget[] = [
  { name: 'stats', icon: 'chart' },
  { name: 'progress', icon: 'trophy' },
  { name: 'recap', icon: 'sparkle', params: { period: lastMonth() } },
  { name: 'import', icon: 'upload' },
  { name: 'this-or-that', icon: 'star' },
  { name: 'tier-list', icon: 'chart' },
]
const route = useRoute()
const router = useRouter()
const images = useBrokenImages()

/** Reiter der Liste: die Status des Backends und „Unbewertet“ (gesehen, aber ohne Punkte) */
type TrackerTab = EntryStatus | 'UNRATED'
const TABS: TrackerTab[] = ['WATCHED', 'UNRATED', 'WATCHLIST', 'DROPPED']
/** Diese Reiter erscheinen erst, wenn es dort etwas gibt (oder man gerade dort ist) */
const ON_DEMAND: TrackerTab[] = ['UNRATED', 'DROPPED']

const EMPTY_POSES: Record<TrackerTab, MascotPose> = {
  WATCHED: 'clapperboard',
  UNRATED: 'cheering',
  WATCHLIST: 'snacks',
  DROPPED: 'hero',
}
const year = new Date().getFullYear()

/** Der Reiter steht in der Adresse (`?tab=WATCHLIST`), damit Zurück und Teilen funktionieren */
const active = computed<TrackerTab>(() => {
  const tab = route.query.tab
  return TABS.includes(tab as TrackerTab) ? (tab as TrackerTab) : 'WATCHED'
})
const visibleTabs = computed(() =>
  TABS.filter(
    (tab) => !ON_DEMAND.includes(tab) || listOf[tab]().length > 0 || active.value === tab,
  ),
)
/** So lange bleibt ein eben bewerteter Film in „Unbewertet“ stehen, damit man die „+4 XP“ sieht */
const LINGER_MS = 700
/** Eben bewertete Einträge, die noch kurz stehen bleiben */
const lingering = reactive(new Set<number>())
const lingerTimers: ReturnType<typeof setTimeout>[] = []

const listOf: Record<TrackerTab, () => Entry[]> = {
  WATCHED: () => entries.watched,
  UNRATED: () =>
    entries.watched.filter((entry) => entry.rating === null || lingering.has(entry.id)),
  WATCHLIST: () => entries.watchlist,
  DROPPED: () => entries.dropped,
}
const shown = computed(() => listOf[active.value]())
const busyId = ref<number | null>(null)
const actionError = ref<string | null>(null)
const tabButtons = useTemplateRef<HTMLButtonElement[]>('tabButtons')

onMounted(() => {
  if (!entries.loaded) {
    void entries.loadAll()
  }
})

onBeforeUnmount(() => {
  lingerTimers.forEach(clearTimeout)
})

function select(tab: TrackerTab): void {
  void router.replace({ query: { ...route.query, tab } })
}

/** Pfeiltasten wechseln den Reiter (WAI-ARIA Tabs) */
function onTabKeydown(event: KeyboardEvent, index: number): void {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (step === 0) {
    return
  }
  event.preventDefault()
  const next = (index + step + visibleTabs.value.length) % visibleTabs.value.length
  const tab = visibleTabs.value[next]
  if (tab) {
    select(tab)
    tabButtons.value?.[next]?.focus()
  }
}

function titleOf(entry: Entry): string {
  return entry.movie?.title ?? t.tracker.movieUnavailable
}

async function run(entry: Entry, action: () => Promise<unknown>): Promise<void> {
  if (busyId.value !== null) {
    return
  }
  busyId.value = entry.id
  actionError.value = null
  try {
    await action()
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : t.common.unknownError
  } finally {
    busyId.value = null
  }
}

function markWatched(entry: Entry): void {
  void run(entry, () => entries.update(entry, { status: 'WATCHED', watchedOn: toDay(new Date()) }))
}

/** Zuletzt vergebene Bewertung, für Screenreader angesagt, weil der Film danach aus der Liste geht */
const ratedMessage = ref('')

/**
 * Speichert die Bewertung sofort. Der Film bleibt danach noch kurz stehen, damit die Leiste ihre
 * Rückmeldung zeigen kann, und gleitet dann aus der Liste.
 */
function rate(entry: Entry, rating: number): void {
  if (busyId.value !== null) {
    return
  }
  // Schon vor dem Speichern merken, sonst verschwindet der Film, bevor die Leiste reagiert
  lingering.add(entry.id)
  void run(entry, async () => {
    try {
      await entries.update(entry, { status: 'WATCHED', rating })
    } catch (error) {
      lingering.delete(entry.id)
      throw error
    }
    ratedMessage.value = t.tracker.rated(titleOf(entry), t.tracker.points(rating))
    lingerTimers.push(setTimeout(() => lingering.delete(entry.id), LINGER_MS))
  })
}

function rewatch(entry: Entry): void {
  void run(entry, () => entries.rewatch(entry))
}

/** Eintrag, dessen Löschen gerade bestätigt werden soll */
const toRemove = ref<Entry | null>(null)

async function confirmRemove(): Promise<void> {
  const entry = toRemove.value
  if (!entry) {
    return
  }
  await run(entry, () => entries.remove(entry))
  if (actionError.value === null) {
    toRemove.value = null
  }
}

function formatRating(value: number): string {
  return value.toFixed(1).replace('.', ',')
}
</script>

<template>
  <div class="tracker-view">
    <header class="tracker-view__header">
      <div v-if="auth.user" class="tracker-view__me">
        <UserAvatar
          :name="auth.user.username"
          :parts="avatar.parts"
          :skin-tone="avatar.skinTone"
          :hair-color="avatar.hairColor"
          :eye-color="avatar.eyeColor"
          :face="avatar.face"
          size="large"
        />
        <RouterLink
          :to="{ name: 'avatar' }"
          class="tracker-view__edit-avatar"
          :aria-label="t.tracker.editAvatar"
          :title="t.tracker.editAvatar"
        >
          <AppIcon name="edit" :size="18" />
        </RouterLink>
      </div>
      <div class="tracker-view__heading">
        <h1 class="tracker-view__page-title">{{ t.tracker.title }}</h1>
        <p class="tracker-view__intro">{{ t.tracker.intro }}</p>
        <RouterLink :to="{ name: 'progress' }" class="tracker-view__level">
          <AppIcon name="trophy" :size="16" />
          {{
            progress.progress
              ? t.xp.badge(progress.progress.level, progress.progress.xp)
              : t.tracker.level
          }}
        </RouterLink>
      </div>
    </header>

    <nav class="tracker-view__tools" :aria-label="t.tracker.toolsLabel">
      <RouterLink
        v-for="tool in TOOLS"
        :key="tool.name"
        :to="{ name: tool.name, params: tool.params }"
        class="button tracker-view__tool"
      >
        <AppIcon :name="tool.icon" :size="18" />
        {{ t.pageLinks[tool.name] }}
      </RouterLink>
    </nav>

    <section class="tracker-view__stats" :aria-label="t.tracker.stats.label">
      <dl class="tracker-view__stat">
        <dt>{{ t.tracker.stats.watched }}</dt>
        <dd>{{ entries.stats.watched }}</dd>
      </dl>
      <dl class="tracker-view__stat">
        <dt>{{ t.tracker.stats.thisYear(year) }}</dt>
        <dd>{{ entries.stats.watchedThisYear }}</dd>
      </dl>
      <dl class="tracker-view__stat">
        <dt>{{ t.tracker.stats.watchlist }}</dt>
        <dd>{{ entries.stats.watchlist }}</dd>
      </dl>
      <dl class="tracker-view__stat tracker-view__stat--accent">
        <dt>{{ t.tracker.stats.average }}</dt>
        <dd>
          {{
            entries.stats.averageRating === null
              ? t.tracker.stats.noRating
              : formatRating(entries.stats.averageRating)
          }}
        </dd>
      </dl>
    </section>

    <div class="tracker-view__tabs" role="tablist" :aria-label="t.tracker.tabsLabel">
      <button
        v-for="(tab, index) in visibleTabs"
        :id="`tracker-tab-${tab}`"
        ref="tabButtons"
        :key="tab"
        type="button"
        role="tab"
        class="tracker-view__tab"
        :class="{ 'tracker-view__tab--active': active === tab }"
        :aria-selected="active === tab"
        aria-controls="tracker-panel"
        :tabindex="active === tab ? 0 : -1"
        @click="select(tab)"
        @keydown="onTabKeydown($event, index)"
      >
        {{ t.tracker.tabs[tab] }}
        <span class="tracker-view__count">{{ listOf[tab]().length }}</span>
      </button>
    </div>

    <section
      id="tracker-panel"
      class="tracker-view__panel"
      role="tabpanel"
      :aria-labelledby="`tracker-tab-${active}`"
    >
      <p v-if="entries.error" class="notice notice--error" role="alert">
        {{ entries.error }}
        <button type="button" class="button button--small" @click="entries.loadAll()">
          {{ t.common.retry }}
        </button>
      </p>
      <p v-if="actionError" class="notice notice--error" role="alert">{{ actionError }}</p>
      <p class="visually-hidden" role="status">{{ ratedMessage }}</p>
      <p v-if="active === 'UNRATED' && shown.length > 0" class="tracker-view__hint">
        {{ t.tracker.unratedIntro(RATING_XP) }}
      </p>

      <ul v-if="entries.loading && !entries.loaded" class="tracker-view__list" aria-busy="true">
        <li v-for="index in 3" :key="index" class="tracker-view__item skeleton">
          <span class="tracker-view__skeleton-line">{{ t.common.loading }}</span>
        </li>
      </ul>

      <EmptyState
        v-else-if="shown.length === 0 && !entries.error"
        :text="t.tracker.empty[active]"
        :pose="EMPTY_POSES[active]"
      >
        <RouterLink to="/" class="button button--primary">
          <AppIcon name="compass" :size="18" />
          {{ t.tracker.discover }}
        </RouterLink>
      </EmptyState>

      <TransitionGroup v-else tag="ul" name="tracker-view-item" class="tracker-view__list">
        <li v-for="entry in shown" :key="entry.id" class="card tracker-view__item">
          <RouterLink
            :to="{ name: 'movie', params: { tmdbId: entry.tmdbId } }"
            class="tracker-view__poster-link"
            tabindex="-1"
            aria-hidden="true"
          >
            <img
              v-if="!images.isBroken(entry.movie?.posterUrl)"
              class="tracker-view__poster"
              :src="entry.movie?.posterUrl ?? undefined"
              alt=""
              loading="lazy"
              @error="images.markBroken(entry.movie?.posterUrl)"
            />
            <span v-else class="tracker-view__poster tracker-view__poster--empty">
              <AppIcon name="film" />
            </span>
          </RouterLink>

          <div class="tracker-view__body">
            <h2 class="tracker-view__title">
              <RouterLink :to="{ name: 'movie', params: { tmdbId: entry.tmdbId } }">
                {{ titleOf(entry) }}
              </RouterLink>
              <span v-if="entry.movie?.year" class="tracker-view__year">
                {{ entry.movie.year }}
              </span>
            </h2>
            <p class="tracker-view__when">
              <AppIcon name="clock" :size="16" />
              <time v-if="entry.watchedOn" :datetime="entry.watchedOn">
                {{ t.tracker.watchedOn(formatDay(entry.watchedOn)) }}
              </time>
              <time v-else :datetime="entry.createdAt">
                {{ t.tracker.savedAt(formatDateTime(entry.createdAt)) }}
              </time>
            </p>
            <p v-if="entry.rating !== null" class="tracker-view__rating">
              {{ t.tracker.points(entry.rating) }}
            </p>
            <p v-if="entry.rewatchCount > 0" class="tracker-view__when">
              <AppIcon name="repeat" :size="16" />
              {{ t.entry.rewatchCount(entry.rewatchCount) }}
            </p>
            <ul v-if="entry.tags.length > 0" class="tracker-view__tags">
              <li v-for="tag in entry.tags" :key="tag" class="chip">{{ tag }}</li>
            </ul>
          </div>

          <div class="tracker-view__actions">
            <button
              v-if="entry.status === 'WATCHLIST'"
              type="button"
              class="button button--small button--primary"
              :disabled="busyId !== null"
              @click="markWatched(entry)"
            >
              <AppIcon name="check" :size="16" />
              {{ t.entry.markWatched }}
            </button>
            <button
              v-if="entry.status === 'WATCHED'"
              type="button"
              class="button button--small"
              :disabled="busyId !== null"
              @click="rewatch(entry)"
            >
              <AppIcon name="repeat" :size="16" />
              {{ t.entry.rewatch }}
            </button>
            <button
              type="button"
              class="button button--small button--ghost"
              :aria-label="t.tracker.remove(titleOf(entry))"
              :title="t.tracker.remove(titleOf(entry))"
              :disabled="busyId !== null"
              @click="toRemove = entry"
            >
              <AppIcon name="trash" :size="16" />
            </button>
          </div>
          <PointsRating
            v-if="active === 'UNRATED'"
            class="tracker-view__points"
            :label="t.tracker.rate(titleOf(entry))"
            :xp="RATING_XP"
            :disabled="busyId !== null || entry.rating !== null"
            @rate="rate(entry, $event)"
          />
        </li>
      </TransitionGroup>
    </section>

    <ConfirmDialog
      :open="toRemove !== null"
      :title="t.entry.removeTitle"
      :text="t.entry.removeText(toRemove ? titleOf(toRemove) : '')"
      :confirm-label="t.entry.removeConfirm"
      danger
      :busy="busyId !== null"
      :error="toRemove ? actionError : null"
      @confirm="confirmRemove"
      @cancel="toRemove = null"
    />
  </div>
</template>

<style scoped>
.tracker-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.tracker-view__header {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.tracker-view__heading {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.tracker-view__me {
  position: relative;
  flex-shrink: 0;
}

.tracker-view__edit-avatar {
  position: absolute;
  right: -0.25rem;
  bottom: -0.25rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border: 2px solid var(--color-surface);
  border-radius: 50%;
}

.tracker-view__level {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  align-self: flex-start;
  font-weight: 700;
  color: var(--color-link);
}

.tracker-view__edit-avatar:focus-visible,
.tracker-view__level:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.tracker-view__tools {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tracker-view__tool {
  text-decoration: none;
}

.tracker-view__page-title {
  font-size: 2rem;
}

.tracker-view__hint {
  margin-block-end: 0.75rem;
  color: var(--color-text-muted);
}

.tracker-view__points {
  grid-column: 1 / -1;
  margin-block-start: 0.25rem;
}

/* Bewertete Filme verlassen „Unbewertet“ mit einem kurzen Schwung nach rechts */
.tracker-view-item-leave-active {
  transition:
    opacity 280ms ease,
    transform 280ms ease;
}

.tracker-view-item-leave-to {
  opacity: 0%;
  transform: translateX(2rem);
}

.tracker-view-item-move {
  transition: transform 280ms ease;
}

/* Weniger Bewegung: ein bewerteter Film verschwindet ohne Gleiten, die übrigen rücken direkt nach */
@media (prefers-reduced-motion: reduce) {
  .tracker-view-item-leave-active,
  .tracker-view-item-move {
    transition: none;
  }
}

.tracker-view__intro {
  color: var(--color-text-muted);
}

.tracker-view__stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
}

.tracker-view__stat {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.125rem;
  padding: 1rem;
  margin: 0;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-card);
}

.tracker-view__stat dt {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.tracker-view__stat dd {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.75rem;
  line-height: 1.1;
}

.tracker-view__stat--accent {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}

.tracker-view__stat--accent dt {
  color: var(--color-on-accent);
}

.tracker-view__tabs {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  border-bottom: 1px solid var(--color-border);
}

.tracker-view__tab {
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  margin-bottom: -1px;
  font: inherit;
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
  cursor: pointer;
  background: none;
  border: 0;
  border-bottom: 3px solid transparent;
}

.tracker-view__tab:hover {
  color: var(--color-text);
}

.tracker-view__tab--active {
  color: var(--color-brand-ink);
  border-bottom-color: var(--color-brand-ink);
}

.tracker-view__count {
  min-width: 1.5rem;
  padding: 0 0.375rem;
  font-size: 0.75rem;
  line-height: 1.5rem;
  text-align: center;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.tracker-view__panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.tracker-view__list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  list-style: none;
}

.tracker-view__item {
  display: grid;
  grid-template-columns: 4rem 1fr;
  gap: 0.5rem 1rem;
  align-items: start;
  padding: 0.75rem;
}

.tracker-view__skeleton-line {
  grid-column: 1 / -1;
  min-height: 5rem;
  color: transparent;
}

.tracker-view__poster-link {
  grid-row: span 2;
}

.tracker-view__poster {
  display: block;
  width: 4rem;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  border-radius: var(--radius-poster);
}

.tracker-view__poster--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-muted);
  background-color: var(--color-surface-muted);
}

.tracker-view__body {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
}

.tracker-view__title {
  font-family: var(--font-sans);
  font-size: 1.0625rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.tracker-view__title a {
  color: var(--color-text);
  text-decoration: none;
}

.tracker-view__title a:hover {
  text-decoration: underline;
}

.tracker-view__year {
  margin-left: 0.375rem;
  font-weight: 400;
  color: var(--color-text-muted);
}

.tracker-view__when,
.tracker-view__rating {
  display: flex;
  gap: 0.375rem;
  align-items: center;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.tracker-view__rating {
  color: var(--color-text);
}

.tracker-view__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  list-style: none;
}

.tracker-view__actions {
  display: flex;
  flex-wrap: wrap;
  grid-column: 2;
  gap: 0.5rem;
}

@media (width >= 48rem) {
  .tracker-view__stats {
    grid-template-columns: repeat(4, 1fr);
  }

  .tracker-view__item {
    grid-template-columns: 4.5rem 1fr auto;
    align-items: center;
  }

  .tracker-view__poster {
    width: 4.5rem;
  }

  .tracker-view__poster-link {
    grid-row: auto;
  }

  .tracker-view__actions {
    grid-column: 3;
    justify-content: flex-end;
  }
}
</style>
