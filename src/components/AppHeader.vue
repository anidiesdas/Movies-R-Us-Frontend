<script setup lang="ts">
import { RouterLink } from 'vue-router'

import logoWordmark from '@/assets/brand/logo-wordmark.webp'
import { de } from '@/i18n/de'
</script>

<template>
  <header class="app-header">
    <RouterLink to="/" class="app-header__home">
      <img :src="logoWordmark" :alt="de.app.logoAlt" class="app-header__logo" />
    </RouterLink>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  padding: 0.5rem 1rem;
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-neutral-300);
}

.app-header__logo {
  width: auto;
  height: 3rem;
}
</style>
