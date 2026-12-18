<script setup lang="ts">
import type { Person } from '@/api/types'
import UserAvatar from '@/components/UserAvatar.vue'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { de } from '@/i18n/de'

const props = defineProps<{ people: Person[] }>()

/** Lädt ein Foto nicht, erscheinen die Initialen wie bei Personen ohne Foto */
const images = useBrokenImages()
</script>

<template>
  <section v-if="props.people.length > 0" class="cast-list">
    <h2 class="section-title">{{ de.movie.cast }}</h2>
    <ul class="cast-list__track">
      <li v-for="person in props.people" :key="person.id" class="cast-list__person">
        <img
          v-if="!images.isBroken(person.profileUrl)"
          class="cast-list__photo"
          :src="person.profileUrl ?? undefined"
          :alt="de.movie.profileAlt(person.name)"
          loading="lazy"
          @error="images.markBroken(person.profileUrl)"
        />
        <UserAvatar v-else class="cast-list__photo" :name="person.name" size="large" />
        <span class="cast-list__name">{{ person.name }}</span>
        <span v-if="person.role" class="cast-list__role">{{ person.role }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.cast-list__track {
  display: flex;
  gap: 1rem;
  padding: 0.25rem 1rem 0.75rem;
  margin: 0 -1rem;
  overflow-x: auto;
  list-style: none;
}

.cast-list__person {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  gap: 0.125rem;
  align-items: center;
  width: 6.5rem;
  text-align: center;
}

.cast-list__photo {
  width: 5.5rem;
  height: 5.5rem;
  margin-bottom: 0.375rem;
  object-fit: cover;
  border-radius: 50%;
  box-shadow: var(--shadow-card);
}

.cast-list__name {
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.2;
}

.cast-list__role {
  font-size: 0.8125rem;
  line-height: 1.2;
  color: var(--color-text-muted);
}
</style>
