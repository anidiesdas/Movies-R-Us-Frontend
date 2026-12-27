<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import type { TasteItem } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import { shuffled, strengthStep, tierOf } from '@/composables/useTaste'
import { t } from '@/i18n'

/**
 * Stichwörter als Wortwolke: je größer, desto stärker; blau mag ich, grau gestrichelt mag ich
 * nicht. „Neu mischen“ ordnet die Wolke neu, der Filter zeigt nur eine Seite.
 */
const props = defineProps<{ keywords: readonly TasteItem[] }>()

type Filter = 'all' | 'likes' | 'dislikes'
const FILTERS: Filter[] = ['all', 'likes', 'dislikes']

const id = useId()
const filter = ref<Filter>('all')
const order = ref<string[]>([])
const selected = ref<string | null>(null)

const visible = computed(() => {
  const items = props.keywords.filter(
    (item) =>
      filter.value === 'all' || (filter.value === 'likes' ? item.affinity > 0 : item.affinity < 0),
  )
  if (order.value.length === 0) {
    return items
  }
  return [...items].sort((a, b) => order.value.indexOf(a.key) - order.value.indexOf(b.key))
})

const focused = computed(() => props.keywords.find((item) => item.key === selected.value) ?? null)

function shuffle(): void {
  order.value = shuffled(props.keywords.map((item) => item.key))
}

function toggle(key: string): void {
  selected.value = selected.value === key ? null : key
}
</script>

<template>
  <div class="taste-cloud">
    <div class="taste-cloud__tools">
      <fieldset class="taste-cloud__filters">
        <legend class="visually-hidden">{{ t.taste.keywords.filterLabel }}</legend>
        <label
          v-for="option in FILTERS"
          :key="option"
          class="taste-cloud__filter"
          :class="{ 'taste-cloud__filter--active': filter === option }"
          :for="`${id}-${option}`"
        >
          <input
            :id="`${id}-${option}`"
            v-model="filter"
            class="visually-hidden"
            type="radio"
            :name="`${id}-filter`"
            :value="option"
          />
          {{ t.taste.keywords.filters[option] }}
        </label>
      </fieldset>
      <button type="button" class="button button--small" @click="shuffle">
        <AppIcon name="dice" :size="16" />
        {{ t.taste.keywords.shuffle }}
      </button>
    </div>

    <TransitionGroup
      v-if="visible.length > 0"
      tag="ul"
      name="taste-cloud-move"
      class="taste-cloud__words"
    >
      <li v-for="item in visible" :key="item.key" class="taste-cloud__item">
        <button
          type="button"
          class="taste-cloud__word"
          :class="[
            `taste-cloud__word--size-${strengthStep(item.affinity)}`,
            { 'taste-cloud__word--disliked': item.affinity < 0 },
          ]"
          :aria-pressed="item.key === selected"
          @click="toggle(item.key)"
        >
          {{ item.name }}
          <span class="visually-hidden">{{ t.taste.tiers[tierOf(item.affinity)] }}</span>
        </button>
      </li>
    </TransitionGroup>
    <p v-else class="taste-cloud__empty">{{ t.taste.keywords.empty }}</p>

    <!-- Dauerhafte Live-Region: nur ihr Inhalt wechselt, damit Screenreader die Auswahl ansagen -->
    <div aria-live="polite">
      <p v-if="focused" class="taste-cloud__detail">
        <strong>{{ focused.name }}</strong>
        <span>{{ t.taste.tiers[tierOf(focused.affinity)] }}</span>
        <span class="taste-cloud__weight">{{ t.taste.weight(focused.weight) }}</span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.taste-cloud {
  display: grid;
  gap: 1rem;
}

.taste-cloud__tools {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
}

.taste-cloud__filters {
  display: inline-flex;
  gap: 0.25rem;
  padding: 0.25rem;
  margin: 0;
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-button);
}

.taste-cloud__filter {
  position: relative;
  min-block-size: 2.5rem;
  padding: 0.5rem 0.875rem;
  font-size: 0.875rem;
  font-weight: 700;
  cursor: pointer;
  border-radius: var(--radius-button);
}

.taste-cloud__filter:focus-within {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.taste-cloud__filter--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
}

.taste-cloud__words {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  align-items: center;
  justify-content: center;
  min-block-size: 10rem;
  padding: 1.5rem 1rem;
  list-style: none;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-card);
}

.taste-cloud__item {
  display: block;
}

.taste-cloud__word {
  position: relative;
  min-block-size: 2.75rem;
  padding: 0.25rem 0.5rem;
  font-family: var(--font-sans);
  font-weight: 700;
  line-height: 1.1;
  color: var(--color-link);
  cursor: pointer;
  background: none;
  border: 2px solid transparent;
  border-radius: var(--radius-field);
  transition:
    transform var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) ease;
}

.taste-cloud__word:hover {
  transform: rotate(-2deg) scale(1.05);
}

.taste-cloud__word:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.taste-cloud__word[aria-pressed='true'] {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}

.taste-cloud__word--disliked {
  font-weight: 500;
  color: var(--color-text-muted);
  text-decoration: line-through dashed;
}

.taste-cloud__word--size-1 {
  font-size: 0.875rem;
}

.taste-cloud__word--size-2 {
  font-size: 1.0625rem;
}

.taste-cloud__word--size-3 {
  font-size: 1.375rem;
}

.taste-cloud__word--size-4 {
  font-size: 1.75rem;
}

.taste-cloud__word--size-5 {
  font-size: 2.25rem;
}

.taste-cloud__empty {
  padding: 2rem 1rem;
  color: var(--color-text-muted);
  text-align: center;
}

.taste-cloud__detail {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  align-items: baseline;
}

.taste-cloud__weight {
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-muted);
}

.taste-cloud-move-move,
.taste-cloud-move-enter-active,
.taste-cloud-move-leave-active {
  transition:
    transform var(--duration-slow) var(--ease-out),
    opacity var(--duration-base) ease;
}

.taste-cloud-move-enter-from,
.taste-cloud-move-leave-to {
  opacity: 0%;
  transform: scale(0.6);
}

.taste-cloud-move-leave-active {
  position: absolute;
}

/* Weniger Bewegung: neu mischen ohne Gleiten, Wörter kippen beim Darüberfahren nicht */
@media (prefers-reduced-motion: reduce) {
  .taste-cloud__word,
  .taste-cloud-move-move,
  .taste-cloud-move-enter-active,
  .taste-cloud-move-leave-active {
    transition: none;
  }

  .taste-cloud__word:hover {
    transform: none;
  }
}
</style>
