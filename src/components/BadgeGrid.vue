<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import type { Badge } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import BadgeIcon from '@/components/BadgeIcon.vue'
import { MAX_PINS, pinnedBadges, profileBadges } from '@/composables/useBadgeOrder'
import { useReveal } from '@/composables/useReveal'
import { formatDate } from '@/composables/useFormat'
import { useHeadingLevels } from '@/composables/useNestedPage'
import { localName, t } from '@/i18n'
import { useProgressStore } from '@/stores/progress'

/** So viele Abzeichen stehen im Profil, bevor man alle aufklappt */
const COLLAPSED_COUNT = 12

/** Erreichte Abzeichen im Profil: angepinnte zuerst, dann in der Reihenfolge des Freischaltens */
const progress = useProgressStore()
const heading = useHeadingLevels()
const { vReveal } = useReveal()
const loadFailed = ref(false)
const pinFailed = ref(false)
const busy = ref(false)
const expanded = ref(false)

const earned = computed(() => profileBadges(progress.badges ?? []))
const pinned = computed(() => pinnedBadges(progress.badges ?? []))
const visible = computed(() =>
  expanded.value ? earned.value : earned.value.slice(0, COLLAPSED_COUNT),
)
const full = computed(() => pinned.value.length >= MAX_PINS)

onMounted(() => {
  progress.loadBadges().catch(() => {
    loadFailed.value = true
  })
})

async function togglePin(badge: Badge, event: Event): Promise<void> {
  if (busy.value) {
    return
  }
  const button = event.currentTarget as HTMLButtonElement
  const keys = pinned.value.map((candidate) => candidate.key)
  busy.value = true
  pinFailed.value = false
  try {
    await progress.pinBadges(
      badge.pinPosition === null
        ? [...keys, badge.key]
        : keys.filter((candidate) => candidate !== badge.key),
    )
    // Das Abzeichen wandert an eine andere Stelle; der Tastaturfokus wandert mit
    await nextTick()
    button.focus()
  } catch {
    pinFailed.value = true
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="card badge-grid" aria-labelledby="badge-grid-title">
    <component :is="heading.section" id="badge-grid-title" class="section-title">
      {{ t.badges.profileTitle }}
    </component>
    <p v-if="loadFailed" class="notice notice--error" role="alert">{{ t.badges.error }}</p>
    <template v-else-if="progress.badges">
      <p v-if="earned.length === 0" class="badge-grid__hint">{{ t.badges.profileEmpty }}</p>
      <template v-else>
        <p class="badge-grid__hint" role="status">
          {{ t.badges.pinned(pinned.length, MAX_PINS) }}
          {{ full ? t.badges.pinsFull : t.badges.pinHint }}
        </p>
        <p v-if="pinFailed" class="notice notice--error" role="alert">{{ t.badges.pinError }}</p>
        <ul class="badge-grid__list">
          <li
            v-for="badge in visible"
            :key="badge.key"
            v-reveal
            class="badge-grid__item"
            :class="{ 'badge-grid__item--pinned': badge.pinPosition !== null }"
          >
            <button
              type="button"
              class="badge-grid__pin"
              :aria-pressed="badge.pinPosition !== null"
              :aria-label="t.badges.pin(localName(badge))"
              :title="badge.pinPosition === null ? t.badges.pinTitle : t.badges.unpinTitle"
              :disabled="full && badge.pinPosition === null"
              @click="togglePin(badge, $event)"
            >
              <AppIcon name="pin" :size="18" />
            </button>
            <span class="badge-grid__medal">
              <BadgeIcon :milestone-key="badge.key" :image-url="badge.imageUrl" />
            </span>
            <h3 class="badge-grid__name">{{ localName(badge) }}</h3>
            <time
              v-if="badge.earnedAt"
              class="badge-grid__date"
              :datetime="badge.earnedAt"
              :aria-label="t.badges.earnedOn(formatDate(badge.earnedAt))"
            >
              {{ formatDate(badge.earnedAt) }}
            </time>
          </li>
        </ul>
      </template>
      <div class="badge-grid__actions">
        <button
          v-if="earned.length > COLLAPSED_COUNT"
          type="button"
          class="button button--small"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          {{ expanded ? t.badges.showLess : t.badges.showAll(earned.length) }}
        </button>
        <RouterLink :to="{ name: 'progress', hash: '#badges' }" class="button button--small">
          <AppIcon name="trophy" :size="18" />
          {{ t.badges.toProgress }}
        </RouterLink>
      </div>
    </template>
  </section>
</template>

<style scoped>
.badge-grid {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.badge-grid__hint,
.badge-grid__date {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.badge-grid__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}

.badge-grid__item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: center;
  padding: 1.25rem 0.5rem 0.75rem;
  text-align: center;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-field);
}

.badge-grid__item--pinned {
  border-color: var(--color-accent-700);
}

.badge-grid__pin {
  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--color-text-muted);
  cursor: pointer;
  background-color: transparent;
  background-clip: padding-box;

  /* Kleinerer Kreis, aber 44 px Touch-Ziel */
  border: 0.375rem solid transparent;
  border-radius: 50%;
}

.badge-grid__pin:hover {
  background-color: var(--color-surface-muted);
}

.badge-grid__pin:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: -2px;
}

.badge-grid__pin:disabled {
  cursor: not-allowed;
  background-color: transparent;
  opacity: 40%;
}

.badge-grid__pin[aria-pressed='true'] {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}

.badge-grid__medal {
  inline-size: 4.5rem;
  block-size: 4.5rem;
}

.badge-grid__name {
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  font-weight: 700;
  hyphens: auto;
  overflow-wrap: anywhere;
}

.badge-grid__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
