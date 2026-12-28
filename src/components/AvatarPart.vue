<script setup lang="ts">
import type { CosmeticCategory, EyeColor, HairColor, SkinTone } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import AvatarFigure from '@/components/AvatarFigure.vue'
import { hasArtwork } from '@/composables/useAvatar'

/**
 * Ein Teil allein für die Auswahl im Editor, ohne Figur, im Ausschnitt seiner Ebene (`PART_VIEWBOX`).
 * Körper und Nase erscheinen in der gewählten Hautfarbe, Haare in der gewählten Haarfarbe, Augen in der
 * gewählten Augenfarbe. Teile ohne Grafik zeigen ein Platzhaltersymbol.
 */
const props = withDefaults(
  defineProps<{
    category: CosmeticCategory
    cosmeticKey: string
    skinTone?: SkinTone | null
    hairColor?: HairColor | null
    eyeColor?: EyeColor | null
  }>(),
  { skinTone: null, hairColor: null, eyeColor: null },
)
</script>

<template>
  <AvatarFigure
    v-if="hasArtwork(props.category, props.cosmeticKey)"
    class="avatar-part"
    :parts="{ [props.category]: props.cosmeticKey }"
    :skin-tone="props.skinTone"
    :hair-color="props.hairColor"
    :eye-color="props.eyeColor"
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
