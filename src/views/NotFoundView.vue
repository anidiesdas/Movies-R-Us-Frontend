<script setup lang="ts">
import { RouterLink } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import BrandMascot from '@/components/BrandMascot.vue'
import { t } from '@/i18n'
</script>

<template>
  <section class="not-found-view">
    <BrandMascot class="not-found-view__mascot" pose="panicked" />
    <h1 class="not-found-view__title">{{ t.notFound.title }}</h1>
    <p class="not-found-view__text">{{ t.notFound.text }}</p>
    <RouterLink class="button button--primary" :to="{ name: 'home' }">
      <AppIcon name="home" :size="18" />
      {{ t.notFound.home }}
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
  width: min(16rem, 70%);
}

.not-found-view__title {
  font-size: 1.75rem;
}

.not-found-view__text {
  color: var(--color-text-muted);
}
</style>
