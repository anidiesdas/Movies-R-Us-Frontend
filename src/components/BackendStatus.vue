<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { useApiClient } from '@/api/injection'
import { fetchStatus } from '@/api/status'
import { t } from '@/i18n'

type State = 'checking' | 'online' | 'offline'

const client = useApiClient()
const state = ref<State>('checking')
const version = ref('')
const label = computed(() =>
  state.value === 'online'
    ? `${t.backendStatus.online} (${version.value})`
    : t.backendStatus[state.value],
)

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
  <!-- Läuft alles, steht nur der Punkt da (Text für Screenreader und als Tooltip); bei einer
       Störung steht der Text sichtbar daneben -->
  <p
    class="backend-status"
    :class="`backend-status--${state}`"
    role="status"
    :title="state === 'offline' ? undefined : label"
  >
    <span class="backend-status__dot" aria-hidden="true" />
    <span :class="{ 'visually-hidden': state !== 'offline' }">{{ label }}</span>
  </p>
</template>

<style scoped>
.backend-status {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  align-self: flex-start;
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

.backend-status--offline {
  color: var(--color-danger-text);
}

.backend-status--offline .backend-status__dot {
  background-color: var(--color-danger);
}
</style>
