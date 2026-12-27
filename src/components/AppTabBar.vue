<script setup lang="ts">
import { RouterLink } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import ProfileMenu from '@/components/ProfileMenu.vue'
import { t } from '@/i18n'
import { MAIN_AREAS } from '@/router/areas'

const props = defineProps<{ userName: string; email: string }>()
</script>

<template>
  <nav class="app-tab-bar" :aria-label="t.nav.label">
    <RouterLink
      v-for="tab in MAIN_AREAS"
      :key="tab.to"
      :to="tab.to"
      class="app-tab-bar__tab"
      :active-class="tab.exact ? '' : 'app-tab-bar__tab--active'"
      :exact-active-class="tab.exact ? 'app-tab-bar__tab--active' : ''"
      :aria-label="t.nav[tab.label]"
      :title="t.nav[tab.label]"
    >
      <AppIcon :name="tab.icon" :size="26" />
    </RouterLink>
    <div class="app-tab-bar__profile">
      <ProfileMenu :user-name="props.userName" :email="props.email" placement="up" />
    </div>
  </nav>
</template>

<style scoped>
/* Schwebende, abgerundete Leiste mit Symbolen; der aktive Bereich bekommt eine Pille */
.app-tab-bar {
  position: fixed;
  right: 0.75rem;
  bottom: calc(0.75rem + env(safe-area-inset-bottom));
  left: 0.75rem;
  z-index: 20;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  align-items: center;
  height: var(--layout-tab-bar-height);
  padding: 0 0.375rem;
  background-color: color-mix(in sRGB, var(--color-surface-raised) 92%, transparent);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-button);
  box-shadow: var(--shadow-lift);
  backdrop-filter: blur(12px);
}

.app-tab-bar__tab {
  display: flex;
  align-items: center;
  justify-content: center;
  height: calc(var(--layout-tab-bar-height) - 0.75rem);
  margin: 0 0.125rem;
  color: var(--color-text-muted);
  border-radius: var(--radius-button);
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.app-tab-bar__tab:hover {
  color: var(--color-text);
}

.app-tab-bar__tab--active {
  color: var(--color-brand-ink);
  background-color: var(--color-surface-muted);
}

.app-tab-bar__tab:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.app-tab-bar__profile {
  display: flex;
  justify-content: center;
}

@media (width >= 48rem) {
  .app-tab-bar {
    display: none;
  }
}
</style>
