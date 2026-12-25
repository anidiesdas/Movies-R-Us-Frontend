<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { useApiClient } from '@/api/injection'
import { fetchStatus } from '@/api/status'
import { t } from '@/i18n'

type State = 'checking' | 'online' | 'offline'

const client = useApiClient()
const state = ref<State>('checking')
const version = ref('')

onMounted(async () => {
  try {
    const status = await fetchStatus(client)
    version.value = status.version
    state.value = 'online'
  } catch {
    state.value = 'offline'
  }
})
</script>

<template>
  <p class="backend-status" :class="`backend-status--${state}`" role="status">
    <span class="backend-status__dot" aria-hidden="true" />
    {{ t.backendStatus[state] }}
    <span v-if="state === 'online'" class="backend-status__version">({{ version }})</span>
  </p>
</template>

<style scoped>
.backend-status {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.backend-status__dot {
  width: 0.5rem;
  height: 0.5rem;
  background-color: var(--color-neutral);
  border-radius: 50%;
}

.backend-status--online .backend-status__dot {
  background-color: var(--color-success);
}

.backend-status--offline .backend-status__dot {
  background-color: var(--color-danger);
}
</style>
