<script setup lang="ts">
import { computed } from 'vue'

import type { AvatarParts, EyeColor, HairColor, SkinTone } from '@/api/types'
import AvatarFigure from '@/components/AvatarFigure.vue'
import type { FaceSettings } from '@/composables/useAvatar'
import { initials } from '@/composables/useFormat'

/** Gezeichneter Avatar, wenn `parts` da ist (bisher nur der eigene), sonst die Initialen */
const props = withDefaults(
  defineProps<{
    name: string
    size?: 'small' | 'medium' | 'large' | 'xlarge'
    parts?: AvatarParts | null
    skinTone?: SkinTone | null
    hairColor?: HairColor | null
    eyeColor?: EyeColor | null
    face?: FaceSettings | null
  }>(),
  {
    size: 'medium',
    parts: null,
    skinTone: null,
    hairColor: null,
    eyeColor: null,
    face: null,
  },
)

/** Vier Varianten aus den Markenfarben; dieselbe Person bekommt immer dieselbe */
const VARIANTS = ['blue', 'yellow', 'grey', 'night'] as const

const variant = computed(() => {
  let hash = 0
  for (const char of props.name) {
    hash = (hash * 31 + char.charCodeAt(0)) % 9973
  }
  return VARIANTS[hash % VARIANTS.length] ?? 'blue'
})
</script>

<template>
  <span
    v-if="props.parts"
    class="user-avatar user-avatar--drawn"
    :class="`user-avatar--${props.size}`"
    aria-hidden="true"
  >
    <AvatarFigure
      :parts="props.parts"
      :skin-tone="props.skinTone"
      :hair-color="props.hairColor"
      :eye-color="props.eyeColor"
      :face="props.face"
      crop="head"
    />
  </span>
  <span
    v-else
    class="user-avatar"
    :class="[`user-avatar--${variant}`, `user-avatar--${props.size}`]"
    aria-hidden="true"
  >
    {{ initials(props.name) }}
  </span>
</template>

<style scoped>
.user-avatar {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  font-family: var(--font-display);
  font-size: 0.875rem;
  border: 2px solid var(--color-surface-raised);
  border-radius: 50%;
}

.user-avatar--small {
  width: 2rem;
  height: 2rem;
  font-size: 0.75rem;
}

.user-avatar--large {
  width: 5.5rem;
  height: 5.5rem;
  font-size: 1.75rem;
  border-width: 4px;
}

/* Profilseite: groß wie das Profilbild bei Steam */
.user-avatar--xlarge {
  width: 6.5rem;
  height: 6.5rem;
  font-size: 2.25rem;
  border-width: 4px;
}

@media (width >= 48rem) {
  .user-avatar--xlarge {
    width: 8rem;
    height: 8rem;
    font-size: 2.75rem;
  }
}

.user-avatar--drawn {
  overflow: hidden;
  border: none;
}

.user-avatar--blue {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
}

.user-avatar--yellow {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
}

.user-avatar--grey {
  color: var(--color-on-accent);
  background-color: var(--color-neutral-300);
}

.user-avatar--night {
  color: var(--color-on-stage);
  background-color: var(--color-primary-900);
}
</style>
