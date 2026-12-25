<script setup lang="ts">
import { computed } from 'vue'

import type { CosmeticCategory } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import AvatarFigure from '@/components/AvatarFigure.vue'
import { hasArtwork } from '@/composables/useAvatar'
import { partImage } from '@/composables/useAvatarImages'

/**
 * Ein Teil allein für die Auswahl im Editor, ohne Figur: Bilder (Figur, Augen, Nase, Mund, Kleidung) im
 * Ausschnitt, in dem das Teil liegt, SVG-Ebenen (Hintergrund, Aura, Rahmen, Status) für sich. Teile ohne
 * Grafik zeigen ein Platzhaltersymbol. Nasen erscheinen in der Hautfarbe `tone` der gewählten Figur.
 */
const props = withDefaults(
  defineProps<{ category: CosmeticCategory; cosmeticKey: string; tone?: number }>(),
  { tone: 3 },
)

const image = computed(() => partImage(props.category, props.cosmeticKey, props.tone))
const drawn = computed(() => image.value === null && hasArtwork(props.category, props.cosmeticKey))
</script>

<template>
  <svg
    v-if="image"
    class="avatar-part"
    :viewBox="image.viewBox"
    aria-hidden="true"
    focusable="false"
  >
    <image :href="image.href" x="0" y="0" :width="image.width" :height="image.height" />
  </svg>
  <AvatarFigure
    v-else-if="drawn"
    class="avatar-part"
    :parts="{ [props.category]: props.cosmeticKey }"
    :only="props.category"
  />
  <span v-else class="avatar-part avatar-part--missing" aria-hidden="true">
    <AppIcon name="sparkle" :size="28" />
  </span>
</template>

<style scoped>
.avatar-part {
  display: block;
  width: 100%;
  aspect-ratio: 1;
}

.avatar-part--missing {
  display: grid;
  place-items: center;
  color: var(--color-text-muted);
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-card);
}
</style>
