<script setup lang="ts">
import { RouterLink } from 'vue-router'

import logoWordmark from '@/assets/brand/logo-wordmark-tight.webp'
import AppIcon from '@/components/AppIcon.vue'
import ProfileMenu from '@/components/ProfileMenu.vue'
import { t } from '@/i18n'
import { MAIN_AREAS } from '@/router/areas'

const props = defineProps<{ userName: string | null; email?: string | null }>()
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner">
      <RouterLink to="/" class="app-header__home">
        <img :src="logoWordmark" :alt="t.app.logoAlt" class="app-header__logo" />
      </RouterLink>
      <div v-if="props.userName" class="app-header__signed-in">
        <nav class="app-header__nav" :aria-label="t.nav.label">
          <RouterLink
            v-for="area in MAIN_AREAS"
            :key="area.to"
            :to="area.to"
            class="app-header__link"
            :active-class="area.exact ? '' : 'app-header__link--active'"
            :exact-active-class="area.exact ? 'app-header__link--active' : ''"
          >
            <AppIcon :name="area.icon" :size="18" />
            {{ t.nav[area.label] }}
          </RouterLink>
        </nav>
        <div class="app-header__profile">
          <ProfileMenu :user-name="props.userName" :email="props.email ?? ''" />
        </div>
      </div>
      <nav v-else class="app-header__guest" :aria-label="t.nav.label">
        <RouterLink :to="{ name: 'login' }" class="button button--ghost button--small">
          {{ t.nav.login }}
        </RouterLink>
        <RouterLink :to="{ name: 'register' }" class="button button--primary button--small">
          {{ t.nav.register }}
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
  min-height: 2.75rem;
}

.app-header__guest {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.app-header__logo {
  width: auto;
  height: 2.25rem;
  object-fit: contain;
  object-position: left;
}

/* Am Handy braucht das breite Logo neben den beiden Knöpfen für Gäste jeden Platz */
@media (width < 30rem) {
  .app-header__inner {
    gap: 0.5rem;
  }

  .app-header__guest {
    flex-shrink: 0;
    gap: 0;
  }

  .app-header__guest .button {
    padding-inline: 0.75rem;
  }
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

.app-header__signed-in {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

/* Am Handy steckt das Profilmenü in der Tab-Leiste unten */
.app-header__profile {
  display: none;
}

@media (width >= 48rem) {
  .app-header__nav,
  .app-header__profile {
    display: flex;
  }

  .app-header__logo {
    height: 2.625rem;
  }
}
</style>
