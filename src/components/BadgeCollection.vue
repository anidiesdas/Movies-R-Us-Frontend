<script setup lang="ts">
import { computed, useId } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import BadgeTile from '@/components/BadgeTile.vue'
import type { BadgeGroup } from '@/composables/useBadgeCollections'
import { localName, t } from '@/i18n'

/** Eine Kategorie als Sammlung wie bei Steam: Titel, „3 von 11 freigeschaltet“ und alle Abzeichen */
const props = defineProps<{ group: BadgeGroup }>()

const titleId = useId()
const earned = computed(() => props.group.badges.filter((badge) => badge.earned).length)
const total = computed(() => props.group.badges.length + props.group.secret)
const complete = computed(() => earned.value === total.value)
const percent = computed(() => Math.round((earned.value / total.value) * 100))
const title = computed(() =>
  props.group.category ? localName(props.group.category) : t.badges.hiddenCategory,
)
</script>

<template>
  <section
    class="badge-collection"
    :class="{ 'badge-collection--complete': complete }"
    :aria-labelledby="titleId"
  >
    <header class="badge-collection__header">
      <h3 :id="titleId" class="badge-collection__title">{{ title }}</h3>
      <p class="badge-collection__count">
        <AppIcon v-if="complete" name="trophy" :size="16" />
        {{ t.badges.unlocked(earned, total) }}
      </p>
    </header>
    <!-- Der Text darüber nennt dieselben Zahlen, der Balken ist nur Schmuck -->
    <span class="badge-collection__bar" aria-hidden="true">
      <span class="badge-collection__fill" :style="{ inlineSize: `${String(percent)}%` }" />
    </span>
    <ul class="badge-collection__list">
      <li v-for="badge in group.badges" :key="badge.key">
        <BadgeTile :badge="badge" />
      </li>
      <li v-for="index in group.secret" :key="`secret-${String(index)}`">
        <BadgeTile :badge="null" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.badge-collection {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
}

.badge-collection--complete {
  border-color: var(--color-accent-700);
}

.badge-collection__header {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  align-items: baseline;
  justify-content: space-between;
}

.badge-collection__title {
  font-size: 1.125rem;
}

.badge-collection__count {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-brand-ink);
}

.badge-collection__bar {
  block-size: 0.5rem;
  overflow: hidden;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.badge-collection__fill {
  display: block;
  block-size: 100%;
  background-color: var(--color-primary);
  border-radius: inherit;
}

.badge-collection--complete .badge-collection__fill {
  background-color: var(--color-accent-700);
}

.badge-collection__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}
</style>
