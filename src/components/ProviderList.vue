<script setup lang="ts">
import { computed, useId } from 'vue'

import type { Provider, Providers } from '@/api/types'
import { countryName } from '@/composables/useFormat'
import { de } from '@/i18n/de'

const props = withDefaults(
  defineProps<{
    providers: Providers | null
    loading: boolean
    error: string | null
    myServices?: number[]
  }>(),
  { myServices: () => [] },
)

const country = defineModel<string>('country', { required: true })

const selectId = useId()

/** Logos sind Schmuck neben dem Namen; lädt eines nicht, verschwindet es */
function hideBroken(event: Event): void {
  ;(event.target as HTMLImageElement).hidden = true
}
const headingId = useId()

type Kind = 'flatrate' | 'rent' | 'buy'
const KINDS: Kind[] = ['flatrate', 'rent', 'buy']

const groups = computed(() => {
  const providers = props.providers
  if (!providers) {
    return []
  }
  return KINDS.map((kind) => ({ kind, items: sortMineFirst(providers[kind]) })).filter(
    (group) => group.items.length > 0,
  )
})

const countries = computed(() => {
  const codes = new Set([country.value, ...(props.providers?.availableCountries ?? [])])
  return [...codes].sort((a, b) => countryName(a).localeCompare(countryName(b), 'de'))
})

function isMine(provider: Provider): boolean {
  return props.myServices.includes(provider.id)
}

function sortMineFirst(items: Provider[]): Provider[] {
  return [...items].sort((a, b) => Number(isMine(b)) - Number(isMine(a)))
}
</script>

<template>
  <section class="provider-list" :aria-labelledby="headingId">
    <div class="provider-list__head">
      <h2 :id="headingId" class="section-title">{{ de.providers.title }}</h2>
      <label class="provider-list__country" :for="selectId">
        <span class="visually-hidden">{{ de.providers.country }}</span>
        <select :id="selectId" v-model="country" class="provider-list__select">
          <option v-for="code in countries" :key="code" :value="code">
            {{ countryName(code) }}
          </option>
        </select>
      </label>
    </div>

    <p v-if="props.error" class="notice notice--error" role="alert">{{ props.error }}</p>
    <div v-else-if="props.loading" class="skeleton provider-list__placeholder" aria-busy="true" />
    <p v-else-if="groups.length === 0" class="notice">{{ de.providers.none }}</p>
    <div v-else class="provider-list__groups">
      <div v-for="group in groups" :key="group.kind" class="provider-list__group">
        <h3 class="provider-list__kind">{{ de.providers[group.kind] }}</h3>
        <ul class="provider-list__items">
          <li
            v-for="provider in group.items"
            :key="provider.id"
            class="provider-list__item"
            :class="{ 'provider-list__item--mine': isMine(provider) }"
          >
            <img
              v-if="provider.logoUrl"
              class="provider-list__logo"
              :src="provider.logoUrl"
              alt=""
              loading="lazy"
              @error="hideBroken"
            />
            <span class="provider-list__name">{{ provider.name }}</span>
            <span v-if="isMine(provider)" class="chip chip--accent provider-list__mine">
              {{ de.providers.mine }}
            </span>
          </li>
        </ul>
      </div>
    </div>

    <p class="provider-list__attribution">
      {{ props.providers?.attribution ?? de.providers.attribution }}
      <a
        v-if="props.providers?.link"
        :href="props.providers.link"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ de.providers.more }}
      </a>
    </p>
  </section>
</template>

<style scoped>
.provider-list__head {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.provider-list__head .section-title {
  margin-bottom: 0;
}

.provider-list__select {
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  font: inherit;
  color: var(--color-text);
  background-color: var(--color-surface-raised);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-button);
}

.provider-list__placeholder {
  height: 4.5rem;
}

.provider-list__groups {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.provider-list__kind {
  margin-bottom: 0.5rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.provider-list__items {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
}

.provider-list__item {
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.25rem 0.875rem;
  background-color: var(--color-surface-raised);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
}

/* Mit Logo sitzt das runde Bild bündig im Rand der Pille */
.provider-list__item:has(.provider-list__logo:not([hidden])) {
  padding-left: 0.25rem;
}

.provider-list__item--mine {
  border-color: var(--color-accent);
}

.provider-list__logo {
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
}

.provider-list__name {
  font-weight: 500;
}

.provider-list__mine {
  padding: 0 0.5rem;
  font-size: 0.75rem;
}

.provider-list__attribution {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.875rem;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}
</style>
