<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { ApiError } from '@/api/errors'
import AppIcon from '@/components/AppIcon.vue'
import { formatDateTime, toDateTimeLocal } from '@/composables/useFormat'
import { de } from '@/i18n/de'
import { type EntryChanges, useEntriesStore } from '@/stores/entries'

const props = defineProps<{ tmdbId: number }>()

const entries = useEntriesStore()

/** Halbe Sterne von 0,5 bis 5 wie im Backend */
const RATINGS = Array.from({ length: 10 }, (_, index) => (index + 1) / 2)

const entry = computed(() => entries.byMovie(props.tmdbId))
const busy = ref(false)
const error = ref<string | null>(null)
const duplicate = ref(false)
const formOpen = ref(false)
const watchedAt = ref('')
const rating = ref<number | null>(null)
const now = ref(toDateTimeLocal(new Date()))

watch(
  () => props.tmdbId,
  (id) => {
    formOpen.value = false
    duplicate.value = false
    error.value = null
    entries.loadForMovie(id).catch((caught: unknown) => {
      error.value = caught instanceof Error ? caught.message : de.common.unknownError
    })
  },
  { immediate: true },
)

function openForm(): void {
  now.value = toDateTimeLocal(new Date())
  watchedAt.value = now.value
  rating.value = null
  formOpen.value = true
}

async function save(changes: EntryChanges): Promise<void> {
  if (busy.value) {
    return
  }
  busy.value = true
  error.value = null
  duplicate.value = false
  try {
    const current = entry.value
    await (current ? entries.update(current, changes) : entries.add(props.tmdbId, changes))
    formOpen.value = false
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 409) {
      // Schon in der Liste (anderes Gerät) oder inzwischen geändert: neu laden und anbieten
      duplicate.value = true
      await entries.loadForMovie(props.tmdbId).catch(() => undefined)
    } else {
      error.value = caught instanceof Error ? caught.message : de.common.unknownError
    }
  } finally {
    busy.value = false
  }
}

function addToWatchlist(): void {
  void save({ status: 'WATCHLIST' })
}

function saveWatched(): void {
  const when = watchedAt.value ? new Date(watchedAt.value).toISOString() : null
  void save({ status: 'WATCHED', watchedAt: when, rating: rating.value })
}

async function remove(): Promise<void> {
  const current = entry.value
  if (!current || busy.value) {
    return
  }
  busy.value = true
  error.value = null
  try {
    await entries.remove(current)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : de.common.unknownError
  } finally {
    busy.value = false
  }
}

function formatRating(value: number): string {
  return de.entry.rate(value)
}
</script>

<template>
  <section class="card entry-panel">
    <h2 class="section-title">{{ de.entry.title }}</h2>

    <div v-if="entry && !formOpen" class="entry-panel__state">
      <p class="entry-panel__status">
        <AppIcon :name="entry.status === 'WATCHLIST' ? 'bookmark' : 'check'" :size="18" />
        {{
          entry.status === 'WATCHED'
            ? de.entry.watched
            : entry.status === 'WATCHLIST'
              ? de.entry.onWatchlist
              : de.entry.dropped
        }}
      </p>
      <p class="entry-panel__when">
        <time v-if="entry.watchedAt" :datetime="entry.watchedAt">
          {{ de.tracker.watchedAt(formatDateTime(entry.watchedAt)) }}
        </time>
        <time v-else :datetime="entry.createdAt">
          {{ de.tracker.savedAt(formatDateTime(entry.createdAt)) }}
        </time>
      </p>
      <p v-if="entry.rating !== null" class="entry-panel__when">
        <AppIcon name="star" :size="16" />
        {{ de.tracker.stars(entry.rating) }}
      </p>
      <div class="entry-panel__buttons">
        <button
          v-if="entry.status !== 'WATCHED'"
          type="button"
          class="button button--primary"
          :disabled="busy"
          @click="openForm"
        >
          <AppIcon name="check" :size="18" />
          {{ de.entry.markWatched }}
        </button>
        <button type="button" class="button" :disabled="busy" @click="remove">
          <AppIcon name="trash" :size="18" />
          {{ de.entry.remove }}
        </button>
      </div>
    </div>

    <div v-else-if="!formOpen" class="entry-panel__buttons">
      <button type="button" class="button" :disabled="busy" @click="addToWatchlist">
        <AppIcon name="bookmark" :size="18" />
        {{ de.entry.addWatchlist }}
      </button>
      <button type="button" class="button button--primary" :disabled="busy" @click="openForm">
        <AppIcon name="check" :size="18" />
        {{ de.entry.addWatched }}
      </button>
    </div>

    <form v-else class="entry-panel__form" @submit.prevent="saveWatched">
      <label class="entry-panel__field" for="entry-watched-at">
        <span class="entry-panel__label">{{ de.entry.watchedAtLabel }}</span>
        <input
          id="entry-watched-at"
          v-model="watchedAt"
          class="entry-panel__input"
          type="datetime-local"
          :max="now"
          required
        />
      </label>
      <p class="entry-panel__hint">{{ de.entry.watchedAtHint }}</p>
      <label class="entry-panel__field" for="entry-rating">
        <span class="entry-panel__label">{{ de.entry.ratingLabel }}</span>
        <select id="entry-rating" v-model="rating" class="entry-panel__input">
          <option :value="null">{{ de.entry.ratingNone }}</option>
          <option v-for="value in RATINGS" :key="value" :value="value">
            {{ formatRating(value) }}
          </option>
        </select>
      </label>
      <div class="entry-panel__buttons">
        <button type="submit" class="button button--primary" :disabled="busy">
          {{ de.entry.saveWatched }}
        </button>
        <button
          type="button"
          class="button button--ghost"
          :disabled="busy"
          @click="formOpen = false"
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
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>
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

.entry-panel__open {
  margin-left: 0.25rem;
  font-weight: 700;
  color: var(--color-link);
}
</style>
