<script setup lang="ts">
import { nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute, type RouteLocationRaw } from 'vue-router'

import AppIcon, { type IconName } from '@/components/AppIcon.vue'

/** Ein Reiter: Ziel als benannte Route, Text und Symbol */
export interface SectionTab {
  name: string
  label: string
  icon: IconName
  to?: RouteLocationRaw
}

/**
 * Reiterleiste wie bei tracker.gg: Links mit Unterstrich unter dem aktiven Reiter. Jeder Reiter ist
 * eine eigene Adresse, deshalb ist die Leiste Navigation (`aria-current`), kein WAI-ARIA-„Tabs“.
 * Am Handy scrollt sie waagerecht; der aktive Reiter rückt dabei ins Bild.
 */
const props = defineProps<{ tabs: SectionTab[]; label: string }>()

const route = useRoute()
const list = useTemplateRef<HTMLElement>('list')

function isActive(tab: SectionTab): boolean {
  return route.name === tab.name
}

/** Den aktiven Reiter in den sichtbaren Teil der Leiste schieben, ohne die Seite zu bewegen */
async function revealActive(): Promise<void> {
  await nextTick()
  const element = list.value?.querySelector<HTMLElement>('[aria-current="page"]')
  const container = list.value
  if (!element || !container) {
    return
  }
  const left = element.offsetLeft - container.offsetLeft
  const right = left + element.offsetWidth
  if (left < container.scrollLeft || right > container.scrollLeft + container.clientWidth) {
    container.scrollLeft = left - 16
  }
}

onMounted(() => void revealActive())
watch(
  () => route.name,
  () => void revealActive(),
)
</script>

<template>
  <nav class="section-tabs" :aria-label="props.label">
    <ul ref="list" class="section-tabs__list">
      <li v-for="tab in props.tabs" :key="tab.name" class="section-tabs__item">
        <RouterLink
          :to="tab.to ?? { name: tab.name }"
          class="section-tabs__link"
          :class="{ 'section-tabs__link--active': isActive(tab) }"
          :aria-current="isActive(tab) ? 'page' : undefined"
        >
          <AppIcon :name="tab.icon" :size="18" />
          {{ tab.label }}
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.section-tabs {
  position: relative;
  border-bottom: 1px solid var(--color-border);
}

.section-tabs__list {
  display: flex;
  gap: 0.25rem;
  margin: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  list-style: none;
  scrollbar-width: none;

  /* Rechts blendet die Leiste aus (für die Maske zählt nur die Deckkraft der Farbe) */
  mask-image: linear-gradient(to right, var(--color-primary) calc(100% - 2.5rem), transparent);
}

@media (width >= 64rem) {
  .section-tabs__list {
    mask-image: none;
  }
}

.section-tabs__list::-webkit-scrollbar {
  display: none;
}

.section-tabs__item {
  flex-shrink: 0;
}

.section-tabs__link {
  position: relative;
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  min-height: 3rem;
  padding: 0.5rem 0.875rem;
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
  text-decoration: none;
  transition: color 150ms ease;
}

/* Unterstrich wächst aus der Mitte; nur `transform` bewegt sich */
.section-tabs__link::after {
  position: absolute;
  right: 0.5rem;
  bottom: -1px;
  left: 0.5rem;
  height: 3px;
  content: '';
  background-color: var(--color-primary);
  border-radius: 3px 3px 0 0;
  transform: scaleX(0);
  transition: transform 200ms ease;
}

.section-tabs__link:hover {
  color: var(--color-text);
}

.section-tabs__link:hover::after {
  transform: scaleX(0.4);
}

.section-tabs__link:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: -3px;
  border-radius: var(--radius-field);
}

.section-tabs__link--active {
  color: var(--color-text);
}

.section-tabs__link--active::after,
.section-tabs__link--active:hover::after {
  transform: scaleX(1);
}

@media (prefers-reduced-motion: reduce) {
  .section-tabs__link,
  .section-tabs__link::after {
    transition-duration: 1ms;
  }
}
</style>
