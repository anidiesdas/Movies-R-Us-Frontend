<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { t } from '@/i18n'

const props = defineProps<{ period: string }>()
</script>

<template>
  <PagePlaceholder page="recap">
    <p class="card recap-view__period">{{ t.pages.recap.period(props.period) }}</p>
  </PagePlaceholder>
</template>

<style scoped>
.recap-view__period {
  font-weight: 700;
}
</style>
