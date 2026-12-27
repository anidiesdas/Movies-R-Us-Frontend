<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import AppTabBar from '@/components/AppTabBar.vue'
import BackendStatus from '@/components/BackendStatus.vue'
import XpToast from '@/components/XpToast.vue'
import { usePageAnnouncer } from '@/composables/usePageAnnouncer'
import { locale, t } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { useAvatarStore } from '@/stores/avatar'
import { useProgressStore } from '@/stores/progress'

const auth = useAuthStore()
const route = useRoute()
const progress = useProgressStore()
const avatar = useAvatarStore()
const { message: pageAnnouncement } = usePageAnnouncer()

/**
 * Fortschritt und Avatar laden, sobald jemand angemeldet ist; so kann „+10 XP“ den Unterschied
 * zeigen und Menü und Tab-Leiste zeigen den eigenen Avatar statt der Initialen
 */
watch(
  () => auth.isAuthenticated,
  (signedIn) => {
    if (signedIn && progress.progress === null) {
      void progress.refresh()
    }
    if (signedIn) {
      void avatar.ensureLoaded()
    }
  },
  { immediate: true },
)

/** Anmeldeseiten und Verwaltung stehen ohne Kopfzeile und Navigation der App */
const bare = computed(() => route.meta.bare === true || route.meta.admin === true)
</script>

<template>
  <!-- Ein Sprachwechsel baut die Seite neu auf, damit auch vorbereitete Texte neu gelesen werden -->
  <RouterView v-if="bare" v-slot="{ Component }">
    <component :is="Component" :key="locale" />
  </RouterView>
  <div v-else class="app-shell" :class="{ 'app-shell--tabbed': auth.isAuthenticated }">
    <a class="app-shell__skip" href="#main">{{ t.app.skipToContent }}</a>
    <AppHeader :user-name="auth.user?.username ?? null" :email="auth.user?.email ?? null" />
    <main id="main" class="app-shell__main" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <component :is="Component" :key="locale" />
      </RouterView>
    </main>
    <footer class="app-shell__footer">
      <p>{{ t.footer.tmdb }}</p>
      <BackendStatus />
    </footer>
    <AppTabBar
      v-if="auth.isAuthenticated && auth.user"
      :user-name="auth.user.username"
      :email="auth.user.email"
    />
    <XpToast v-if="auth.isAuthenticated" />
  </div>
  <!-- Sagt nach jedem Seitenwechsel den Titel der neuen Seite an -->
  <p class="visually-hidden" aria-live="polite" aria-atomic="true">{{ pageAnnouncement }}</p>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.app-shell__skip {
  position: absolute;
  top: -10rem;
  left: 1rem;
  z-index: 100;
  padding: 0.75rem 1rem;
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-radius: var(--radius-button);
}

.app-shell__skip:focus {
  top: 1rem;
}

.app-shell__main {
  flex: 1;
  width: 100%;
  max-width: var(--layout-max-width);
  padding: 1.25rem 1rem 2.5rem;
  margin: 0 auto;
  outline: none;
}

.app-shell__footer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 100%;
  max-width: var(--layout-max-width);
  padding: 1.5rem 1rem;
  margin: 0 auto;
  font-size: 0.75rem;
  color: var(--color-text-muted);
  border-top: 1px solid var(--color-border);
}

.app-shell--tabbed .app-shell__footer {
  padding-bottom: calc(var(--layout-tab-bar-height) + env(safe-area-inset-bottom) + 2.25rem);
}

@media (width >= 48rem) {
  .app-shell__main {
    padding: 2rem 1.5rem 3rem;
  }

  .app-shell--tabbed .app-shell__footer {
    padding-bottom: 1.5rem;
  }
}
</style>
