<script setup lang="ts">
import { RouterView } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import BackendStatus from '@/components/BackendStatus.vue'
</script>

<template>
  <div class="app-shell">
    <AppHeader />
    <main class="app-shell__main">
      <RouterView />
    </main>
    <footer class="app-shell__footer">
      <BackendStatus />
    </footer>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.app-shell__main {
  flex: 1;
  padding: 1rem;
}

.app-shell__footer {
  padding: 0.5rem 1rem;
}
</style>
