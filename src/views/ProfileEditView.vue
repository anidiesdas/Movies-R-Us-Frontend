<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import SectionTabs, { type SectionTab } from '@/components/SectionTabs.vue'
import { provideNestedPage } from '@/composables/useNestedPage'
import { t } from '@/i18n'

/**
 * Profil bearbeiten: nur, was man selbst einträgt und einstellt, damit die App gut funktioniert.
 * Stammdaten (Namen, Geburtsdatum, E-Mail, Nutzername, Land, Dienste, Passwort), Privatsphäre mit
 * Sitzungen und Konto löschen, und die App-Einstellungen. Abzeichen stehen unter „Mein Profil“.
 */
provideNestedPage()

const TABS = computed<SectionTab[]>(() => [
  { name: 'profile-edit', label: t.profile.editSections['profile-edit'], icon: 'user' },
  { name: 'privacy', label: t.profile.editSections.privacy, icon: 'shield' },
  { name: 'settings', label: t.profile.editSections.settings, icon: 'settings' },
])
</script>

<template>
  <div class="profile-edit">
    <header class="profile-edit__header">
      <RouterLink :to="{ name: 'list' }" class="profile-edit__back">
        <AppIcon name="back" :size="18" />
        {{ t.profile.backToProfile }}
      </RouterLink>
      <h1 class="profile-edit__title">{{ t.profile.editTitle }}</h1>
      <p class="profile-edit__intro">{{ t.profile.editIntro }}</p>
    </header>

    <SectionTabs :tabs="TABS" :label="t.profile.editSectionsLabel" />

    <RouterView />
  </div>
</template>

<style scoped>
.profile-edit {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  width: 100%;
  max-width: 48rem;
  margin: 0 auto;
}

.profile-edit__header {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.profile-edit__back {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  align-self: flex-start;
  min-height: 2.75rem;
  font-weight: 600;
  color: var(--color-link);
  text-decoration: none;
}

.profile-edit__back:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
  border-radius: var(--radius-field);
}

.profile-edit__title {
  font-size: clamp(1.75rem, 4vw, 2.25rem);
}

.profile-edit__intro {
  color: var(--color-text-muted);
}
</style>
