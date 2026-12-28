<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import type { MovieSummary } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import { t } from '@/i18n'

const props = withDefaults(defineProps<{ movie: MovieSummary; size?: 'normal' | 'large' }>(), {
  size: 'normal',
})

/** Lädt das Poster nicht, erscheint der Platzhalter statt eines kaputten Bildes */
const failed = ref(false)
watch(
  () => props.movie.posterUrl,
  () => (failed.value = false),
)
</script>

<template>
  <RouterLink
    class="movie-card"
    :class="`movie-card--${props.size}`"
    :to="{ name: 'movie', params: { tmdbId: props.movie.tmdbId } }"
  >
    <span class="movie-card__frame">
      <img
        v-if="props.movie.posterUrl && !failed"
        class="movie-card__poster"
        :src="props.movie.posterUrl"
        :alt="t.movie.posterAlt(props.movie.title)"
        loading="lazy"
        decoding="async"
        @error="failed = true"
      />
      <span v-else class="movie-card__poster movie-card__poster--missing">
        <AppIcon name="film" :size="32" />
        <span>{{ t.movie.noPoster }}</span>
      </span>
      <span v-if="props.movie.voteAverage" class="movie-card__rating">
        <AppIcon name="star" :size="14" />
        {{ props.movie.voteAverage.toFixed(1).replace('.', ',') }}
      </span>
    </span>
    <span class="movie-card__title">{{ props.movie.title }}</span>
    <span v-if="props.movie.year" class="movie-card__year">{{ props.movie.year }}</span>
  </RouterLink>
</template>

<style scoped>
.movie-card {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 9rem;
  color: var(--color-text);
  text-decoration: none;
}

.movie-card--large {
  width: 11.5rem;
}

.movie-card__frame {
  position: relative;
  display: block;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-poster);
  box-shadow: var(--shadow-card);
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.movie-card:hover .movie-card__frame,
.movie-card:focus-visible .movie-card__frame {
  box-shadow: var(--shadow-lift);
  transform: translateY(-4px) rotate(-1deg);
}

/* Weniger Bewegung: der Schatten zeigt den Fokus, das Poster bleibt liegen */
@media (prefers-reduced-motion: reduce) {
  .movie-card:hover .movie-card__frame,
  .movie-card:focus-visible .movie-card__frame {
    transform: none;
  }
}

.movie-card__poster {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.movie-card__poster--missing {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  text-align: center;
}

.movie-card__rating {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  display: inline-flex;
  gap: 0.25rem;
  align-items: center;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
}

.movie-card__title {
  display: -webkit-box;
  margin-top: 0.375rem;
  overflow: hidden;
  -webkit-line-clamp: 2;
  font-weight: 600;
  line-height: 1.25;
  -webkit-box-orient: vertical;
}

.movie-card__year {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}
</style>
