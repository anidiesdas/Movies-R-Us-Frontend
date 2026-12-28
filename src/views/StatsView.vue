<script setup lang="ts">
import { computed, ref } from 'vue'

import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { t } from '@/i18n'

const text = computed(() => t.pages.stats)

/** Zeiträume und Kategorien wie bei Musik-Statistiken; noch ohne echte Daten */
const RANGES = ['all', '6m', '4w'] as const
const CATEGORIES = ['movies', 'collections', 'people', 'genres'] as const
const SAMPLE_RANKS = [1, 2, 3, 4, 5]

const range = ref<(typeof RANGES)[number]>('all')
const category = ref<(typeof CATEGORIES)[number]>('movies')
</script>

<template>
  <PagePlaceholder page="stats">
    <section class="card stats-view__preview" :aria-label="t.placeholder.preview">
      <div class="stats-view__filters">
        <div class="stats-view__group" role="radiogroup" :aria-label="text.rangesLabel">
          <button
            v-for="value in RANGES"
            :key="value"
            type="button"
            role="radio"
            class="stats-view__chip"
            :class="{ 'stats-view__chip--active': range === value }"
            :aria-checked="range === value"
            @click="range = value"
          >
            {{ text.ranges[value] }}
          </button>
        </div>
        <div class="stats-view__group" role="radiogroup" :aria-label="text.categoriesLabel">
          <button
            v-for="value in CATEGORIES"
            :key="value"
            type="button"
            role="radio"
            class="stats-view__chip"
            :class="{ 'stats-view__chip--active': category === value }"
            :aria-checked="category === value"
            @click="category = value"
          >
            {{ text.categories[value] }}
          </button>
        </div>
      </div>
      <p class="stats-view__hint">
        {{ t.placeholder.preview }}: {{ text.categories[category] }}, {{ text.ranges[range] }}
      </p>
      <ol class="stats-view__ranking">
        <li v-for="rank in SAMPLE_RANKS" :key="rank" class="stats-view__row">
          <span class="stats-view__rank">{{ rank }}</span>
          <span class="stats-view__bar" :style="{ inlineSize: `${String(100 - rank * 15)}%` }" />
          <span class="stats-view__label">{{ text.sample(rank) }}</span>
        </li>
      </ol>
    </section>
  </PagePlaceholder>
</template>

<style scoped>
.stats-view__preview,
.stats-view__filters {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.stats-view__group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.stats-view__chip {
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  font: inherit;
  font-weight: 600;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-button);
}

.stats-view__chip--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.stats-view__chip:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.stats-view__hint {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.stats-view__ranking {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}

.stats-view__row {
  display: grid;
  grid-template-columns: 2rem 1fr;
  gap: 0.25rem 0.75rem;
  align-items: center;
}

.stats-view__rank {
  grid-row: span 2;
  font-weight: 700;
}

.stats-view__bar {
  block-size: 0.75rem;
  background-color: var(--color-primary-300);
  border-radius: var(--radius-button);
}

.stats-view__label {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}
</style>
