<script setup lang="ts">
import { useId } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import { t } from '@/i18n'

const props = withDefaults(
  defineProps<{
    label: string
    placeholder: string
    /** `compact` für die Kopfzeile: niedriger, mit Rand statt Schatten */
    size?: 'large' | 'compact'
  }>(),
  { size: 'large' },
)

const model = defineModel<string>({ required: true })

const id = useId()
</script>

<template>
  <div class="search-field" :class="`search-field--${props.size}`" role="search">
    <AppIcon class="search-field__icon" name="search" :size="props.size === 'compact' ? 18 : 22" />
    <label class="search-field__label" :for="id">
      <span class="visually-hidden">{{ props.label }}</span>
      <input
        :id="id"
        v-model="model"
        class="search-field__input"
        type="search"
        autocomplete="off"
        enterkeyhint="search"
        :placeholder="props.placeholder"
      />
    </label>
    <button
      v-if="model"
      type="button"
      class="search-field__clear"
      :aria-label="t.home.clearSearch"
      @click="model = ''"
    >
      <AppIcon name="close" :size="18" />
    </button>
  </div>
</template>

<style scoped>
.search-field__label {
  display: contents;
}

.search-field {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}

.search-field__icon {
  position: absolute;
  left: 1.125rem;
  color: var(--color-primary);
  pointer-events: none;
}

.search-field__input {
  width: 100%;
  min-height: 3.5rem;
  padding: 0.75rem 3.25rem;
  font: inherit;
  font-size: 1.0625rem;
  color: var(--color-text);
  appearance: none;
  background-color: var(--color-surface-raised);
  border: 2px solid transparent;
  border-radius: var(--radius-button);
  box-shadow: var(--shadow-lift);
}

/* Sichtbarer Fokus mit genug Kontrast; Gelb allein wäre auf Weiß kaum zu sehen */
.search-field__input:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 0;
  border-color: var(--color-focus);
}

.search-field__input::-webkit-search-cancel-button {
  display: none;
}

.search-field__clear {
  position: absolute;
  right: 0.375rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--color-text-muted);
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: 50%;
}

.search-field--compact .search-field__icon {
  left: 0.875rem;
}

.search-field--compact .search-field__input {
  min-height: 2.75rem;
  padding: 0.5rem 2.75rem;
  font-size: 1rem;
  border-color: var(--color-border-field);
  box-shadow: none;
}

.search-field--compact .search-field__clear {
  right: 0.125rem;
}
</style>
