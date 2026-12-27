<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

import type { Badge } from '@/api/types'
import AvatarPart from '@/components/AvatarPart.vue'
import BadgeIcon from '@/components/BadgeIcon.vue'
import { formatDate } from '@/composables/useFormat'
import { localName, requirementText, t } from '@/i18n'
import { useAvatarStore } from '@/stores/avatar'

/**
 * Ein Abzeichen in einer Sammlung: Icon und Name. Was man tun muss und wie weit man ist, steht im
 * Tooltip (Zeigen, Antippen oder Tastaturfokus). Ohne `badge` ist es ein verstecktes, das man noch
 * nicht hat.
 */
const props = defineProps<{ badge: Badge | null }>()

/** Abstand des Tooltips zum Bildschirmrand in Bildpunkten */
const EDGE = 8

const avatar = useAvatarStore()
const tooltipId = useId()
const root = ref<HTMLElement | null>(null)
const tooltip = ref<HTMLElement | null>(null)
const open = ref(false)
/** Verschiebung des Tooltips, damit er am Rand nicht aus dem Bildschirm ragt */
const shift = ref(0)

const name = computed(() => (props.badge ? localName(props.badge) : t.badges.secretName))
const state = computed(() => {
  if (!props.badge) {
    return 'secret'
  }
  return props.badge.earned ? 'earned' : props.badge.available ? 'open' : 'soon'
})
const requirement = computed(() =>
  props.badge ? requirementText({ ...props.badge, target: props.badge.goal }) : t.badges.secretHint,
)
/** Teile für den Avatar, die das Abzeichen freischaltet; ohne geladene Teile fehlt nur das Bild */
const rewards = computed(() =>
  (props.badge?.rewards ?? []).map((key) => ({
    key,
    name: avatar.nameOf(key),
    category: avatar.cosmetics.find((cosmetic) => cosmetic.key === key)?.category ?? null,
  })),
)
const percent = computed(() =>
  props.badge
    ? Math.round((Math.min(props.badge.progress, props.badge.goal) / props.badge.goal) * 100)
    : 0,
)
/** Filmreihe: Solange keine angefangen ist, hat das Ziel noch keine Größe */
const noCollectionYet = computed(
  () =>
    props.badge?.type === 'COLLECTIONS_COMPLETED' &&
    props.badge.goal === 1 &&
    props.badge.detail === null,
)

async function show(): Promise<void> {
  if (open.value) {
    return
  }
  shift.value = 0
  open.value = true
  await nextTick()
  const box = tooltip.value?.getBoundingClientRect()
  if (box) {
    const right = document.documentElement.clientWidth - EDGE
    shift.value = Math.max(EDGE - box.left, Math.min(0, right - box.right))
  }
}

function hide(): void {
  open.value = false
}

function onPointerDown(event: PointerEvent): void {
  if (!root.value?.contains(event.target as Node)) {
    hide()
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    hide()
  }
}

function stopListening(): void {
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeydown)
}

// Am Handy schließt ein Tipp daneben, mit der Maus geöffnete schließt auch Escape
watch(open, (isOpen) => {
  if (isOpen) {
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeydown)
  } else {
    stopListening()
  }
})
onBeforeUnmount(stopListening)

// Auf der ganzen Kachel statt am Knopf, damit der Tooltip offen bleibt, wenn man mit der Maus
// hineinfährt; die Tastatur öffnet ihn über den Knopf
onMounted(() => {
  root.value?.addEventListener('mouseenter', () => void show())
  root.value?.addEventListener('mouseleave', hide)
})
</script>

<template>
  <div ref="root" class="badge-tile" :class="`badge-tile--${state}`">
    <button
      type="button"
      class="badge-tile__button"
      :aria-describedby="tooltipId"
      @focus="show"
      @blur="hide"
      @click="show"
    >
      <span class="badge-tile__medal">
        <BadgeIcon
          v-if="badge"
          :milestone-key="badge.key"
          :image-url="badge.imageUrl"
          :state="badge.earned ? 'earned' : badge.available ? 'open' : 'soon'"
        />
        <span v-else class="badge-tile__secret" aria-hidden="true">?</span>
      </span>
      <span class="badge-tile__name">{{ name }}</span>
    </button>

    <div
      v-show="open"
      :id="tooltipId"
      ref="tooltip"
      class="badge-tile__tooltip"
      role="tooltip"
      :style="{ '--badge-tile-shift': `${String(shift)}px` }"
    >
      <div class="badge-tile__box">
        <p class="badge-tile__how">{{ requirement }}</p>
        <template v-if="badge">
          <p v-if="badge.earned && badge.earnedAt" class="badge-tile__status">
            {{ t.badges.earnedOn(formatDate(badge.earnedAt)) }}
          </p>
          <p v-else-if="!badge.available" class="badge-tile__status">{{ t.badges.comingSoon }}</p>
          <p v-else-if="noCollectionYet" class="badge-tile__status">
            {{ t.badges.noCollection }}
          </p>
          <template v-else>
            <span class="badge-tile__bar" aria-hidden="true">
              <span class="badge-tile__fill" :style="{ inlineSize: `${String(percent)}%` }" />
            </span>
            <p class="badge-tile__status">
              {{ t.badges.progress(badge.progress, badge.goal) }}
              <template v-if="badge.detail">
                · {{ t.badges.collectionDetail(badge.detail) }}
              </template>
            </p>
          </template>
          <p v-if="badge.xp > 0" class="badge-tile__points">{{ t.badges.points(badge.xp) }}</p>
          <div v-if="rewards.length > 0" class="badge-tile__rewards">
            <p class="badge-tile__status">
              {{ badge.earned ? t.badges.rewardsUnlocked : t.badges.rewards }}
            </p>
            <ul class="badge-tile__list">
              <li v-for="reward in rewards" :key="reward.key" class="badge-tile__reward">
                <span v-if="reward.category" class="badge-tile__part" aria-hidden="true">
                  <!-- Erst beim Öffnen zeichnen, sonst lädt die Seite alle Bilder auf einmal -->
                  <AvatarPart
                    v-if="open"
                    :category="reward.category"
                    :cosmetic-key="reward.key"
                    :skin-tone="avatar.skinTone"
                    :hair-color="avatar.hairColor"
                    :eye-color="avatar.eyeColor"
                  />
                </span>
                <span>{{ reward.name }}</span>
              </li>
            </ul>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.badge-tile {
  position: relative;
}

.badge-tile__button {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  align-items: center;
  inline-size: 100%;
  padding: 0.5rem 0.25rem;
  font: inherit;
  color: inherit;
  cursor: help;
  background: none;
  border: 0;
  border-radius: var(--radius-field);
}

.badge-tile__button:hover {
  background-color: var(--color-surface-muted);
}

.badge-tile__button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.badge-tile__medal {
  inline-size: 5rem;
  block-size: 5rem;
}

.badge-tile__secret {
  display: flex;
  align-items: center;
  justify-content: center;
  inline-size: 100%;
  block-size: 100%;
  font-family: var(--font-display);
  font-size: 1.75rem;
  color: var(--color-text-muted);
  background-color: var(--color-surface-muted);
  border: 2px dashed var(--color-border);
  border-radius: 50%;
}

.badge-tile__name {
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  overflow-wrap: anywhere;
}

.badge-tile--open .badge-tile__name,
.badge-tile--soon .badge-tile__name,
.badge-tile--secret .badge-tile__name {
  font-weight: 500;
  color: var(--color-text-muted);
}

/* Schließt direkt an, damit man mit der Maus vom Abzeichen in den Tooltip kommt */
.badge-tile__tooltip {
  position: absolute;
  inset-block-start: 100%;
  inset-inline-start: 50%;
  z-index: 5;
  inline-size: 15rem;
  padding-block-start: 0.25rem;
  transform: translateX(calc(-50% + var(--badge-tile-shift, 0px)));
}

.badge-tile__box {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.75rem;
  font-size: 0.875rem;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-field);
  box-shadow: var(--shadow-card);
}

.badge-tile__how {
  font-weight: 600;
}

.badge-tile__status {
  color: var(--color-text-muted);
}

.badge-tile__points {
  font-weight: 700;
  color: var(--color-brand-ink);
}

.badge-tile__rewards {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding-block-start: 0.5rem;
  border-block-start: 1px solid var(--color-border);
}

.badge-tile__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
  gap: 0.5rem;
}

.badge-tile__reward {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: center;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  overflow-wrap: anywhere;
}

/* Heller Grund auch im dunklen Design, sonst gehen dunkle Teile darin unter */
.badge-tile__part {
  inline-size: 4rem;
  block-size: 4rem;
  overflow: hidden;
  background-color: var(--color-neutral-100);
  border-radius: var(--radius-field);
}

/* Noch nicht freigeschaltet: grau wie das Abzeichen selbst (BadgeIcon) */
.badge-tile--open .badge-tile__part,
.badge-tile--soon .badge-tile__part {
  opacity: 55%;
  filter: grayscale(1);
}

.badge-tile--open .badge-tile__reward,
.badge-tile--soon .badge-tile__reward {
  color: var(--color-text-muted);
}

.badge-tile__bar {
  display: block;
  block-size: 0.5rem;
  overflow: hidden;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.badge-tile__fill {
  display: block;
  block-size: 100%;
  background-color: var(--color-primary);
  border-radius: inherit;
}
</style>
