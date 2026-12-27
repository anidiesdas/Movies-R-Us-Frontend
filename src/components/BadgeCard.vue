<script setup lang="ts">
import { computed } from 'vue'

import type { Badge } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import BadgeIcon from '@/components/BadgeIcon.vue'
import { formatDate } from '@/composables/useFormat'
import { localName, requirementText, t } from '@/i18n'
import { useAvatarStore } from '@/stores/avatar'

/** Ein Abzeichen: Name, was man dafür tun muss, und wie weit man ist */
const props = defineProps<{ badge: Badge }>()

const avatar = useAvatarStore()
const name = computed(() => localName(props.badge))
/** Was man dafür tun muss, z. B. „100 Filme gesehen“ */
const milestone = computed(() => requirementText({ ...props.badge, target: props.badge.goal }))
const rewardNames = computed(() => props.badge.rewards.map((key) => avatar.nameOf(key)).join(', '))
const percent = computed(() =>
  Math.round((Math.min(props.badge.progress, props.badge.goal) / props.badge.goal) * 100),
)
/** Filmreihe: Solange keine angefangen ist, hat das Ziel noch keine Größe */
const noCollectionYet = computed(
  () =>
    props.badge.type === 'COLLECTIONS_COMPLETED' &&
    props.badge.goal === 1 &&
    props.badge.detail === null,
)
const state = computed(() =>
  props.badge.earned ? 'earned' : props.badge.available ? 'open' : 'soon',
)
</script>

<template>
  <article class="badge-card" :class="`badge-card--${state}`">
    <span class="badge-card__medal">
      <BadgeIcon :milestone-key="badge.key" :image-url="badge.imageUrl" :state="state" />
    </span>
    <div class="badge-card__body">
      <h3 class="badge-card__name">
        {{ name }}
        <span v-if="badge.hidden" class="chip">{{ t.badges.hidden }}</span>
      </h3>
      <p class="badge-card__how">
        {{ milestone }}
        <span v-if="badge.xp > 0" class="badge-card__points">{{ t.badges.points(badge.xp) }}</span>
      </p>
      <p v-if="badge.earned && badge.earnedAt" class="badge-card__status">
        {{ t.badges.earnedOn(formatDate(badge.earnedAt)) }}
      </p>
      <p v-else-if="!badge.available" class="badge-card__status">{{ t.badges.comingSoon }}</p>
      <p v-else-if="noCollectionYet" class="badge-card__status">{{ t.badges.noCollection }}</p>
      <template v-else>
        <div
          class="badge-card__bar"
          role="progressbar"
          :aria-label="t.badges.progressLabel(name)"
          aria-valuemin="0"
          :aria-valuemax="badge.goal"
          :aria-valuenow="badge.progress"
          :aria-valuetext="t.badges.progress(badge.progress, badge.goal)"
        >
          <span class="badge-card__fill" :style="{ inlineSize: `${String(percent)}%` }" />
        </div>
        <p class="badge-card__status">
          {{ t.badges.progress(badge.progress, badge.goal) }}
          <template v-if="badge.detail">· {{ t.badges.collectionDetail(badge.detail) }}</template>
        </p>
      </template>
      <p v-if="badge.rewards.length > 0" class="badge-card__reward">
        <AppIcon name="sparkle" :size="14" />
        {{ t.badges.reward(rewardNames) }}
      </p>
    </div>
  </article>
</template>

<style scoped>
.badge-card {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-field);
}

.badge-card__medal {
  flex-shrink: 0;
  inline-size: 4rem;
  block-size: 4rem;
}

.badge-card--earned {
  border-color: var(--color-accent-700);
}

.badge-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.25rem;
  min-inline-size: 0;
}

.badge-card__name {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  align-items: center;
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 700;
}

.badge-card__how,
.badge-card__status {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.badge-card__points {
  margin-inline-start: 0.25rem;
  font-weight: 700;
  color: var(--color-brand-ink);
  white-space: nowrap;
}

.badge-card--soon .badge-card__name {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  align-items: center;
  color: var(--color-text-muted);
}

.badge-card__reward {
  display: flex;
  gap: 0.25rem;
  align-items: center;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-brand-ink);
}

.badge-card__bar {
  height: 0.5rem;
  margin-top: 0.25rem;
  overflow: hidden;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.badge-card__fill {
  display: block;
  height: 100%;
  background-color: var(--color-primary);
  border-radius: inherit;
}
</style>
