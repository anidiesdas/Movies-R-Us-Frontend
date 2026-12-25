<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { t } from '@/i18n'

const props = defineProps<{ code: string }>()
</script>

<template>
  <PagePlaceholder page="remote">
    <p class="card remote-view__code">{{ t.pages.remote.code(props.code) }}</p>
  </PagePlaceholder>
</template>

<style scoped>
.remote-view__code {
  font-weight: 700;
  text-align: center;
  letter-spacing: 0.15em;
}
</style>
