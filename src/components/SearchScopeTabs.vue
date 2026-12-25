<script setup lang="ts">
import { nextTick, ref } from 'vue'

import { t } from '@/i18n'
import type { SearchScope } from '@/stores/search'

/**
 * Reiter der Suche nach dem WAI-ARIA-Muster „Tabs“: Pfeiltasten, Pos1 und Ende wechseln den
 * Bereich, nur der aktive Reiter ist per Tab-Taste erreichbar.
 */
const props = defineProps<{
  scopes: readonly SearchScope[]
  /** Trefferzahl je Bereich; `null`, solange sie noch lädt */
  counts: Partial<Record<SearchScope, number | null>>
  /** Präfix für die IDs von Reitern und Bereichen */
  idPrefix: string
}>()

const model = defineModel<SearchScope>({ required: true })

const tabs = ref<HTMLButtonElement[]>([])

function tabId(scope: SearchScope): string {
  return `${props.idPrefix}-tab-${scope}`
}

function panelId(scope: SearchScope): string {
  return `${props.idPrefix}-panel-${scope}`
}

function label(scope: SearchScope): string {
  const count = props.counts[scope]
  const name = t.search.scopes[scope]
  return count === null || count === undefined ? name : t.search.count(name, count)
}

async function select(index: number): Promise<void> {
  const count = props.scopes.length
  const scope = props.scopes[(index + count) % count]
  if (!scope) {
    return
  }
  model.value = scope
  await nextTick()
  tabs.value.find((tab) => tab.id === tabId(scope))?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  const current = props.scopes.indexOf(model.value)
  const targets: Record<string, number> = {
    ArrowRight: current + 1,
    ArrowLeft: current - 1,
    Home: 0,
    End: props.scopes.length - 1,
  }
  const target = targets[event.key]
  if (target !== undefined) {
    event.preventDefault()
    void select(target)
  }
}
</script>

<template>
  <div class="search-scope-tabs" role="tablist" :aria-label="t.search.scopesLabel">
    <button
      v-for="scope in props.scopes"
      :id="tabId(scope)"
      :key="scope"
      ref="tabs"
      type="button"
      role="tab"
      class="search-scope-tabs__tab"
      :class="{ 'search-scope-tabs__tab--active': model === scope }"
      :aria-selected="model === scope"
      :aria-controls="panelId(scope)"
      :aria-label="label(scope)"
      :tabindex="model === scope ? 0 : -1"
      @click="model = scope"
      @keydown="onKeydown"
    >
      {{ t.search.scopes[scope] }}
      <span
        v-if="props.counts[scope] !== null && props.counts[scope] !== undefined"
        class="search-scope-tabs__count"
        aria-hidden="true"
      >
        {{ props.counts[scope] }}
      </span>
    </button>
  </div>
</template>

<style scoped>
.search-scope-tabs {
  display: flex;
  gap: 0.375rem;
  max-width: 100%;
  padding-bottom: 0.25rem;
  overflow-x: auto;
}

.search-scope-tabs__tab {
  display: inline-flex;
  flex-shrink: 0;
  gap: 0.5rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  font: inherit;
  font-weight: 700;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface-muted);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
}

.search-scope-tabs__tab:hover {
  border-color: var(--color-primary);
}

.search-scope-tabs__tab:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.search-scope-tabs__tab--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.search-scope-tabs__count {
  min-width: 1.5rem;
  padding: 0 0.375rem;
  font-size: 0.8125rem;
  line-height: 1.5rem;
  color: var(--color-text);
  text-align: center;
  background-color: var(--color-surface);
  border-radius: var(--radius-button);
}
</style>
