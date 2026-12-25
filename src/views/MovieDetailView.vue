<script setup lang="ts">
import { computed, onMounted, ref, watch, watchEffect } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import CastList from '@/components/CastList.vue'
import EntryPanel from '@/components/EntryPanel.vue'
import MovieRow from '@/components/MovieRow.vue'
import ProviderList from '@/components/ProviderList.vue'
import TrailerPlayer from '@/components/TrailerPlayer.vue'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { formatRuntime } from '@/composables/useFormat'
import { usePosterColors } from '@/composables/usePosterColors'
import { de } from '@/i18n/de'
import { useAuthStore } from '@/stores/auth'
import { useCatalogStore } from '@/stores/catalog'
import { useGroupsStore } from '@/stores/groups'

const props = defineProps<{ tmdbId: number }>()

const auth = useAuthStore()
const catalog = useCatalogStore()
const groups = useGroupsStore()
const router = useRouter()
const route = useRoute()

const root = ref<HTMLElement | null>(null)
const country = ref(auth.user?.country ?? 'DE')
const groupChoice = ref<number | null>(null)
const groupMessage = ref<string | null>(null)
const groupError = ref<string | null>(null)

const entry = computed(() => catalog.movie(props.tmdbId))
const movie = computed(() => entry.value.data)
const providers = computed(() => catalog.providersFor(props.tmdbId, country.value))
const collection = computed(() =>
  movie.value?.collection ? catalog.collection(movie.value.collection.id) : null,
)
const otherParts = computed(
  () => collection.value?.data?.parts.filter((part) => part.tmdbId !== props.tmdbId) ?? null,
)
const adminGroups = computed(() => groups.groups.filter((group) => group.myRole === 'ADMIN'))
const posterUrl = computed(() => movie.value?.posterUrl ?? null)
const palette = usePosterColors(posterUrl)

/** Posterfarben als CSS-Variablen; Farbwerte kommen aus dem Bild, nicht aus dem Code */
watchEffect(() => {
  const element = root.value
  if (!element) {
    return
  }
  const colors = palette.value
  const properties: [string, string | undefined][] = [
    ['--poster-background', colors?.background],
    ['--poster-accent', colors?.accent],
    ['--poster-text', colors?.text],
  ]
  properties.forEach(([name, value]) => {
    if (value) {
      element.style.setProperty(name, value)
    } else {
      element.style.removeProperty(name)
    }
  })
})

watch(
  () => props.tmdbId,
  (id) => {
    groupMessage.value = null
    groupError.value = null
    void catalog.loadMovie(id)
  },
  { immediate: true },
)
watch(
  [() => props.tmdbId, country, () => movie.value !== null],
  ([id, code, loaded]) => {
    if (loaded) {
      void catalog.loadProviders(id, code)
    }
  },
  { immediate: true },
)
watch(
  () => movie.value?.collection?.id,
  (id) => {
    if (id !== undefined) {
      void catalog.loadCollection(id)
    }
  },
  { immediate: true },
)

/** Bilder, die nicht geladen werden konnten, werden ausgeblendet */
const images = useBrokenImages()

watch(
  adminGroups,
  (list) => {
    if (groupChoice.value === null || !list.some((group) => group.id === groupChoice.value)) {
      groupChoice.value = list[0]?.id ?? null
    }
  },
  { immediate: true },
)

onMounted(() => {
  if (auth.isAuthenticated && !groups.loaded) {
    void groups.loadGroups()
  }
})

/**
 * Zurück innerhalb der App; wer über einen geteilten Link kam, landet auf der Startseite
 * statt die App zu verlassen. Vue Router merkt sich die vorige Seite in `history.state.back`.
 */
function goBack(): void {
  if (router.options.history.state.back) {
    router.back()
  } else {
    void router.push({ name: 'home' })
  }
}

async function addToGroup(): Promise<void> {
  if (groupChoice.value === null) {
    return
  }
  groupMessage.value = null
  groupError.value = null
  try {
    await groups.addMovieTo(groupChoice.value, props.tmdbId)
    groupMessage.value = de.group.added
  } catch (error) {
    groupError.value = error instanceof Error ? error.message : de.common.unknownError
  }
}
</script>

<template>
  <article ref="root" class="movie-detail-view">
    <button type="button" class="button button--ghost movie-detail-view__back" @click="goBack">
      <AppIcon name="back" :size="18" />
      {{ de.common.back }}
    </button>

    <p v-if="entry.error" class="notice notice--error" role="alert">
      {{ entry.status === 404 ? de.movie.notFound : entry.error }}
    </p>
    <div v-else-if="!movie" class="movie-detail-view__loading" aria-busy="true">
      <span class="skeleton movie-detail-view__skeleton" />
    </div>

    <template v-else>
      <header class="movie-detail-view__hero">
        <img
          v-if="!images.isBroken(movie.backdropUrl)"
          class="movie-detail-view__backdrop"
          :src="movie.backdropUrl ?? undefined"
          alt=""
          @error="images.markBroken(movie.backdropUrl)"
        />
        <div class="movie-detail-view__hero-content">
          <img
            v-if="!images.isBroken(movie.posterUrl)"
            class="movie-detail-view__poster"
            :src="movie.posterUrl ?? undefined"
            :alt="de.movie.posterAlt(movie.title)"
            @error="images.markBroken(movie.posterUrl)"
          />
          <div class="movie-detail-view__heading">
            <ul class="movie-detail-view__genres">
              <li v-for="genre in movie.genres" :key="genre.id" class="movie-detail-view__genre">
                {{ genre.name }}
              </li>
            </ul>
            <h1 class="movie-detail-view__title">{{ movie.title }}</h1>
            <p
              v-if="movie.originalTitle && movie.originalTitle !== movie.title"
              class="movie-detail-view__original"
            >
              {{ de.movie.originalTitle(movie.originalTitle) }}
            </p>
            <p v-if="movie.tagline" class="movie-detail-view__tagline">„{{ movie.tagline }}“</p>
            <ul class="movie-detail-view__facts">
              <li v-if="movie.voteAverage" class="chip chip--accent">
                <AppIcon name="star" :size="14" />
                <span class="visually-hidden">{{ de.movie.voteAverage }}:</span>
                {{ de.common.rating(movie.voteAverage) }}
              </li>
              <li v-if="movie.year" class="chip">{{ movie.year }}</li>
              <li v-if="movie.runtime" class="chip">
                <AppIcon name="clock" :size="14" />
                {{ formatRuntime(movie.runtime) }}
              </li>
              <li v-if="movie.ageRating" class="chip">{{ de.movie.ageRating(movie.ageRating) }}</li>
            </ul>
            <p v-if="movie.directors.length > 0" class="movie-detail-view__directors">
              {{ de.movie.directedBy }}:
              {{ movie.directors.map((person) => person.name).join(', ') }}
            </p>
          </div>
        </div>
      </header>

      <p v-if="movie.stale" class="notice" role="status">{{ de.movie.stale }}</p>

      <div class="movie-detail-view__body">
        <div class="movie-detail-view__main">
          <section>
            <h2 class="section-title">{{ de.movie.overview }}</h2>
            <p class="movie-detail-view__overview">{{ movie.overview ?? de.movie.noOverview }}</p>
          </section>
          <TrailerPlayer :videos="movie.videos" :preview-url="movie.backdropUrl" />
          <CastList :people="movie.cast" />
        </div>

        <aside class="movie-detail-view__side">
          <div class="card">
            <ProviderList
              v-model:country="country"
              :providers="providers.data"
              :loading="providers.loading"
              :error="providers.error"
              :my-services="auth.user?.streamingServices ?? []"
            />
          </div>

          <EntryPanel
            v-if="auth.isAuthenticated"
            :tmdb-id="props.tmdbId"
            :title="movie?.title ?? ''"
          />

          <section v-if="!auth.isAuthenticated" class="card movie-detail-view__guest">
            <h2 class="section-title">{{ de.movie.guestTitle }}</h2>
            <p>{{ de.movie.guestText }}</p>
            <RouterLink
              :to="{ name: 'login', query: { redirect: route.fullPath } }"
              class="button button--primary"
            >
              {{ de.nav.login }}
            </RouterLink>
          </section>

          <form
            v-if="auth.isAuthenticated && adminGroups.length > 0"
            class="card movie-detail-view__group"
            @submit.prevent="addToGroup"
          >
            <h2 class="section-title">{{ de.movie.addToGroup }}</h2>
            <label class="movie-detail-view__select-label" for="movie-detail-group">
              <span class="visually-hidden">{{ de.nav.groups }}</span>
              <select
                id="movie-detail-group"
                v-model="groupChoice"
                class="movie-detail-view__select"
              >
                <option v-for="group in adminGroups" :key="group.id" :value="group.id">
                  {{ group.name }}
                </option>
              </select>
            </label>
            <button type="submit" class="button button--primary" :disabled="groupChoice === null">
              <AppIcon name="plus" :size="18" />
              {{ de.group.addMovie }}
            </button>
            <p v-if="groupMessage" class="notice" role="status">{{ groupMessage }}</p>
            <p v-if="groupError" class="notice notice--error" role="alert">{{ groupError }}</p>
          </form>
        </aside>
      </div>

      <section v-if="movie.collection" class="movie-detail-view__collection">
        <MovieRow
          :title="`${de.movie.collection}: ${movie.collection.name}`"
          :movies="otherParts"
          :loading="collection?.loading ?? false"
          :error="collection?.error ?? null"
          @retry="catalog.loadCollection(movie.collection.id)"
        />
      </section>
    </template>
  </article>
</template>

<style scoped>
.movie-detail-view__select-label {
  display: contents;
}

.movie-detail-view {
  --poster-background: var(--color-stage);
  --poster-accent: var(--color-accent);
  --poster-text: var(--color-on-stage);

  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.movie-detail-view__back {
  align-self: flex-start;
  padding-left: 0.5rem;
}

.movie-detail-view__skeleton {
  display: block;
  height: 24rem;
  border-radius: var(--radius-card);
}

.movie-detail-view__hero {
  position: relative;
  overflow: hidden;
  color: var(--poster-text);
  background-color: var(--poster-background);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-lift);
  transition: background-color 400ms ease;
}

.movie-detail-view__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 35%;
  mask-image: linear-gradient(to bottom, var(--color-stage) 30%, transparent);
}

.movie-detail-view__hero-content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  align-items: center;
  padding: 2rem 1.25rem;
}

.movie-detail-view__poster {
  width: min(13rem, 60%);
  border-radius: var(--radius-poster);
  box-shadow: var(--shadow-poster);
  transform: rotate(-2deg);
}

.movie-detail-view__heading {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
}

.movie-detail-view__genres {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  list-style: none;
}

.movie-detail-view__genre {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  padding: 0.25rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--poster-text);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  background-color: var(--color-glass);
  border-radius: var(--radius-button);
}

/* Punkt in der Akzentfarbe des Posters; Text bleibt in der lesbaren Posterschrift */
.movie-detail-view__genre::before {
  width: 0.5rem;
  height: 0.5rem;
  content: '';
  background-color: var(--poster-accent);
  border-radius: 50%;
}

.movie-detail-view__title {
  font-size: clamp(1.75rem, 5vw, 3rem);
}

.movie-detail-view__original {
  opacity: 80%;
}

.movie-detail-view__tagline {
  font-size: 1.125rem;
  font-style: italic;
}

.movie-detail-view__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
}

.movie-detail-view__directors {
  opacity: 90%;
}

.movie-detail-view__body {
  display: grid;
  gap: 1.75rem;
}

.movie-detail-view__main {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  min-width: 0;
}

.movie-detail-view__overview {
  max-width: 44rem;
  font-size: 1.0625rem;
  line-height: 1.6;
}

.movie-detail-view__side {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.movie-detail-view__group,
.movie-detail-view__guest {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.movie-detail-view__select {
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  font: inherit;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-field);
}

@media (width >= 48rem) {
  .movie-detail-view__hero-content {
    flex-direction: row;
    align-items: flex-end;
    padding: 3rem 2.5rem 2.5rem;
  }

  .movie-detail-view__poster {
    width: 15rem;
  }
}

@media (width >= 64rem) {
  .movie-detail-view__body {
    grid-template-columns: minmax(0, 1fr) 22rem;
  }
}
</style>
