<script setup lang="ts">
import type { Avatar } from '@/api/types'
import UserAvatar from '@/components/UserAvatar.vue'
import { faceOf } from '@/composables/useAvatar'

/** Avatar einer anderen Person, wie ihn das Backend liefert; ohne Avatar die Initialen */
const props = withDefaults(
  defineProps<{
    name: string
    avatar: Avatar | null
    size?: 'small' | 'medium' | 'large' | 'xlarge'
  }>(),
  { size: 'medium' },
)
</script>

<template>
  <UserAvatar
    :name="props.name"
    :size="props.size"
    :parts="props.avatar?.parts ?? null"
    :skin-tone="props.avatar?.skinTone ?? null"
    :hair-color="props.avatar?.hairColor ?? null"
    :eye-color="props.avatar?.eyeColor ?? null"
    :face="props.avatar ? faceOf(props.avatar.face) : null"
  />
</template>
