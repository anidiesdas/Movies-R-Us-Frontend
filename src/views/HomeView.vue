<script setup lang="ts">
import { computed, onMounted, ref, useId, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink } from 'vue-router'

import type { MovieListType } from '@/api/types'
import logoIcon from '@/assets/brand/logo-icon-tight.webp'
import AppIcon from '@/components/AppIcon.vue'
import EmptyState from '@/components/EmptyState.vue'
import MovieCard from '@/components/MovieCard.vue'
import MovieRow from '@/components/MovieRow.vue'
import PersonCard from '@/components/PersonCard.vue'
import SearchScopeTabs from '@/components/SearchScopeTabs.vue'
import SpotlightBanner from '@/components/SpotlightBanner.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { atName } from '@/composables/useUsername'
import { t } from '@/i18n'
import type { PageTarget } from '@/router/sitemap'
import { useAuthStore } from '@/stores/auth'
import { useAvatarStore } from '@/stores/avatar'
import { MIN_QUERY_LENGTH, useCatalogStore } from '@/stores/catalog'
import { SEARCH_SCOPES, type SearchScope, useSearchStore } from '@/stores/search'

const auth = useAuthStore()
const avatar = useAvatarStore()
const people = useSearchStore()
const searchId = useId()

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

/** Gesucht wird im Feld der Kopfzeile (`AppHeader`); die Startseite zeigt die Treffer */
const { input } = storeToRefs(people)
const debounced = useDebouncedRef(catalog.searchQuery)

watch(input, (value) => {
  debounced.value = value
})
watch(input, (value) => {
  // Wer mit @ beginnt, sucht eine Person dieser App
  if (auth.user && value.trimStart().startsWith('@')) {
    people.scope = 'users'
  }
})
/** Ob der Reiter für diese Eingabe selbst gewählt wurde; dann wechselt die Suche nicht von allein */
const scopeChosen = ref(false)

watch(debounced, (value) => {
  scopeChosen.value = false
  void catalog.search(value)
  void people.search(value)
})

/** Nutzer findet nur, wer angemeldet ist; so kann niemand alle Nutzernamen abgreifen */
const scopes = computed<readonly SearchScope[]>(() =>
  auth.user ? SEARCH_SCOPES : SEARCH_SCOPES.filter((scope) => scope !== 'users'),
)
const scope = computed<SearchScope>({
  get: () => (scopes.value.includes(people.scope) ? people.scope : 'movies'),
  set: (value) => {
    scopeChosen.value = true
    people.scope = value
  },
})
const counts = computed<Record<SearchScope, number | null>>(() => ({
  movies: catalog.searchLoading && catalog.searchResults.length === 0 ? null : catalog.searchTotal,
  people: people.peopleLoading && people.people.length === 0 ? null : people.peopleTotal,
  users: people.usersLoading ? null : people.users.length,
}))
/**
 * Findet der aktuelle Reiter nichts, ein anderer aber schon, springt die Suche dorthin. So findet
 * „nora“ Nutzer auch ohne @ und ohne Klick auf den Reiter.
 */
watch(counts, (current) => {
  const values = scopes.value.map((item) => current[item])
  if (scopeChosen.value || values.includes(null) || current[scope.value] !== 0) {
    return
  }
  const found = scopes.value.find((item) => (current[item] ?? 0) > 0)
  if (found) {
    people.scope = found
  }
})

const hasMorePeople = computed(() => people.people.length < people.peopleTotal)

const searching = computed(() => input.value.trim().length >= MIN_QUERY_LENGTH)
const spotlight = computed(() => catalog.list('trending').data?.find((movie) => movie.backdropUrl))
const hasMore = computed(() => catalog.searchResults.length < catalog.searchTotal)

function loadRows(): void {
  ROWS.forEach((type) => void catalog.loadList(type))
}

onMounted(() => {
  loadRows()
  // Wer auf einer anderen Seite in der Kopfzeile sucht, landet hier; dann gleich suchen
  if (input.value.trim() !== catalog.searchQuery) {
    debounced.value = input.value
  }
})
</script>

<template>
  <div class="home-view">
    <section class="home-view__hero">
      <span class="home-view__sparkle home-view__sparkle--big" aria-hidden="true" />
      <span class="home-view__sparkle home-view__sparkle--small" aria-hidden="true" />
      <img class="home-view__mascot" :src="logoIcon" alt="" />
      <h1 class="home-view__title">
        <span class="home-view__greeting">{{
          auth.user ? t.home.greeting(atName(auth.user.username)) : t.home.guestGreeting
        }}</span>
        {{ t.home.question }}
      </h1>
      <p v-if="!auth.user" class="home-view__guest">
        {{ t.home.guestHint }}
        <RouterLink :to="{ name: 'register' }" class="home-view__guest-link">
          {{ t.home.guestCta }}
        </RouterLink>
      </p>
    </section>

    <nav
      v-if="auth.user && !searching"
      class="home-view__modes"
      :aria-label="t.discoverModes.label"
    >
      <h2 class="section-title">{{ t.discoverModes.title }}</h2>
      <div class="home-view__mode-list">
        <RouterLink
          v-for="mode in DISCOVER_MODES"
          :key="mode.name"
          :to="{ name: mode.name }"
          class="home-view__mode"
        >
          <AppIcon :name="mode.icon" :size="26" />
          {{ t.pageLinks[mode.name] }}
        </RouterLink>
      </div>
    </nav>

    <section v-if="searching" class="home-view__results">
      <h2 class="section-title">{{ t.home.searchResults(input.trim()) }}</h2>
      <SearchScopeTabs v-model="scope" :scopes="scopes" :counts="counts" :id-prefix="searchId" />

      <div
        v-if="scope === 'movies'"
        :id="`${searchId}-panel-movies`"
        class="home-view__panel"
        role="tabpanel"
        :aria-labelledby="`${searchId}-tab-movies`"
        aria-live="polite"
      >
        <p v-if="catalog.searchError" class="notice notice--error" role="alert">
          {{ catalog.searchError }}
        </p>
        <EmptyState
          v-else-if="!catalog.searchLoading && catalog.searchResults.length === 0"
          :text="t.home.searchEmpty"
        />
        <ul class="home-view__grid">
          <li v-for="movie in catalog.searchResults" :key="movie.tmdbId">
            <MovieCard :movie="movie" />
          </li>
        </ul>
        <p v-if="catalog.searchLoading" class="home-view__loading">{{ t.common.loading }}</p>
        <button
          v-else-if="hasMore"
          type="button"
          class="button home-view__more"
          @click="catalog.loadMoreResults()"
        >
          {{ t.home.searchMore }}
        </button>
      </div>

      <div
        v-else-if="scope === 'people'"
        :id="`${searchId}-panel-people`"
        class="home-view__panel"
        role="tabpanel"
        :aria-labelledby="`${searchId}-tab-people`"
        aria-live="polite"
      >
        <p v-if="people.peopleError" class="notice notice--error" role="alert">
          {{ people.peopleError }}
        </p>
        <EmptyState
          v-else-if="!people.peopleLoading && people.people.length === 0"
          :text="t.search.peopleEmpty"
        />
        <ul class="home-view__people">
          <li v-for="person in people.people" :key="person.tmdbId">
            <PersonCard :person="person" />
          </li>
        </ul>
        <p v-if="people.peopleLoading" class="home-view__loading">{{ t.common.loading }}</p>
        <button
          v-else-if="hasMorePeople"
          type="button"
          class="button home-view__more"
          @click="people.loadMorePeople()"
        >
          {{ t.home.searchMore }}
        </button>
      </div>

      <div
        v-else
        :id="`${searchId}-panel-users`"
        class="home-view__panel"
        role="tabpanel"
        :aria-labelledby="`${searchId}-tab-users`"
        aria-live="polite"
      >
        <p class="home-view__hint">{{ t.search.usersHint }}</p>
        <p v-if="people.usersError" class="notice notice--error" role="alert">
          {{ people.usersError }}
        </p>
        <EmptyState
          v-else-if="!people.usersLoading && people.users.length === 0"
          :text="t.search.usersEmpty"
        />
        <ul v-if="people.users.length > 0" class="home-view__users">
          <li v-for="user in people.users" :key="user.id">
            <RouterLink
              :to="{ name: 'user-profile', params: { username: user.username } }"
              class="home-view__user"
            >
              <UserAvatar
                :name="user.username"
                :parts="user.id === auth.user?.id ? avatar.parts : null"
                :skin-tone="avatar.skinTone"
                :hair-color="avatar.hairColor"
                :eye-color="avatar.eyeColor"
                :face="avatar.face"
              />
              <span class="home-view__username">{{ atName(user.username) }}</span>
              <span v-if="user.id === auth.user?.id" class="home-view__you">{{
                t.search.you
              }}</span>
            </RouterLink>
          </li>
        </ul>
        <p v-if="people.usersLoading" class="home-view__loading">{{ t.common.loading }}</p>
      </div>
    </section>

    <template v-else>
      <SpotlightBanner v-if="spotlight" :movie="spotlight" />
      <MovieRow
        v-for="type in ROWS"
        :key="type"
        :title="t.home.lists[type]"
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

.home-view__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 1.25rem 1rem;
  justify-items: center;
  list-style: none;
}

.home-view__results {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.home-view__panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.home-view__people {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
  gap: 0.75rem;
  list-style: none;
}

.home-view__users {
  display: flex;
  flex-direction: column;
  max-width: 32rem;
  list-style: none;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
}

.home-view__user {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  min-height: 3.5rem;
  padding: 0.625rem 1rem;
  color: var(--color-text);
  text-decoration: none;
}

li + li > .home-view__user {
  border-top: 1px solid var(--color-border);
}

.home-view__username {
  min-width: 0;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.home-view__user:hover .home-view__username {
  text-decoration: underline;
}

.home-view__you {
  padding: 0.125rem 0.625rem;
  margin-left: auto;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
}

.home-view__hint {
  font-size: 0.875rem;
  color: var(--color-text-muted);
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
  background-color: var(--color-surface-raised);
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
