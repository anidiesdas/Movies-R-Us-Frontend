<script setup lang="ts">
import { ref, useId, watch } from 'vue'

import { de } from '@/i18n/de'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    text: string
    confirmLabel: string
    danger?: boolean
    busy?: boolean
    error?: string | null
  }>(),
  { danger: false, busy: false, error: null },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

watch(
  () => props.open,
  (open) => {
    const element = dialog.value
    if (!element) {
      return
    }
    if (open && !element.open) {
      element.showModal()
    } else if (!open && element.open) {
      element.close()
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <dialog
    ref="dialog"
    class="confirm-dialog"
    :aria-labelledby="titleId"
    @cancel.prevent="emit('cancel')"
  >
    <form class="confirm-dialog__body" method="dialog" @submit.prevent="emit('confirm')">
      <h2 :id="titleId" class="confirm-dialog__title">{{ props.title }}</h2>
      <p class="confirm-dialog__text">{{ props.text }}</p>
      <slot />
      <p v-if="props.error" class="notice notice--error" role="alert">{{ props.error }}</p>
      <div class="confirm-dialog__actions">
        <button type="button" class="button button--ghost" @click="emit('cancel')">
          {{ de.common.cancel }}
        </button>
        <button
          type="submit"
          class="button"
          :class="props.danger ? 'button--danger' : 'button--primary'"
          :disabled="props.busy"
        >
          {{ props.confirmLabel }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.confirm-dialog {
  width: min(28rem, calc(100vw - 2rem));
  padding: 0;
  margin: auto;
  color: var(--color-text);
  background-color: var(--color-surface-raised);
  border: 0;
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-lift);
}

.confirm-dialog::backdrop {
  background-color: var(--color-scrim);
}

.confirm-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
}

.confirm-dialog__title {
  font-size: 1.25rem;
}

.confirm-dialog__text {
  color: var(--color-text-muted);
}

.confirm-dialog__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
}
</style>
