<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { TasteItem } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import { useHeadingLevels } from '@/composables/useNestedPage'
import { strengthStep, tierOf } from '@/composables/useTaste'
import { t } from '@/i18n'
import { useCatalogStore } from '@/stores/catalog'
import { useSearchStore } from '@/stores/search'

/**
 * Menschen als Abspann: Regie und Hauptrollen auf dunkler Leinwand. Auf Knopfdruck rollt der
 * Abspann; ein Name sucht die Person auf der Startseite.
 */
const props = defineProps<{
  directors: readonly TasteItem[]
  actors: readonly TasteItem[]
}>()

/** Eine Stufe unter der Überschrift des Kapitels („Regie“ und „Hauptrollen“) */
const roleHeading = useHeadingLevels().section === 'h2' ? 'h3' : 'h4'

/** Punkte neben dem Namen: wie stark die Person den Geschmack trifft */
const DOTS = 5

const catalog = useCatalogStore()
const search = useSearchStore()
const router = useRouter()
const rolling = ref(false)

const sections = computed(() =>
  [
    { key: 'directors', title: t.taste.people.directors, people: props.directors },
    { key: 'actors', title: t.taste.people.actors, people: props.actors },
  ].filter((section) => section.people.length > 0),
)

/** Sucht die Person auf der Startseite und öffnet dort gleich den Reiter „Personen“ */
function findPerson(person: TasteItem): void {
  search.scope = 'people'
  void catalog.search(person.name)
  void search.search(person.name)
  void router.push({ name: 'home' })
}
</script>

<template>
  <div class="taste-credits">
    <div class="taste-credits__screen">
      <div
        v-if="sections.length > 0"
        class="taste-credits__roll"
        :class="{ 'taste-credits__roll--rolling': rolling }"
      >
        <section v-for="section in sections" :key="section.key" class="taste-credits__section">
          <component :is="roleHeading" class="taste-credits__role">{{ section.title }}</component>
          <ul class="taste-credits__people">
            <li v-for="person in section.people" :key="person.key">
              <button
                type="button"
                class="taste-credits__person"
                :class="{ 'taste-credits__person--disliked': person.affinity < 0 }"
                :aria-label="`${t.taste.people.search(person.name)}, ${t.taste.tiers[tierOf(person.affinity)]}`"
                :title="t.taste.people.search(person.name)"
                @click="findPerson(person)"
              >
                <span class="taste-credits__name" aria-hidden="true">{{ person.name }}</span>
                <span class="taste-credits__dots" aria-hidden="true">
                  <span
                    v-for="dot in DOTS"
                    :key="dot"
                    class="taste-credits__dot"
                    :class="{
                      'taste-credits__dot--on': dot <= strengthStep(person.affinity, DOTS),
                    }"
                  />
                </span>
                <span class="taste-credits__tier" aria-hidden="true">{{
                  t.taste.tiers[tierOf(person.affinity)]
                }}</span>
              </button>
            </li>
          </ul>
        </section>
      </div>
      <p v-else class="taste-credits__empty">{{ t.taste.people.empty }}</p>
    </div>
    <button
      v-if="sections.length > 0"
      type="button"
      class="button button--small taste-credits__toggle"
      @click="rolling = !rolling"
    >
      <!-- Die Beschriftung wechselt („abspielen“ / „anhalten“), deshalb ohne aria-pressed -->
      <AppIcon :name="rolling ? 'pause' : 'play'" :size="16" />
      {{ rolling ? t.taste.people.pause : t.taste.people.play }}
    </button>
  </div>
</template>

<style scoped>
.taste-credits {
  display: grid;
  gap: 0.75rem;
  justify-items: center;
}

/* Kinoleinwand mit weichen Rändern oben und unten, durch die der Abspann läuft */
.taste-credits__screen {
  position: relative;
  inline-size: 100%;
  max-block-size: 26rem;
  padding: 2rem 1rem;
  overflow: hidden;
  color: var(--color-on-stage);
  background-color: var(--color-stage);
  border-radius: var(--radius-card);
  mask-image: linear-gradient(
    transparent,
    var(--color-stage) 12%,
    var(--color-stage) 88%,
    transparent
  );
}

.taste-credits__roll {
  display: grid;
  gap: 2rem;
}

.taste-credits__roll--rolling {
  animation: taste-credits-roll 14s linear infinite;
}

/* Wer einen Namen ansteuert oder darüberfährt, hält den Abspann an, damit der Knopf nicht wegläuft */
.taste-credits__roll--rolling:hover,
.taste-credits__roll--rolling:focus-within {
  animation-play-state: paused;
}

.taste-credits__section {
  display: grid;
  gap: 0.75rem;
  justify-items: center;
}

.taste-credits__role {
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-accent);
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

.taste-credits__people {
  display: grid;
  gap: 0.5rem;
  justify-items: center;
  padding: 0;
  list-style: none;
}

.taste-credits__person {
  display: grid;
  gap: 0.25rem;
  justify-items: center;
  min-block-size: 2.75rem;
  padding: 0.375rem 1rem;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: var(--radius-field);
  transition: background-color var(--duration-fast) ease;
}

.taste-credits__person:hover {
  background-color: var(--color-glass);
}

.taste-credits__person:focus-visible {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

.taste-credits__name {
  font-family: var(--font-display);
  font-size: clamp(1.125rem, 4vw, 1.5rem);
  line-height: 1.15;
  text-align: center;
}

.taste-credits__person--disliked .taste-credits__name {
  opacity: 70%;
}

.taste-credits__dots {
  display: inline-flex;
  gap: 0.25rem;
}

.taste-credits__dot {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border: 1px solid var(--color-on-stage);
  border-radius: 50%;
  opacity: 50%;
}

.taste-credits__dot--on {
  background-color: var(--color-accent);
  border-color: var(--color-accent);
  opacity: 100%;
}

.taste-credits__person--disliked .taste-credits__dot--on {
  background-color: var(--color-neutral);
  border-color: var(--color-neutral);
}

.taste-credits__tier {
  font-size: 0.8125rem;
  opacity: 80%;
}

.taste-credits__empty {
  text-align: center;
}

@keyframes taste-credits-roll {
  from {
    transform: translateY(40%);
  }

  to {
    transform: translateY(-100%);
  }
}

/* Endlose Animation: bei weniger Bewegung bleibt der Abspann stehen */
@media (prefers-reduced-motion: reduce) {
  .taste-credits__roll--rolling {
    animation: none;
  }
}
</style>
