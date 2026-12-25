<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import type { PersonSummary } from '@/api/types'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { initials } from '@/composables/useFormat'
import { t } from '@/i18n'

/** Treffer der Personensuche: Foto oder Initialen, Bereich und bis zu drei bekannte Filme */
const props = defineProps<{ person: PersonSummary }>()

const images = useBrokenImages()

/** TMDB liefert den Bereich auf Englisch; unbekannte Bereiche bleiben, wie sie sind */
const department = computed(() =>
  props.person.department
    ? (t.search.departments[props.person.department] ?? props.person.department)
    : null,
)
</script>

<template>
  <article class="person-card">
    <img
      v-if="!images.isBroken(props.person.profileUrl)"
      class="person-card__photo"
      :src="props.person.profileUrl ?? undefined"
      alt=""
      loading="lazy"
      @error="images.markBroken(props.person.profileUrl)"
    />
    <span v-else class="person-card__photo person-card__photo--initials" aria-hidden="true">
      {{ initials(props.person.name) }}
    </span>
    <div class="person-card__body">
      <h3 class="person-card__name">{{ props.person.name }}</h3>
      <p v-if="department" class="person-card__department">{{ department }}</p>
      <template v-if="props.person.knownFor.length > 0">
        <p class="person-card__known-label">{{ t.search.knownFor }}</p>
        <ul class="person-card__films">
          <li v-for="film in props.person.knownFor" :key="film.tmdbId">
            <RouterLink
              class="person-card__film"
              :to="{ name: 'movie', params: { tmdbId: film.tmdbId } }"
            >
              {{ film.title }}
            </RouterLink>
          </li>
        </ul>
      </template>
    </div>
  </article>
</template>

<style scoped>
.person-card {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  padding: 0.875rem;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
}

.person-card__photo {
  flex-shrink: 0;
  width: 4rem;
  height: 4rem;
  object-fit: cover;
  border-radius: 50%;
}

.person-card__photo--initials {
  display: grid;
  place-items: center;
  font-weight: 700;
  color: var(--color-link);
  background-color: var(--color-surface-muted);
}

.person-card__body {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.person-card__name {
  font-family: var(--font-sans);
  font-size: 1.0625rem;
  overflow-wrap: anywhere;
}

.person-card__department {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.person-card__known-label {
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.person-card__films {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  list-style: none;
}

.person-card__film {
  display: inline-block;
  padding: 0.25rem 0.625rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-link);
  text-decoration: none;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.person-card__film:hover {
  text-decoration: underline;
}

.person-card__film:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}
</style>
