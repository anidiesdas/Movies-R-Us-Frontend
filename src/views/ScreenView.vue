<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { t } from '@/i18n'

const props = defineProps<{ code: string }>()
</script>

<template>
  <PagePlaceholder page="screen">
    <p class="card screen-view__code">{{ t.pages.screen.code(props.code) }}</p>
  </PagePlaceholder>
</template>

<style scoped>
.screen-view__code {
  font-family: var(--font-display);
  font-size: 2rem;
  text-align: center;
  letter-spacing: 0.2em;
}
</style>
