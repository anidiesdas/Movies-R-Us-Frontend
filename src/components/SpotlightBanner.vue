<script setup lang="ts">
import { RouterLink } from 'vue-router'

import type { MovieSummary } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { de } from '@/i18n/de'

const props = defineProps<{ movie: MovieSummary }>()

const images = useBrokenImages()
</script>

<template>
  <article class="spotlight-banner">
    <img
      v-if="props.movie.backdropUrl && !images.isBroken(props.movie.backdropUrl)"
      class="spotlight-banner__backdrop"
      :src="props.movie.backdropUrl"
      alt=""
      @error="images.markBroken(props.movie.backdropUrl)"
    />
    <div class="spotlight-banner__content">
      <p class="spotlight-banner__label">
        <AppIcon name="sparkle" :size="16" />
        {{ de.home.spotlight }}
      </p>
      <h2 class="spotlight-banner__title">{{ props.movie.title }}</h2>
      <p v-if="props.movie.overview" class="spotlight-banner__overview">
        {{ props.movie.overview }}
      </p>
      <RouterLink
        class="button button--accent spotlight-banner__action"
        :to="{ name: 'movie', params: { tmdbId: props.movie.tmdbId } }"
      >
        <AppIcon name="play" :size="18" />
        {{ de.home.toDetails }}
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.spotlight-banner {
  position: relative;
  display: flex;
  align-items: flex-end;
  min-height: 18rem;
  overflow: hidden;
  color: var(--color-on-stage);
  background-color: var(--color-stage);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-lift);
}

.spotlight-banner__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.spotlight-banner__content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  align-items: flex-start;
  width: 100%;
  padding: 3rem 1.25rem 1.25rem;
  background: linear-gradient(to top, var(--color-scrim) 55%, var(--color-scrim-soft));
}

.spotlight-banner__label {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--color-accent);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.spotlight-banner__title {
  font-size: clamp(1.5rem, 4vw, 2.5rem);
}

.spotlight-banner__overview {
  display: -webkit-box;
  max-width: 40rem;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.spotlight-banner__action {
  margin-top: 0.25rem;
}

@media (width >= 48rem) {
  .spotlight-banner {
    min-height: 24rem;
  }

  .spotlight-banner__content {
    padding: 4rem 2rem 2rem;
  }
}
</style>
