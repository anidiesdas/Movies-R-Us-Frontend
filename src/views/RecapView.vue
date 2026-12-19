<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { de } from '@/i18n/de'

const props = defineProps<{ period: string }>()
</script>

<template>
  <PagePlaceholder page="recap">
    <p class="card recap-view__period">{{ de.pages.recap.period(props.period) }}</p>
  </PagePlaceholder>
</template>

<style scoped>
.recap-view__period {
  font-weight: 700;
}
</style>
