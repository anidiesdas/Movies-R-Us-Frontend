<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import BrandMascot from '@/components/BrandMascot.vue'
import { useHeadingLevels } from '@/composables/useNestedPage'
import { t } from '@/i18n'
import { PAGE_PLANS, type PlannedPage } from '@/router/sitemap'

/**
 * Gerüst einer geplanten Seite: Titel, was hier entsteht, und die Links zu den Nachbarseiten
 * aus dem Seitenplan. Eigene Vorschau-Elemente kommen über den Slot dazu.
 */
const props = defineProps<{ page: PlannedPage }>()

const plan = computed(() => PAGE_PLANS[props.page])
const text = computed(() => t.pages[props.page])
const heading = useHeadingLevels()
</script>

<template>
  <div class="page-placeholder">
    <header class="page-placeholder__header">
      <BrandMascot class="page-placeholder__mascot" :pose="plan.pose" />
      <div class="page-placeholder__heading">
        <component :is="heading.title" class="page-placeholder__title">{{ text.title }}</component>
        <p class="page-placeholder__intro">{{ text.intro }}</p>
      </div>
      <span class="page-placeholder__badge">{{ t.placeholder.badge(plan.milestone) }}</span>
    </header>

    <slot />

    <section class="card page-placeholder__section" aria-labelledby="placeholder-planned">
      <component :is="heading.section" id="placeholder-planned" class="section-title">{{
        t.placeholder.plannedTitle
      }}</component>
      <ul class="page-placeholder__planned">
        <li v-for="item in text.planned" :key="item" class="page-placeholder__item">
          <AppIcon name="sparkle" :size="16" />
          {{ item }}
        </li>
      </ul>
    </section>

    <nav class="page-placeholder__section" :aria-label="t.placeholder.linksTitle">
      <component :is="heading.section" class="section-title">{{
        t.placeholder.linksTitle
      }}</component>
      <div class="page-placeholder__links">
        <RouterLink
          v-for="link in plan.links"
          :key="link.name"
          :to="{ name: link.name, params: link.params }"
          class="button page-placeholder__link"
        >
          <AppIcon :name="link.icon" :size="18" />
          {{ t.pageLinks[link.name] }}
        </RouterLink>
      </div>
    </nav>
  </div>
</template>

<style scoped>
.page-placeholder,
.page-placeholder__section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.page-placeholder {
  gap: 1.5rem;
}

.page-placeholder__header {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
}

.page-placeholder__mascot {
  width: 7rem;
}

.page-placeholder__heading {
  flex: 1 1 12rem;
}

.page-placeholder__title {
  font-family: var(--font-display);
  font-size: 1.75rem;
}

.page-placeholder__intro {
  color: var(--color-text-muted);
}

.page-placeholder__badge {
  padding: 0.25rem 0.75rem;
  margin-left: auto;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
}

.page-placeholder__planned {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}

.page-placeholder__item {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.page-placeholder__links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.page-placeholder__link {
  text-decoration: none;
}
</style>
