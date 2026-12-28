<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink, RouterView } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import BadgeIcon from '@/components/BadgeIcon.vue'
import SectionTabs, { type SectionTab } from '@/components/SectionTabs.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { pinnedBadges } from '@/composables/useBadgeOrder'
import { provideNestedPage } from '@/composables/useNestedPage'
import { daysSince, formatDate } from '@/composables/useFormat'
import { atName } from '@/composables/useUsername'
import { localName, t } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { useAvatarStore } from '@/stores/avatar'
import { useProgressStore } from '@/stores/progress'

/**
 * Mein Profil: oben ein fester Kopf mit Avatar, @Nutzername, Level und angepinnten Abzeichen,
 * darunter die Reiter. Jeder Reiter ist eine eigene Unterroute; beim Wechsel tauscht nur der
 * Inhalt unter der Leiste, der Kopf bleibt stehen.
 */
const auth = useAuthStore()
const avatar = useAvatarStore()
const progress = useProgressStore()
provideNestedPage()

const TABS = computed<SectionTab[]>(() => [
  { name: 'list', label: t.profile.sections.list, icon: 'film' },
  { name: 'stats', label: t.profile.sections.stats, icon: 'chart' },
  { name: 'taste', label: t.profile.sections.taste, icon: 'heart' },
  { name: 'progress', label: t.profile.sections.progress, icon: 'trophy' },
  { name: 'recap', label: t.profile.sections.recap, icon: 'sparkle' },
  { name: 'import', label: t.profile.sections.import, icon: 'upload' },
  { name: 'this-or-that', label: t.profile.sections['this-or-that'], icon: 'swap' },
  { name: 'tier-list', label: t.profile.sections['tier-list'], icon: 'star' },
])

const pinned = computed(() => pinnedBadges(progress.badges ?? []))

onMounted(() => {
  // Die Kopfzeile kommt auch ohne Abzeichen aus; Fehler zeigt der Reiter „Fortschritt“
  if (progress.badges === null) {
    progress.loadBadges().catch(() => undefined)
  }
  if (progress.progress === null) {
    progress.load().catch(() => undefined)
  }
})
</script>

<template>
  <div v-if="auth.user" class="my-profile">
    <header class="my-profile__header">
      <div class="my-profile__avatar">
        <UserAvatar
          :name="auth.user.username"
          :parts="avatar.parts"
          :skin-tone="avatar.skinTone"
          :hair-color="avatar.hairColor"
          :eye-color="avatar.eyeColor"
          :face="avatar.face"
          size="large"
        />
        <RouterLink
          :to="{ name: 'avatars' }"
          class="my-profile__edit-avatar"
          :aria-label="t.menu.avatar"
          :title="t.menu.avatar"
        >
          <AppIcon name="edit" :size="18" />
        </RouterLink>
      </div>

      <div class="my-profile__who">
        <h1 class="my-profile__name">{{ atName(auth.user.username) }}</h1>
        <p class="my-profile__meta">
          <time :datetime="auth.user.createdAt">
            {{ t.profile.memberSince(formatDate(auth.user.createdAt)) }}
          </time>
          <span class="my-profile__dot" aria-hidden="true">·</span>
          <span>{{ t.profile.memberFor(daysSince(auth.user.createdAt)) }}</span>
        </p>
        <RouterLink :to="{ name: 'progress' }" class="my-profile__level">
          <AppIcon name="trophy" :size="16" />
          {{
            progress.progress
              ? t.xp.badge(progress.progress.level, progress.progress.xp)
              : t.tracker.level
          }}
        </RouterLink>
      </div>

      <div class="my-profile__side">
        <ul v-if="pinned.length > 0" class="my-profile__pins" :aria-label="t.profile.pinnedLabel">
          <li v-for="badge in pinned" :key="badge.key" class="my-profile__pin">
            <RouterLink
              :to="{ name: 'progress', hash: '#badges' }"
              class="my-profile__pin-link"
              :title="localName(badge)"
            >
              <BadgeIcon :milestone-key="badge.key" :image-url="badge.imageUrl" />
              <span class="visually-hidden">{{ localName(badge) }}</span>
            </RouterLink>
          </li>
        </ul>
        <RouterLink :to="{ name: 'profile-edit' }" class="button my-profile__edit">
          <AppIcon name="settings" :size="18" />
          {{ t.profile.edit }}
        </RouterLink>
      </div>
    </header>

    <SectionTabs :tabs="TABS" :label="t.profile.sectionsLabel" />

    <div class="my-profile__panel">
      <RouterView />
    </div>
  </div>
</template>

<style scoped>
.my-profile {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Fester Kopf: Fläche in der Markenfarbe mit Licht oben rechts, Avatar mit gelbem Ring */
.my-profile__header {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 1rem 1.25rem;
  align-items: center;
  padding: 1.5rem 1.25rem;
  overflow: hidden;
  color: var(--color-on-primary);
  background:
    radial-gradient(circle at 92% 0%, var(--color-primary-300) 0, transparent 50%),
    radial-gradient(circle at 0% 100%, var(--color-primary-700) 0, transparent 55%),
    var(--color-primary);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}

.my-profile__header :deep(.user-avatar) {
  box-shadow: 0 0 0 4px var(--color-accent);
}

.my-profile__avatar {
  position: relative;
  flex-shrink: 0;
}

.my-profile__edit-avatar {
  position: absolute;
  right: -0.25rem;
  bottom: -0.25rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border: 2px solid var(--color-primary);
  border-radius: 50%;
  transition: transform 150ms ease;
}

/* Sichtbar 36 px, tippbar 44 px (KONVENTIONEN, Abschnitt 7) */
.my-profile__edit-avatar::after {
  position: absolute;
  inset: -0.25rem;
  content: '';
}

.my-profile__edit-avatar:hover {
  transform: scale(1.08);
}

.my-profile__who {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
}

.my-profile__name {
  font-size: clamp(1.5rem, 4vw, 2.25rem);
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.my-profile__meta {
  display: flex;
  flex-direction: column;
  gap: 0.125rem 0.375rem;
  font-size: 0.9375rem;
  opacity: 90%;
}

.my-profile__dot {
  display: none;
}

.my-profile__level {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  align-self: flex-start;
  padding: 0.125rem 0.75rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-on-accent);
  text-decoration: none;
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
}

.my-profile__side {
  display: flex;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
}

.my-profile__pins {
  display: flex;
  gap: 0.5rem;
  margin: 0;
  list-style: none;
}

.my-profile__pin-link {
  display: block;
  width: 3rem;
  height: 3rem;
  transition: transform 150ms ease;
}

.my-profile__pin-link:hover {
  transform: translateY(-2px) rotate(-4deg);
}

.my-profile__edit {
  margin-left: auto;
  text-decoration: none;
}

.my-profile__edit-avatar:focus-visible,
.my-profile__level:focus-visible,
.my-profile__pin-link:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.my-profile__panel {
  min-width: 0;
}

/* Ab Tablet stehen Abzeichen und „Profil bearbeiten“ rechts neben dem Namen */
@media (width >= 48rem) {
  .my-profile__header {
    grid-template-columns: auto 1fr auto;
    padding: 1.75rem 2rem;
  }

  .my-profile__meta {
    flex-flow: row wrap;
  }

  .my-profile__dot {
    display: inline;
  }

  .my-profile__side {
    flex-direction: column;
    grid-column: auto;
    align-items: flex-end;
  }

  .my-profile__edit {
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .my-profile__edit-avatar,
  .my-profile__pin-link {
    transition-duration: 1ms;
  }
}
</style>
