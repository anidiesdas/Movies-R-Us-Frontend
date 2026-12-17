<script setup lang="ts">
import logoIcon from '@/assets/brand/logo-icon-tight.webp'

const props = defineProps<{ text: string }>()
</script>

<template>
  <div class="empty-state">
    <img class="empty-state__mascot" :src="logoIcon" alt="" />
    <p class="empty-state__text">{{ props.text }}</p>
    <slot />
  </div>
</template>

<style scoped>
/* Leerer Zustand: der Wolf schaut vorbei, damit leere Flächen freundlich statt kaputt wirken */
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
  width: 4.5rem;
  height: auto;
}

.empty-state__text {
  max-width: 28rem;
  color: var(--color-text-muted);
}
</style>
