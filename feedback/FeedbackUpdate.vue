<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'

import { texts } from './texts'

const props = defineProps<{ count: number }>()
const emit = defineEmits<{ keep: []; discard: []; cancel: [] }>()

const dialog = useTemplateRef('dialog')

onMounted(() => {
  dialog.value?.showModal()
})
</script>

<template>
  <dialog
    ref="dialog"
    class="feedback-update"
    aria-labelledby="feedback-update-title"
    @cancel.prevent="emit('cancel')"
  >
    <h2 id="feedback-update-title" class="feedback-update__title">{{ texts.updateTitle }}</h2>
    <p>{{ texts.updateQuestion(props.count) }}</p>
    <p class="feedback-update__hint">{{ texts.updateHint }}</p>
    <div class="feedback-update__actions">
      <button type="button" class="button button--primary button--small" @click="emit('keep')">
        {{ texts.updateKeep }}
      </button>
      <button type="button" class="button button--danger button--small" @click="emit('discard')">
        {{ texts.updateDiscard }}
      </button>
      <button type="button" class="button button--ghost button--small" @click="emit('cancel')">
        {{ texts.cancel }}
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.feedback-update {
  width: min(28rem, calc(100vw - 2rem));
  padding: 1.25rem;
  margin: auto;
  color: var(--color-text);
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-field);
}

.feedback-update::backdrop {
  background-color: var(--color-scrim);
}

.feedback-update__title {
  margin-bottom: 0.5rem;
  font-size: 1.125rem;
}

.feedback-update__hint {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.feedback-update__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}
</style>
