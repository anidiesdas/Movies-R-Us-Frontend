<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import logoWordmark from '@/assets/brand/logo-wordmark-tight.webp'
import AppIcon from '@/components/AppIcon.vue'
import ProfileMenu from '@/components/ProfileMenu.vue'
import SearchField from '@/components/SearchField.vue'
import { t } from '@/i18n'
import { MAIN_AREAS } from '@/router/areas'
import { useSearchStore } from '@/stores/search'

const props = defineProps<{ userName: string | null; email?: string | null }>()

const search = useSearchStore()
const route = useRoute()
const router = useRouter()

/**
 * Suchfeld wie bei Steam immer in der Kopfzeile. Die Treffer zeigt die Startseite; wer woanders
 * tippt, landet dort.
 */
const query = computed({
  get: () => search.input,
  set: (value: string) => {
    search.input = value
    if (value.trim() && route.name !== 'home') {
      void router.push({ name: 'home' })
    }
  },
})
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner">
      <RouterLink to="/" class="app-header__home">
        <img :src="logoWordmark" :alt="t.app.logoAlt" class="app-header__logo" />
      </RouterLink>
      <nav v-if="props.userName" class="app-header__nav" :aria-label="t.nav.label">
        <RouterLink
          v-for="area in MAIN_AREAS"
          :key="area.to"
          :to="area.to"
          class="app-header__link"
          :active-class="area.exact ? '' : 'app-header__link--active'"
          :exact-active-class="area.exact ? 'app-header__link--active' : ''"
          :title="t.nav[area.label]"
        >
          <AppIcon :name="area.icon" :size="18" />
          <span class="app-header__label">{{ t.nav[area.label] }}</span>
        </RouterLink>
      </nav>
      <SearchField
        v-model="query"
        class="app-header__search"
        size="compact"
        :label="props.userName ? t.home.searchLabel : t.home.guestSearchLabel"
        :placeholder="props.userName ? t.home.searchPlaceholder : t.home.guestSearchPlaceholder"
      />
      <div v-if="props.userName" class="app-header__profile">
        <ProfileMenu :user-name="props.userName" :email="props.email ?? ''" />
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
  background-color: color-mix(in sRGB, var(--color-page) 88%, transparent);
  border-bottom: 1px solid var(--color-border);
  backdrop-filter: blur(12px);
}

.app-header__inner {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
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
  white-space: nowrap;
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

/* Am Handy steht die Suche in einer eigenen Zeile unter dem Logo */
.app-header__search {
  flex-basis: 100%;
  order: 3;
}

/* Am Handy steckt das Profilmenü in der Tab-Leiste unten */
.app-header__profile {
  display: none;
}

@media (width >= 48rem) {
  .app-header__inner {
    flex-wrap: nowrap;
  }

  .app-header__nav,
  .app-header__profile {
    display: flex;
  }

  /* Wie bei Steam: Bereiche links, Suche rechts, ganz rechts Avatar und Nutzername */
  .app-header__search {
    flex: 0 1 22rem;
    order: 0;
    margin-left: auto;
  }

  .app-header__logo {
    height: 2.625rem;
  }
}

/*
 * Tablet hochkant und Handy quer: Logo, drei Bereiche, Suche und Profil passen nicht mit Text in eine Zeile.
 * Die Bereiche zeigen dann nur ihr Symbol; der Name bleibt für Screenreader im Link und als Tooltip.
 */
@media (48rem <= width < 64rem) {
  .app-header__link {
    padding-inline: 0.75rem;
  }

  .app-header__label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
</style>
