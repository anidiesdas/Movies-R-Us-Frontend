<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import type { Badge, BadgeCategory } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import BadgeCard from '@/components/BadgeCard.vue'
import BrandMascot from '@/components/BrandMascot.vue'
import { t } from '@/i18n'
import { useProgressStore } from '@/stores/progress'

/** Jede Welt hat zehn Felder; jedes fünfte ist ein Belohnungsfeld (Backend-CLAUDE.md) */
const FIELDS_PER_WORLD = 10
const REWARD_EVERY = 5
/** Reihenfolge der Gruppen wie im Backend (`BadgeCategory`) */
const BADGE_CATEGORIES: BadgeCategory[] = ['MOVIES', 'VARIETY', 'MOMENTS', 'SOCIAL']

const progress = useProgressStore()
const route = useRoute()
const error = ref<string | null>(null)
const badgesError = ref<string | null>(null)

onMounted(() => {
  progress.load().catch(() => {
    error.value = t.progress.error
  })
  progress
    .loadBadges()
    .then(async () => {
      // Aus der Meldung „Abzeichen: …“ kommend: erst nach dem Laden gibt es den Abschnitt
      if (route.hash === '#badges') {
        await nextTick()
        document.getElementById('badges')?.scrollIntoView({ block: 'start' })
      }
    })
    .catch(() => {
      badgesError.value = t.badges.error
    })
})

/** Abzeichen je Gruppe; erhaltene zuerst, dann die, bei denen man am weitesten ist */
const badgeGroups = computed(() => {
  const list = progress.badges ?? []
  return BADGE_CATEGORIES.map((category) => ({
    category,
    badges: list.filter((badge) => badge.category === category).sort(compareBadges),
  })).filter((group) => group.badges.length > 0)
})

const earnedCount = computed(() => (progress.badges ?? []).filter((badge) => badge.earned).length)

function compareBadges(a: Badge, b: Badge): number {
  return rank(a) - rank(b)
}

/** Erhalten vor offen vor „kommt bald“; die Reihenfolge des Backends bleibt sonst erhalten */
function rank(badge: Badge): number {
  return badge.earned ? 0 : badge.available ? 1 : 2
}

const current = computed(() => progress.progress)

/** Anteil am Weg zum nächsten Level in Prozent (0–100) */
const percent = computed(() => {
  const value = current.value
  if (!value || value.nextLevelXp === null) {
    return 100
  }
  const span = value.nextLevelXp - value.levelXp
  return span <= 0 ? 100 : Math.round(((value.xp - value.levelXp) / span) * 100)
})

/** Die zehn Felder der aktuellen Welt mit ihrem Level und Zustand */
const fields = computed(() => {
  const value = current.value
  if (!value) {
    return []
  }
  const first = (value.worldNumber - 1) * FIELDS_PER_WORLD + 1
  return Array.from({ length: FIELDS_PER_WORLD }, (_, index) => {
    const level = first + index
    return {
      level,
      reward: level % REWARD_EVERY === 0,
      state: level < value.level ? 'done' : level === value.level ? 'current' : 'open',
    } as const
  })
})

function stateText(state: 'done' | 'current' | 'open'): string {
  return state === 'done'
    ? t.progress.fieldDone
    : state === 'current'
      ? t.progress.fieldCurrent
      : t.progress.fieldOpen
}
</script>

<template>
  <div class="progress-view">
    <header class="progress-view__header">
      <div>
        <h1>{{ t.progress.title }}</h1>
        <p class="progress-view__intro">{{ t.progress.intro }}</p>
      </div>
      <BrandMascot class="progress-view__mascot" pose="hero" />
    </header>

    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>

    <template v-if="current">
      <section class="card progress-view__level" aria-labelledby="progress-level">
        <p id="progress-level" class="progress-view__number">
          <AppIcon name="trophy" :size="28" />
          {{ t.progress.level(current.level) }}
        </p>
        <p class="progress-view__xp">{{ t.progress.xpTotal(current.xp) }}</p>
        <div
          class="progress-view__bar"
          role="progressbar"
          :aria-label="t.progress.barLabel"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="percent"
        >
          <span class="progress-view__fill" :style="{ inlineSize: `${String(percent)}%` }" />
        </div>
        <p class="progress-view__next">
          {{
            current.nextLevelXp === null
              ? t.progress.maxLevel
              : t.progress.toNext(current.nextLevelXp - current.xp, current.level + 1)
          }}
        </p>
      </section>

      <section class="card progress-view__world" aria-labelledby="progress-world">
        <h2 id="progress-world" class="section-title">
          {{ t.progress.world(current.worldNumber, current.worldName) }}
        </h2>
        <ol class="progress-view__board" :aria-label="t.progress.boardLabel(current.worldName)">
          <li
            v-for="field in fields"
            :key="field.level"
            class="progress-view__field"
            :class="[
              `progress-view__field--${field.state}`,
              { 'progress-view__field--reward': field.reward },
            ]"
            :aria-current="field.state === 'current' ? 'step' : undefined"
          >
            <span class="progress-view__field-number">{{ field.level }}</span>
            <AppIcon v-if="field.reward" name="sparkle" :size="16" />
            <span class="visually-hidden">
              {{ t.progress.field(field.level) }}, {{ stateText(field.state) }}
              <template v-if="field.reward">, {{ t.progress.rewardField }}</template>
            </span>
          </li>
        </ol>
      </section>
    </template>

    <section id="badges" class="card progress-view__badges" aria-labelledby="progress-badges">
      <h2 id="progress-badges" class="section-title">{{ t.badges.title }}</h2>
      <p class="progress-view__intro">{{ t.badges.intro }}</p>
      <p v-if="badgesError" class="notice notice--error" role="alert">{{ badgesError }}</p>
      <template v-if="progress.badges">
        <p class="progress-view__summary">
          {{ t.badges.summary(earnedCount, progress.badges.length) }}
        </p>
        <section
          v-for="group in badgeGroups"
          :key="group.category"
          class="progress-view__badge-group"
          :aria-labelledby="`badges-${group.category}`"
        >
          <h3 :id="`badges-${group.category}`" class="progress-view__group-title">
            {{ t.badges.categories[group.category] }}
          </h3>
          <ul class="progress-view__badge-list">
            <li v-for="badge in group.badges" :key="badge.key">
              <BadgeCard :badge="badge" />
            </li>
          </ul>
        </section>
        <p class="progress-view__later">{{ t.badges.hiddenLater }}</p>
      </template>
    </section>

    <section class="card" aria-labelledby="progress-how">
      <h2 id="progress-how" class="section-title">{{ t.progress.howTitle }}</h2>
      <ul class="progress-view__how">
        <li v-for="item in t.progress.how" :key="item.action" class="progress-view__how-item">
          <span>{{ item.action }}</span>
          <strong class="progress-view__points">{{ t.xp.gained(item.points) }}</strong>
        </li>
      </ul>
      <p class="progress-view__later">{{ t.progress.later }}</p>
      <RouterLink :to="{ name: 'avatar' }" class="button">
        <AppIcon name="user" :size="18" />
        {{ t.tracker.editAvatar }}
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.progress-view {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.progress-view__header {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
}

.progress-view__mascot {
  width: clamp(6rem, 24vw, 9rem);
}

.progress-view__intro,
.progress-view__xp,
.progress-view__next,
.progress-view__later {
  color: var(--color-text-muted);
}

.progress-view__level {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.progress-view__number {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  font-family: var(--font-display);
  font-size: 1.75rem;
  color: var(--color-brand-ink);
}

.progress-view__bar {
  height: 0.875rem;
  overflow: hidden;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.progress-view__fill {
  display: block;
  height: 100%;
  background-color: var(--color-accent);
  border-radius: inherit;
  transition: inline-size 400ms ease-out;
}

.progress-view__board {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.5rem;
  padding: 0;
  margin-top: 0.75rem;
  list-style: none;
}

.progress-view__field {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  font-weight: 700;
  color: var(--color-text-muted);
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-field);
}

.progress-view__field--done {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border: 2px solid var(--color-primary);
}

.progress-view__field--current {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border: 2px solid var(--color-accent-700);
  box-shadow: var(--shadow-card);
}

.progress-view__field--reward.progress-view__field--open {
  border-color: var(--color-accent-700);
}

.progress-view__badges {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  scroll-margin-top: 5rem;
}

.progress-view__summary {
  font-weight: 700;
  color: var(--color-brand-ink);
}

.progress-view__group-title {
  margin-bottom: 0.5rem;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.progress-view__badge-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}

.progress-view__how {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  margin: 0.75rem 0;
  list-style: none;
}

.progress-view__how-item {
  display: flex;
  gap: 1rem;
  justify-content: space-between;
}

.progress-view__points {
  color: var(--color-brand-ink);
  white-space: nowrap;
}

.progress-view__later {
  margin-bottom: 0.75rem;
}

@media (prefers-reduced-motion: reduce) {
  .progress-view__fill {
    transition: none;
  }
}
</style>
