<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { ApiError } from '@/api/errors'
import type { EntryStatus } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { formatDateTime, formatDay, toDay } from '@/composables/useFormat'
import { de } from '@/i18n/de'
import { type EntryChanges, useEntriesStore } from '@/stores/entries'

const props = withDefaults(defineProps<{ tmdbId: number; title?: string }>(), { title: '' })

const entries = useEntriesStore()

/** Halbe Sterne von 0,5 bis 5 wie im Backend */
const RATINGS = Array.from({ length: 10 }, (_, index) => (index + 1) / 2)
const STATUSES: EntryStatus[] = ['WATCHED', 'WATCHLIST', 'DROPPED']
/** Grenzen für Tags wie im Backend */
const MAX_TAGS = 10
const MAX_TAG_LENGTH = 30

const entry = computed(() => entries.byMovie(props.tmdbId))
const busy = ref(false)
const error = ref<string | null>(null)
const notice = ref<string | null>(null)
const duplicate = ref(false)
/** `new`: als gesehen eintragen; `edit`: bestehenden Eintrag ändern */
const formMode = ref<'new' | 'edit' | null>(null)
const status = ref<EntryStatus>('WATCHED')
const watchedOn = ref('')
const rating = ref<number | null>(null)
const tagsText = ref('')
const today = ref(toDay(new Date()))
const confirmOpen = ref(false)

const statusLabel: Record<EntryStatus, string> = {
  WATCHED: de.entry.watched,
  WATCHLIST: de.entry.onWatchlist,
  DROPPED: de.entry.dropped,
}

watch(
  () => props.tmdbId,
  (id) => {
    formMode.value = null
    duplicate.value = false
    error.value = null
    notice.value = null
    entries.loadForMovie(id).catch((caught: unknown) => {
      error.value = caught instanceof Error ? caught.message : de.common.unknownError
    })
  },
  { immediate: true },
)

function openForm(mode: 'new' | 'edit'): void {
  const current = entry.value
  today.value = toDay(new Date())
  notice.value = null
  error.value = null
  if (mode === 'edit' && current) {
    status.value = current.status
    watchedOn.value = current.watchedOn ?? today.value
    rating.value = current.rating
    tagsText.value = current.tags.join(', ')
  } else {
    status.value = 'WATCHED'
    watchedOn.value = today.value
    rating.value = null
    tagsText.value = current?.tags.join(', ') ?? ''
  }
  formMode.value = mode
}

/** Tags wie im Backend: getrimmt, klein, ohne doppelte */
const tags = computed(() => [
  ...new Set(
    tagsText.value
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean),
  ),
])
const tagsError = computed(() =>
  tags.value.length > MAX_TAGS
    ? de.entry.tagsTooMany
    : tags.value.some((tag) => tag.length > MAX_TAG_LENGTH)
      ? de.entry.tagsTooLong
      : null,
)

function messageOf(caught: unknown): string {
  return caught instanceof Error ? caught.message : de.common.unknownError
}

async function run(action: () => Promise<unknown>): Promise<boolean> {
  if (busy.value) {
    return false
  }
  busy.value = true
  error.value = null
  notice.value = null
  duplicate.value = false
  try {
    await action()
    return true
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 409) {
      // Schon in der Liste (anderes Gerät) oder inzwischen geändert: neu laden und anbieten
      duplicate.value = entry.value === undefined
      error.value = entry.value === undefined ? null : de.entry.conflict
      await entries.loadForMovie(props.tmdbId).catch(() => undefined)
      duplicate.value = duplicate.value && entry.value !== undefined
    } else {
      error.value = messageOf(caught)
    }
    return false
  } finally {
    busy.value = false
  }
}

async function save(changes: EntryChanges): Promise<void> {
  const current = entry.value
  const saved = await run(() =>
    current ? entries.update(current, changes) : entries.add(props.tmdbId, changes),
  )
  if (saved) {
    formMode.value = null
  }
}

function addToWatchlist(): void {
  void save({ status: 'WATCHLIST' })
}

function submit(): void {
  if (tagsError.value) {
    return
  }
  const watched = status.value === 'WATCHED'
  void save({
    status: status.value,
    watchedOn: watched ? watchedOn.value || null : null,
    rating: watched ? rating.value : null,
    tags: tags.value,
  })
}

async function rewatch(): Promise<void> {
  const current = entry.value
  if (current && (await run(() => entries.rewatch(current)))) {
    notice.value = de.entry.rewatchDone
  }
}

async function remove(): Promise<void> {
  const current = entry.value
  if (current && (await run(() => entries.remove(current)))) {
    confirmOpen.value = false
  }
}

function formatRating(value: number): string {
  return de.entry.rate(value)
}
</script>

<template>
  <section class="card entry-panel">
    <h2 class="section-title">{{ de.entry.title }}</h2>

    <div v-if="entry && !formMode" class="entry-panel__state">
      <p class="entry-panel__status">
        <AppIcon :name="entry.status === 'WATCHLIST' ? 'bookmark' : 'check'" :size="18" />
        {{ entry.status === 'WATCHED' ? de.entry.watched : statusLabel[entry.status] }}
      </p>
      <p class="entry-panel__when">
        <time v-if="entry.watchedOn" :datetime="entry.watchedOn">
          {{ de.tracker.watchedOn(formatDay(entry.watchedOn)) }}
        </time>
        <time v-else :datetime="entry.createdAt">
          {{ de.tracker.savedAt(formatDateTime(entry.createdAt)) }}
        </time>
      </p>
      <p v-if="entry.rating !== null" class="entry-panel__when">
        <AppIcon name="star" :size="16" />
        {{ de.tracker.stars(entry.rating) }}
      </p>
      <p v-if="entry.rewatchCount > 0" class="entry-panel__when">
        <AppIcon name="repeat" :size="16" />
        {{ de.entry.rewatchCount(entry.rewatchCount) }}
      </p>
      <ul v-if="entry.tags.length > 0" class="entry-panel__tags">
        <li v-for="tag in entry.tags" :key="tag" class="chip">{{ tag }}</li>
      </ul>
      <div class="entry-panel__buttons">
        <button
          v-if="entry.status !== 'WATCHED'"
          type="button"
          class="button button--primary"
          :disabled="busy"
          @click="openForm('new')"
        >
          <AppIcon name="check" :size="18" />
          {{ de.entry.markWatched }}
        </button>
        <button
          v-else
          type="button"
          class="button button--primary"
          :disabled="busy"
          @click="rewatch"
        >
          <AppIcon name="repeat" :size="18" />
          {{ de.entry.rewatch }}
        </button>
        <button type="button" class="button" :disabled="busy" @click="openForm('edit')">
          <AppIcon name="edit" :size="18" />
          {{ de.entry.edit }}
        </button>
        <button
          type="button"
          class="button button--ghost"
          :disabled="busy"
          @click="confirmOpen = true"
        >
          <AppIcon name="trash" :size="18" />
          {{ de.entry.remove }}
        </button>
      </div>
    </div>

    <div v-else-if="!formMode" class="entry-panel__buttons">
      <button type="button" class="button" :disabled="busy" @click="addToWatchlist">
        <AppIcon name="bookmark" :size="18" />
        {{ de.entry.addWatchlist }}
      </button>
      <button
        type="button"
        class="button button--primary"
        :disabled="busy"
        @click="openForm('new')"
      >
        <AppIcon name="check" :size="18" />
        {{ de.entry.addWatched }}
      </button>
    </div>

    <form v-else class="entry-panel__form" novalidate @submit.prevent="submit">
      <label v-if="formMode === 'edit'" class="entry-panel__field" for="entry-status">
        <span class="entry-panel__label">{{ de.entry.statusLabel }}</span>
        <select id="entry-status" v-model="status" class="entry-panel__input">
          <option v-for="option in STATUSES" :key="option" :value="option">
            {{ statusLabel[option] }}
          </option>
        </select>
      </label>
      <template v-if="status === 'WATCHED'">
        <label class="entry-panel__field" for="entry-watched-on">
          <span class="entry-panel__label">{{ de.entry.watchedOnLabel }}</span>
          <input
            id="entry-watched-on"
            v-model="watchedOn"
            class="entry-panel__input"
            type="date"
            :max="today"
            required
          />
        </label>
        <p v-if="formMode === 'new'" class="entry-panel__hint">{{ de.entry.watchedOnHint }}</p>
        <label class="entry-panel__field" for="entry-rating">
          <span class="entry-panel__label">{{ de.entry.ratingLabel }}</span>
          <select id="entry-rating" v-model="rating" class="entry-panel__input">
            <option :value="null">{{ de.entry.ratingNone }}</option>
            <option v-for="value in RATINGS" :key="value" :value="value">
              {{ formatRating(value) }}
            </option>
          </select>
        </label>
      </template>
      <label class="entry-panel__field" for="entry-tags">
        <span class="entry-panel__label">{{ de.entry.tagsLabel }}</span>
        <input
          id="entry-tags"
          v-model="tagsText"
          class="entry-panel__input"
          type="text"
          autocomplete="off"
          aria-describedby="entry-tags-hint"
          :aria-invalid="tagsError !== null"
        />
      </label>
      <p id="entry-tags-hint" class="entry-panel__hint">{{ tagsError ?? de.entry.tagsHint }}</p>
      <div class="entry-panel__buttons">
        <button type="submit" class="button button--primary" :disabled="busy || tagsError !== null">
          {{ formMode === 'edit' ? de.entry.saveChanges : de.entry.saveWatched }}
        </button>
        <button
          type="button"
          class="button button--ghost"
          :disabled="busy"
          @click="formMode = null"
        >
          {{ de.common.cancel }}
        </button>
      </div>
    </form>

    <p v-if="duplicate" class="notice" role="status">
      {{ de.entry.duplicate }}
      <RouterLink
        v-if="entry"
        :to="{ name: 'list', query: { tab: entry.status } }"
        class="entry-panel__open"
      >
        {{ de.entry.openEntry }}
      </RouterLink>
    </p>
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
    <p v-if="error && !confirmOpen" class="notice notice--error" role="alert">{{ error }}</p>

    <ConfirmDialog
      :open="confirmOpen"
      :title="de.entry.removeTitle"
      :text="de.entry.removeText(props.title)"
      :confirm-label="de.entry.removeConfirm"
      danger
      :busy="busy"
      :error="confirmOpen ? error : null"
      @confirm="remove"
      @cancel="confirmOpen = false"
    />
  </section>
</template>

<style scoped>
.entry-panel,
.entry-panel__state,
.entry-panel__form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.entry-panel__status {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  font-weight: 700;
  color: var(--color-brand-ink);
}

.entry-panel__when {
  display: flex;
  gap: 0.375rem;
  align-items: center;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.entry-panel__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.entry-panel__field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.entry-panel__label {
  font-weight: 600;
}

.entry-panel__hint {
  margin-top: -0.375rem;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.entry-panel__input {
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  font: inherit;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-field);
}

.entry-panel__input:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  border-color: var(--color-focus);
}

.entry-panel__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  padding: 0;
  list-style: none;
}

.entry-panel__open {
  margin-left: 0.25rem;
  font-weight: 700;
  color: var(--color-link);
}
</style>
