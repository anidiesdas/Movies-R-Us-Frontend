<script setup lang="ts">
import type { MascotPose } from '@/assets/brand/mascot'
import BrandMascot from '@/components/BrandMascot.vue'

const props = withDefaults(defineProps<{ text: string; pose?: MascotPose }>(), { pose: 'thinking' })
</script>

<template>
  <div class="empty-state">
    <BrandMascot class="empty-state__mascot" :pose="props.pose" />
    <p class="empty-state__text">{{ props.text }}</p>
    <slot />
  </div>
</template>

<style scoped>
/* Leerer Zustand: die Fledermaus schaut vorbei, damit leere Flächen freundlich statt kaputt wirken */
.empty-state {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  align-items: center;
  padding: 1.75rem 1.25rem;
  text-align: center;
  background-color: var(--color-surface-muted);
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-card);
}

.empty-state__mascot {
  width: 8rem;
}

.empty-state__text {
  max-width: 28rem;
  color: var(--color-text-muted);
}
</style>
