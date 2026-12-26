<script setup lang="ts">
import { computed } from 'vue'

import { useAppConfig } from '@/api/injection'
import { backendUrl } from '@/api/urls'
import AppIcon from '@/components/AppIcon.vue'
import { appIconOf } from '@/composables/useBadgeIcons'
import { useBrokenImages } from '@/composables/useBrokenImages'

/**
 * Icon eines Meilensteins: in der Verwaltung hochgeladen, sonst das der App, sonst ein Pokal (oder
 * Schloss). Es schmückt nur; der Name steht immer daneben. Die Größe gibt das Elternelement vor.
 */
const props = withDefaults(
  defineProps<{
    milestoneKey: string
    imageUrl: string | null
    /** `earned` bunt, `open` und `soon` ausgegraut, `soon` ohne Bild mit Schloss */
    state?: 'earned' | 'open' | 'soon'
  }>(),
  { state: 'earned' },
)

const config = useAppConfig()
const { isBroken, markBroken } = useBrokenImages()

const url = computed(() => {
  const uploaded = props.imageUrl ? backendUrl(props.imageUrl, config.apiBaseUrl) : null
  return [uploaded, appIconOf(props.milestoneKey)].find((source) => !isBroken(source)) ?? null
})
</script>

<template>
  <span class="badge-icon" :class="`badge-icon--${state}`" aria-hidden="true">
    <img v-if="url" class="badge-icon__image" :src="url" alt="" @error="markBroken(url)" />
    <span v-else class="badge-icon__medal">
      <AppIcon :name="state === 'soon' ? 'lock' : 'trophy'" :size="24" />
    </span>
  </span>
</template>

<style scoped>
.badge-icon {
  display: inline-flex;
  flex-shrink: 0;
  inline-size: 100%;
  block-size: 100%;
}

.badge-icon__image {
  inline-size: 100%;
  block-size: 100%;
  object-fit: contain;
}

.badge-icon--open .badge-icon__image,
.badge-icon--soon .badge-icon__image {
  opacity: 55%;
  filter: grayscale(1);
}

.badge-icon__medal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 100%;
  block-size: 100%;
  color: var(--color-text-muted);
  background-color: var(--color-surface-muted);
  border-radius: 50%;
}

.badge-icon--earned .badge-icon__medal {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}
</style>
