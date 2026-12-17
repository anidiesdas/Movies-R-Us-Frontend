<script setup lang="ts">
import { de } from '@/i18n/de'
</script>

<template>
  <section class="home-view">
    <h1 class="home-view__title">{{ de.home.title }}</h1>
    <p class="home-view__intro">{{ de.home.intro }}</p>
  </section>
</template>

<style scoped>
.home-view {
  max-width: 40rem;
  margin: 2rem auto;
  text-align: center;
}

.home-view__title {
  font-size: 1.75rem;
  font-weight: 800;
  color: var(--color-primary);
}

.home-view__intro {
  margin-top: 0.75rem;
  color: var(--color-text-muted);
}
</style>
