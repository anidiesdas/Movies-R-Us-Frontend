<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import BrandMascot from '@/components/BrandMascot.vue'
import { t } from '@/i18n'
import { useProgressStore } from '@/stores/progress'

/** Kurze Meldung „+10 XP“ nach einer Aktion, bei einem Aufstieg mit dem neuen Level */
const progress = useProgressStore()
</script>

<template>
  <div class="xp-toast" role="status" aria-live="polite">
    <p v-if="progress.lastGain !== null" class="xp-toast__card">
      <BrandMascot v-if="progress.levelUp !== null" class="xp-toast__mascot" pose="cheering" />
      <AppIcon v-else name="sparkle" :size="18" />
      <span class="xp-toast__points">{{ t.xp.gained(progress.lastGain) }}</span>
      <span v-if="progress.levelUp !== null" class="xp-toast__level">
        {{ t.xp.levelUp(progress.levelUp) }}
      </span>
      <button
        type="button"
        class="xp-toast__close"
        :aria-label="t.xp.dismiss"
        :title="t.xp.dismiss"
        @click="progress.dismiss()"
      >
        <AppIcon name="close" :size="16" />
      </button>
    </p>
  </div>
</template>

<style scoped>
.xp-toast {
  position: fixed;
  right: 0;
  bottom: calc(var(--layout-tab-bar-height) + env(safe-area-inset-bottom) + 1.75rem);
  left: 0;
  z-index: 60;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.xp-toast__card {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.5rem 0.5rem 0.5rem 1rem;
  font-weight: 700;
  color: var(--color-on-accent);
  pointer-events: auto;
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
  box-shadow: var(--shadow-lift);
  animation: xp-toast-in 240ms ease-out;
}

.xp-toast__mascot {
  width: 3rem;
  margin: -0.375rem 0 -0.375rem -0.5rem;
}

.xp-toast__level {
  font-weight: 600;
}

.xp-toast__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  color: inherit;
  background: none;
  border: 0;
  border-radius: var(--radius-button);
}

.xp-toast__close:focus-visible {
  outline: 3px solid var(--color-focus);
}

@keyframes xp-toast-in {
  from {
    opacity: 0%;
    transform: translateY(0.75rem);
  }
}

@media (width >= 48rem) {
  .xp-toast {
    bottom: 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .xp-toast__card {
    animation: none;
  }
}
</style>
