<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import AdminCategories from '@/components/AdminCategories.vue'
import AdminCosmetics from '@/components/AdminCosmetics.vue'
import AdminMilestones from '@/components/AdminMilestones.vue'
import AppIcon from '@/components/AppIcon.vue'
import BrandMascot from '@/components/BrandMascot.vue'
import { t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'

type AdminTab = 'milestones' | 'categories' | 'cosmetics'
const TABS: AdminTab[] = ['milestones', 'categories', 'cosmetics']

/**
 * Verwaltung mit drei Reitern nach dem WAI-ARIA-Muster „Tabs“; der gewählte Reiter steht in der
 * Adresse (`?tab=cosmetics`). Endet die Sitzung, geht es zurück zur Anmeldung der Verwaltung.
 */
const admin = useAdminStore()
const route = useRoute()
const router = useRouter()

const loading = ref(true)
const loadError = ref(false)
const tabs = ref<HTMLButtonElement[]>([])

const tab = computed<AdminTab>(() => TABS.find((name) => name === route.query.tab) ?? 'milestones')

async function load(): Promise<void> {
  loading.value = true
  loadError.value = false
  try {
    await admin.load()
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(load)

watch(
  () => admin.isAuthenticated,
  (signedIn) => {
    if (!signedIn) {
      void router.replace({ name: 'admin-login' })
    }
  },
)

async function select(index: number): Promise<void> {
  const next = TABS[(index + TABS.length) % TABS.length] ?? 'milestones'
  await router.replace({ query: { ...route.query, tab: next } })
  await nextTick()
  tabs.value.find((element) => element.dataset.tab === next)?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  const current = TABS.indexOf(tab.value)
  const targets: Record<string, number> = {
    ArrowRight: current + 1,
    ArrowLeft: current - 1,
    Home: 0,
    End: TABS.length - 1,
  }
  const target = targets[event.key]
  if (target !== undefined) {
    event.preventDefault()
    void select(target)
  }
}

function logout(): void {
  admin.logout()
}
</script>

<template>
  <div class="admin-view">
    <header class="admin-view__header">
      <BrandMascot class="admin-view__logo" pose="hello" />
      <h1 class="admin-view__title">{{ t.admin.title }}</h1>
      <RouterLink class="admin-view__back" :to="{ name: 'home' }">{{
        t.admin.backToApp
      }}</RouterLink>
      <button type="button" class="button button--ghost button--small" @click="logout">
        <AppIcon name="logout" :size="16" />
        {{ t.admin.logout }}
      </button>
    </header>

    <main class="admin-view__main">
      <div class="admin-view__tabs" role="tablist" :aria-label="t.admin.tabsLabel">
        <button
          v-for="(name, index) in TABS"
          :id="`admin-tab-${name}`"
          :key="name"
          ref="tabs"
          type="button"
          role="tab"
          class="admin-view__tab"
          :class="{ 'admin-view__tab--active': tab === name }"
          :data-tab="name"
          :aria-selected="tab === name"
          :aria-controls="`admin-panel-${name}`"
          :tabindex="tab === name ? 0 : -1"
          @click="select(index)"
          @keydown="onKeydown"
        >
          {{ t.admin.tabs[name] }}
        </button>
      </div>

      <div
        :id="`admin-panel-${tab}`"
        class="admin-view__panel"
        role="tabpanel"
        :aria-labelledby="`admin-tab-${tab}`"
        tabindex="0"
      >
        <p v-if="loading" class="admin-view__loading" role="status">{{ t.admin.loading }}</p>
        <div v-else-if="loadError" class="notice notice--error" role="alert">
          {{ t.admin.loadError }}
          <button type="button" class="button button--small" @click="load">
            {{ t.admin.retry }}
          </button>
        </div>
        <AdminMilestones v-else-if="tab === 'milestones'" />
        <AdminCategories v-else-if="tab === 'categories'" />
        <AdminCosmetics v-else />
      </div>
    </main>
  </div>
</template>

<style scoped>
.admin-view {
  min-height: 100dvh;
  background-color: var(--color-surface-muted);
}

.admin-view__header {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1rem;
  align-items: center;
  padding: 0.75rem 1.25rem;
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.admin-view__logo {
  inline-size: 2.25rem;
}

.admin-view__title {
  flex: 1;
  margin: 0;
  font-size: 1.375rem;
}

.admin-view__back {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-weight: 700;
}

.admin-view__main {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: var(--layout-max-width);
  padding: 1.25rem var(--layout-gutter);
  margin: 0 auto;
}

.admin-view__tabs {
  display: flex;
  gap: 0.375rem;
}

.admin-view__tab {
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  font: inherit;
  font-weight: 700;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
}

.admin-view__tab:hover {
  border-color: var(--color-primary);
}

.admin-view__tab:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.admin-view__tab--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.admin-view__panel:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 4px;
}

.admin-view__loading {
  color: var(--color-text-muted);
}
</style>
