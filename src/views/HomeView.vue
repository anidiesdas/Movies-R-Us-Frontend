<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import type { MovieListType } from '@/api/types'
import logoIcon from '@/assets/brand/logo-icon-tight.webp'
import AppIcon from '@/components/AppIcon.vue'
import EmptyState from '@/components/EmptyState.vue'
import MovieCard from '@/components/MovieCard.vue'
import MovieRow from '@/components/MovieRow.vue'
import SearchField from '@/components/SearchField.vue'
import SpotlightBanner from '@/components/SpotlightBanner.vue'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { atName } from '@/composables/useUsername'
import { de } from '@/i18n/de'
import type { PageTarget } from '@/router/sitemap'
import { useAuthStore } from '@/stores/auth'
import { MIN_QUERY_LENGTH, useCatalogStore } from '@/stores/catalog'

const auth = useAuthStore()

/** Weitere Wege zum nächsten Film (Gerüst, siehe Seitenplan) */
const DISCOVER_MODES: PageTarget[] = [
  { name: 'discover', icon: 'swap' },
  { name: 'trailers', icon: 'play' },
  { name: 'duel', icon: 'star' },
  { name: 'scan', icon: 'camera' },
]
const catalog = useCatalogStore()

/** Reihen der Startseite; „trending“ liefert zusätzlich den Film im Rampenlicht */
const ROWS: MovieListType[] = ['trending', 'now-playing', 'upcoming', 'top-rated']

const input = ref(catalog.searchQuery)
const debounced = useDebouncedRef(catalog.searchQuery)

watch(input, (value) => {
  debounced.value = value
})
watch(debounced, (value) => {
  void catalog.search(value)
})

const searching = computed(() => input.value.trim().length >= MIN_QUERY_LENGTH)
const spotlight = computed(() => catalog.list('trending').data?.find((movie) => movie.backdropUrl))
const hasMore = computed(() => catalog.searchResults.length < catalog.searchTotal)

function loadRows(): void {
  ROWS.forEach((type) => void catalog.loadList(type))
}

onMounted(loadRows)
</script>

<template>
  <div class="home-view">
    <section class="home-view__hero">
      <span class="home-view__sparkle home-view__sparkle--big" aria-hidden="true" />
      <span class="home-view__sparkle home-view__sparkle--small" aria-hidden="true" />
      <img class="home-view__mascot" :src="logoIcon" alt="" />
      <h1 class="home-view__title">
        <span class="home-view__greeting">{{
          auth.user ? de.home.greeting(atName(auth.user.username)) : de.home.guestGreeting
        }}</span>
        {{ de.home.question }}
      </h1>
      <p v-if="!auth.user" class="home-view__guest">
        {{ de.home.guestHint }}
        <RouterLink :to="{ name: 'register' }" class="home-view__guest-link">
          {{ de.home.guestCta }}
        </RouterLink>
      </p>
      <SearchField
        v-model="input"
        class="home-view__search"
        :label="de.home.searchLabel"
        :placeholder="de.home.searchPlaceholder"
      />
    </section>

    <nav v-if="auth.user" class="home-view__modes" :aria-label="de.discoverModes.label">
      <h2 class="section-title">{{ de.discoverModes.title }}</h2>
      <div class="home-view__mode-list">
        <RouterLink
          v-for="mode in DISCOVER_MODES"
          :key="mode.name"
          :to="{ name: mode.name }"
          class="home-view__mode"
        >
          <AppIcon :name="mode.icon" :size="26" />
          {{ de.pageLinks[mode.name] }}
        </RouterLink>
      </div>
    </nav>

    <section v-if="searching" class="home-view__results" aria-live="polite">
      <h2 class="section-title">{{ de.home.searchResults(input.trim()) }}</h2>
      <p v-if="catalog.searchError" class="notice notice--error" role="alert">
        {{ catalog.searchError }}
      </p>
      <EmptyState
        v-else-if="!catalog.searchLoading && catalog.searchResults.length === 0"
        :text="de.home.searchEmpty"
      />
      <ul class="home-view__grid">
        <li v-for="movie in catalog.searchResults" :key="movie.tmdbId">
          <MovieCard :movie="movie" />
        </li>
      </ul>
      <p v-if="catalog.searchLoading" class="home-view__loading">{{ de.common.loading }}</p>
      <button
        v-else-if="hasMore"
        type="button"
        class="button home-view__more"
        @click="catalog.loadMoreResults()"
      >
        {{ de.home.searchMore }}
      </button>
    </section>

    <template v-else>
      <SpotlightBanner v-if="spotlight" :movie="spotlight" />
      <MovieRow
        v-for="type in ROWS"
        :key="type"
        :title="de.home.lists[type]"
        :movies="catalog.list(type).data"
        :loading="catalog.list(type).loading"
        :error="catalog.list(type).error"
        @retry="catalog.loadList(type)"
      />
    </template>
  </div>
</template>

<style scoped>
.home-view {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.home-view__hero {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1rem 0 0.5rem;
}

.home-view__sparkle {
  position: absolute;
  background-color: var(--color-accent);
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
  animation: home-sparkle 3.2s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .home-view__sparkle {
    animation: none;
  }
}

.home-view__sparkle--big {
  top: 1.5rem;
  right: 1.75rem;
  width: 2.25rem;
  height: 2.25rem;
}

.home-view__sparkle--small {
  top: 4rem;
  right: 1.25rem;
  width: 1.125rem;
  height: 1.125rem;
  animation-delay: 1.1s;
}

@keyframes home-sparkle {
  0%,
  100% {
    opacity: 100%;
    transform: scale(1) rotate(0);
  }

  50% {
    opacity: 60%;
    transform: scale(0.7) rotate(20deg);
  }
}

.home-view__mascot {
  display: none;
}

.home-view__title {
  position: relative;
  max-width: 34rem;
  font-size: clamp(1.625rem, 5vw, 2.75rem);
}

.home-view__greeting {
  display: block;
  margin-bottom: 0.375rem;
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-brand-ink);
}

.home-view__guest {
  position: relative;
  max-width: 34rem;
  color: var(--color-text-muted);
}

.home-view__guest-link {
  font-weight: 700;
}

.home-view__search {
  position: relative;
  max-width: 38rem;
}

.home-view__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 1.25rem 1rem;
  justify-items: center;
  list-style: none;
}

.home-view__loading {
  margin-top: 1rem;
  color: var(--color-text-muted);
  text-align: center;
}

.home-view__more {
  display: flex;
  margin: 1.25rem auto 0;
}

@media (width >= 48rem) {
  .home-view__hero {
    padding: 2rem 0 1rem;
  }
}

/* Am Desktop steht der Wolf rechts auf dem Seitenhintergrund, auf dem Handy nicht */
@media (width >= 64rem) {
  .home-view__hero {
    padding-right: 16rem;
  }

  .home-view__mascot {
    position: absolute;
    right: 3rem;
    bottom: 0;
    display: block;
    width: 12rem;
  }
}

.home-view__modes {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.home-view__mode-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 0.75rem;
}

.home-view__mode {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
  min-height: 5.5rem;
  padding: 1rem;
  font-weight: 700;
  color: var(--color-text);
  text-decoration: none;
  background-color: var(--color-surface-muted);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-card);
}

.home-view__mode:hover {
  border-color: var(--color-primary);
}

.home-view__mode:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}
</style>
