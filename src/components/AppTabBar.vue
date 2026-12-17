<script setup lang="ts">
import { RouterLink } from 'vue-router'

import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import { de } from '@/i18n/de'

const TABS: { to: string; label: string; icon: IconName; exact: boolean }[] = [
  { to: '/', label: de.nav.home, icon: 'home', exact: true },
  { to: '/groups', label: de.nav.groups, icon: 'groups', exact: false },
  { to: '/profile', label: de.nav.profile, icon: 'user', exact: false },
]
</script>

<template>
  <nav class="app-tab-bar" :aria-label="de.nav.label">
    <RouterLink
      v-for="tab in TABS"
      :key="tab.to"
      :to="tab.to"
      class="app-tab-bar__tab"
      :active-class="tab.exact ? '' : 'app-tab-bar__tab--active'"
      :exact-active-class="tab.exact ? 'app-tab-bar__tab--active' : ''"
    >
      <span class="app-tab-bar__icon">
        <AppIcon :name="tab.icon" />
      </span>
      {{ tab.label }}
    </RouterLink>
  </nav>
</template>

<style scoped>
.app-tab-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  height: calc(var(--layout-tab-bar-height) + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  background-color: var(--color-surface-raised);
  border-top: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
}

.app-tab-bar__tab {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
  text-decoration: none;
}

.app-tab-bar__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 2rem;
  border-radius: var(--radius-button);
  transition: background-color 150ms ease;
}

.app-tab-bar__tab--active {
  color: var(--color-brand-ink);
}

.app-tab-bar__tab--active .app-tab-bar__icon {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}

@media (width >= 48rem) {
  .app-tab-bar {
    display: none;
  }
}
</style>
