<script setup lang="ts">
import { ref } from 'vue'

import type { FeedbackComment } from './comment'
import { deviceOf, DEVICES } from './devices'
import { texts } from './texts'

const props = defineProps<{
  comment: FeedbackComment
  author: string
  active: boolean
  editable: boolean
  removable: boolean
}>()
const emit = defineEmits<{ show: []; toggle: []; remove: [] }>()

const confirming = ref(false)

/** Löschen erst beim zweiten Klick */
function remove(): void {
  if (confirming.value) {
    emit('remove')
  }
  confirming.value = !confirming.value
}
</script>

<template>
  <li
    :id="`comment-entry-${props.comment.id}`"
    class="feedback-entry"
    :class="{ 'feedback-entry--active': props.active }"
  >
    <button type="button" class="feedback-entry__show" :title="texts.jump" @click="emit('show')">
      <span
        class="feedback-entry__number"
        :class="props.comment.light && `feedback-entry__number--${props.comment.light}`"
        >{{ props.comment.number }}</span
      >
      <span class="feedback-entry__label">{{ props.comment.target.label }}</span>
      <span class="feedback-entry__meta">
        {{ props.author }} · {{ texts.kinds[props.comment.kind] }} ·
        {{ props.comment.target.route }} · {{ DEVICES[deviceOf(props.comment.target)].name }}
      </span>
    </button>
    <p class="feedback-entry__text">{{ props.comment.text }}</p>
    <p class="feedback-entry__light">
      {{ props.comment.light ? texts.lights[props.comment.light] : texts.collected }}
    </p>
    <div v-if="props.editable" class="feedback-entry__actions">
      <button type="button" class="button button--ghost button--small" @click="emit('toggle')">
        {{ props.comment.status === 'open' ? texts.done : texts.reopen }}
      </button>
      <button
        v-if="props.removable"
        type="button"
        class="button button--ghost button--small"
        @click="remove"
      >
        {{ confirming ? texts.removeSure : texts.remove }}
      </button>
    </div>
  </li>
</template>

<style scoped>
.feedback-entry {
  position: relative;
  padding: 0.75rem;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-field);
}

.feedback-entry--active {
  border-color: var(--color-link);
  box-shadow: var(--shadow-card);
}

.feedback-entry__show {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0 0.625rem;
  align-items: center;
  width: 100%;
  min-height: 2.75rem;
  font: inherit;
  color: inherit;
  text-align: start;
  cursor: pointer;
}

/* Die ganze Karte springt zum Element, nicht nur der Titel */
.feedback-entry__show::after {
  position: absolute;
  inset: 0;
  content: '';
}

.feedback-entry:hover {
  border-color: var(--color-link);
}

.feedback-entry__number {
  display: grid;
  grid-row: span 2;
  place-items: center;
  min-width: 1.75rem;
  height: 1.75rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-radius: 50% 50% 50% 0;
}

/* Ampel von Claude */
.feedback-entry__number--red {
  background-color: var(--color-danger);
}

.feedback-entry__number--yellow {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}

.feedback-entry__number--green {
  background-color: var(--color-success);
}

.feedback-entry__label {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.feedback-entry__meta {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

.feedback-entry__text {
  margin-block: 0.5rem 0.25rem;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.feedback-entry__light {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.feedback-entry__actions {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  width: fit-content;
  margin-inline: -0.875rem;
}
</style>
