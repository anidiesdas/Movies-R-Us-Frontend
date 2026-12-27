<script setup lang="ts">
import { type MascotPose, MASCOTS } from '@/assets/brand/mascot'

/** Die Fledermaus in einer Pose. Reiner Schmuck, deshalb für Screenreader unsichtbar. */
const props = defineProps<{ pose: MascotPose }>()
</script>

<template>
  <img class="brand-mascot" :src="MASCOTS[props.pose]" alt="" width="480" height="480" />
</template>

<style scoped>
/* Die Größe gibt die Umgebung über die Breite vor; das Bild ist immer quadratisch */
.brand-mascot {
  flex-shrink: 0;
  height: auto;
}
</style>
