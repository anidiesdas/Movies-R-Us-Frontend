<script setup lang="ts">
import { RouterLink } from 'vue-router'

import logoWordmark from '@/assets/brand/logo-wordmark-tight.webp'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { de } from '@/i18n/de'

const props = defineProps<{ userName: string | null }>()

const LINKS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: de.nav.home, icon: 'home' },
  { to: '/groups', label: de.nav.groups, icon: 'groups' },
]
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner">
      <RouterLink to="/" class="app-header__home">
        <img :src="logoWordmark" :alt="de.app.logoAlt" class="app-header__logo" />
      </RouterLink>
      <nav v-if="props.userName" class="app-header__nav" :aria-label="de.nav.label">
        <RouterLink
          v-for="link in LINKS"
          :key="link.to"
          :to="link.to"
          class="app-header__link"
          active-class="app-header__link--active"
          :exact-active-class="link.to === '/' ? 'app-header__link--active' : ''"
        >
          <AppIcon :name="link.icon" :size="18" />
          {{ link.label }}
        </RouterLink>
        <RouterLink to="/profile" class="app-header__profile" :aria-label="de.nav.profile">
          <UserAvatar :name="props.userName" size="small" />
        </RouterLink>
      </nav>
      <nav v-else class="app-header__guest" :aria-label="de.nav.label">
        <RouterLink :to="{ name: 'login' }" class="button button--ghost button--small">
          {{ de.nav.login }}
        </RouterLink>
        <RouterLink :to="{ name: 'register' }" class="button button--primary button--small">
          {{ de.nav.register }}
        </RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background-color: color-mix(in sRGB, var(--color-surface) 88%, transparent);
  border-bottom: 1px solid var(--color-border);
  backdrop-filter: blur(12px);
}

.app-header__inner {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
  max-width: var(--layout-max-width);
  padding: 0.5rem 1rem;
  margin: 0 auto;
}

.app-header__home {
  display: inline-flex;
  align-items: center;
}

.app-header__guest {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.app-header__logo {
  width: auto;
  height: 2.25rem;
}

.app-header__nav {
  display: none;
  gap: 0.25rem;
  align-items: center;
}

.app-header__link {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  font-weight: 600;
  color: var(--color-text);
  text-decoration: none;
  border-radius: var(--radius-button);
}

.app-header__link:hover {
  background-color: var(--color-surface-muted);
}

.app-header__link--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
}

.app-header__link--active:hover {
  background-color: var(--color-primary-700);
}

.app-header__profile {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-left: 0.5rem;
  border-radius: 50%;
}

@media (width >= 48rem) {
  .app-header__nav {
    display: flex;
  }

  .app-header__logo {
    height: 2.625rem;
  }
}
</style>
