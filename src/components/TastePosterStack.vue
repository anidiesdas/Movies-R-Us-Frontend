<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { useBrokenImages } from '@/composables/useBrokenImages'
import { t } from '@/i18n'

/** Film im Stapel: höchstens drei, der erste liegt vorne */
export interface StackMovie {
  tmdbId: number
  title: string
  posterUrl: string | null
}

const props = defineProps<{ movies: StackMovie[] }>()

const images = useBrokenImages()
</script>

<template>
  <ul v-if="props.movies.length > 0" class="taste-poster-stack" :aria-label="t.taste.posters">
    <li
      v-for="(movie, position) in props.movies"
      :key="movie.tmdbId"
      class="taste-poster-stack__item"
      :class="`taste-poster-stack__item--${String(position + 1)}`"
    >
      <RouterLink
        :to="{ name: 'movie', params: { tmdbId: movie.tmdbId } }"
        class="taste-poster-stack__poster"
        :aria-label="movie.title"
      >
        <img
          v-if="!images.isBroken(movie.posterUrl)"
          :src="movie.posterUrl ?? undefined"
          alt=""
          class="taste-poster-stack__image"
          loading="lazy"
          @error="images.markBroken(movie.posterUrl)"
        />
        <!-- Den Titel trägt nur das vordere Poster, hinten wäre er abgeschnitten -->
        <span v-else class="taste-poster-stack__fallback" aria-hidden="true">
          {{ position === 0 ? movie.title : '' }}
        </span>
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
/*
 * Drei Poster wie ein aufgefächerter Kartenstapel: der Lieblingsfilm vorne, die anderen schräg
 * dahinter. Beim Zeigen fächert der Stapel weiter auf, das berührte Poster hebt sich an.
 */
.taste-poster-stack {
  position: relative;
  inline-size: clamp(6.5rem, 26vw, 11rem);
  aspect-ratio: 2 / 3;
  padding: 0;
  margin: 0;
  list-style: none;
}

.taste-poster-stack__item {
  position: absolute;
  inset: 0;
  transition: transform var(--duration-base) var(--ease-out);
  animation: taste-poster-stack-deal var(--duration-slow) var(--ease-out) both;
}

.taste-poster-stack__item--1 {
  z-index: 3;
}

.taste-poster-stack__item--2 {
  z-index: 2;
  transform: translateX(-22%) rotate(-9deg) scale(0.92);
  animation-delay: calc(2 * var(--duration-stagger));
}

.taste-poster-stack__item--3 {
  z-index: 1;
  transform: translateX(22%) rotate(9deg) scale(0.92);
  animation-delay: calc(4 * var(--duration-stagger));
}

.taste-poster-stack:hover .taste-poster-stack__item--2,
.taste-poster-stack:focus-within .taste-poster-stack__item--2 {
  transform: translateX(-34%) rotate(-13deg) scale(0.92);
}

.taste-poster-stack:hover .taste-poster-stack__item--3,
.taste-poster-stack:focus-within .taste-poster-stack__item--3 {
  transform: translateX(34%) rotate(13deg) scale(0.92);
}

/* Das angesteuerte Poster kommt nach vorn, damit Fokusrahmen und Bild ganz zu sehen sind */
.taste-poster-stack__item:hover,
.taste-poster-stack__item:focus-within {
  z-index: 4;
}

.taste-poster-stack__poster {
  display: block;
  block-size: 100%;
  overflow: hidden;
  border-radius: var(--radius-poster);
  box-shadow: var(--shadow-poster);
  transition: transform var(--duration-base) var(--ease-out);
}

.taste-poster-stack__poster:hover,
.taste-poster-stack__poster:focus-visible {
  transform: translateY(-0.5rem);
}

.taste-poster-stack__image {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}

/* Ohne Bild: eine Fläche in der Markenfarbe mit dem Titel, damit der Stapel nicht leer wirkt */
.taste-poster-stack__fallback {
  display: grid;
  place-items: end start;
  block-size: 100%;
  padding: 0.625rem;
  font-family: var(--font-display);
  font-size: 0.75rem;
  line-height: 1.2;
  color: var(--color-on-primary);
  background: linear-gradient(160deg, var(--color-primary), var(--color-primary-900));
}

.taste-poster-stack__item--1 .taste-poster-stack__fallback {
  background: linear-gradient(160deg, var(--color-primary-700), var(--color-primary-900));
}

@keyframes taste-poster-stack-deal {
  from {
    opacity: 0%;
    translate: 0 1.5rem;
  }
}

/* Weniger Bewegung: kein Einfliegen, kein Auffächern; die Poster stehen gleich an ihrem Platz */
@media (prefers-reduced-motion: reduce) {
  .taste-poster-stack__item,
  .taste-poster-stack__poster {
    transition: none;
    animation: none;
  }

  .taste-poster-stack__poster:hover,
  .taste-poster-stack__poster:focus-visible {
    transform: none;
  }
}
</style>
