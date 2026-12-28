<script setup lang="ts">
import { useId } from 'vue'

import type { MovieSummary } from '@/api/types'
import MovieCard from '@/components/MovieCard.vue'
import { useReveal } from '@/composables/useReveal'
import { t } from '@/i18n'

const props = defineProps<{
  title: string
  movies: MovieSummary[] | null
  loading: boolean
  error: string | null
}>()

const emit = defineEmits<{ retry: [] }>()

const headingId = useId()
const { vReveal } = useReveal()
const PLACEHOLDERS = 6
</script>

<template>
  <section class="movie-row" :aria-labelledby="headingId">
    <h2 :id="headingId" class="section-title">{{ props.title }}</h2>
    <div v-if="props.error" class="notice notice--error movie-row__error" role="alert">
      <span>{{ props.error }}</span>
      <button type="button" class="button button--small" @click="emit('retry')">
        {{ t.common.retry }}
      </button>
    </div>
    <ul
      v-else-if="props.loading || props.movies === null"
      class="movie-row__track"
      aria-busy="true"
    >
      <li v-for="index in PLACEHOLDERS" :key="index" class="movie-row__item">
        <span class="skeleton movie-row__placeholder" />
      </li>
    </ul>
    <p v-else-if="props.movies.length === 0" class="notice">{{ t.home.listEmpty }}</p>
    <ul v-else class="movie-row__track">
      <li v-for="movie in props.movies" :key="movie.tmdbId" v-reveal class="movie-row__item">
        <MovieCard :movie="movie" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.movie-row__track {
  display: flex;
  gap: 1rem;
  padding: 0.5rem 1rem 1rem;
  margin: 0 -1rem;
  overflow-x: auto;
  list-style: none;
  scroll-snap-type: x proximity;
  scroll-padding-inline: 1rem;
  scrollbar-width: thin;
}

.movie-row__item {
  scroll-snap-align: start;
}

.movie-row__placeholder {
  display: block;
  width: 9rem;
  aspect-ratio: 2 / 3;
}

.movie-row__error {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
}
</style>
