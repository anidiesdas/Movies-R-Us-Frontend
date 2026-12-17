<script setup lang="ts">
import { RouterLink } from 'vue-router'

import logoIcon from '@/assets/brand/logo-icon-tight.webp'
import AppIcon from '@/components/AppIcon.vue'
import { de } from '@/i18n/de'
</script>

<template>
  <section class="not-found-view">
    <img class="not-found-view__mascot" :src="logoIcon" alt="" width="195" height="240" />
    <h1 class="not-found-view__title">{{ de.notFound.title }}</h1>
    <p class="not-found-view__text">{{ de.notFound.text }}</p>
    <RouterLink class="button button--primary" :to="{ name: 'home' }">
      <AppIcon name="home" :size="18" />
      {{ de.notFound.home }}
    </RouterLink>
  </section>
</template>

<style scoped>
.not-found-view {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: center;
  padding: 3rem 1rem;
  text-align: center;
}

.not-found-view__mascot {
  width: 8rem;
  height: auto;
  opacity: 70%;
  filter: grayscale(100%);
}

.not-found-view__title {
  font-size: 1.75rem;
}

.not-found-view__text {
  color: var(--color-text-muted);
}
</style>
