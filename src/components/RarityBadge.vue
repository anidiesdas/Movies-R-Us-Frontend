<script setup lang="ts">
import { computed } from 'vue'

import type { Rarity } from '@/api/types'
import { t } from '@/i18n'

/**
 * Kennzeichen der Seltenheit wie bei Skins in Spielen: ein Edelstein statt Text.
 * Selten ist ein blauer Rhombus, Episch ein violetter geschliffener Stein, Legendär ein goldener Stern.
 * Den Namen hören Screenreader; sichtbar ist nur das Symbol mit Tooltip.
 */
const props = defineProps<{ rarity: Rarity }>()

const name = computed(() => t.avatar.rarity[props.rarity] ?? props.rarity)
const modifier = computed(() => props.rarity.toLowerCase())
</script>

<template>
  <span class="rarity-badge" :class="`rarity-badge--${modifier}`" :title="name">
    <svg class="rarity-badge__gem" viewBox="0 0 24 24" aria-hidden="true">
      <template v-if="rarity === 'RARE'">
        <path class="rarity-badge__face" d="M12 2 21 12 12 22 3 12Z" />
        <path class="rarity-badge__facet" d="M12 2 16 12 12 22 8 12Z" />
        <path class="rarity-badge__shine" d="M12 2 8 12H3Z" />
      </template>
      <template v-else-if="rarity === 'EPIC'">
        <path class="rarity-badge__face" d="M7 3h10l5 6-10 13L2 9Z" />
        <path class="rarity-badge__facet" d="M2 9h20L12 22Z" />
        <path class="rarity-badge__shine" d="M7 3 9.5 9H2Z" />
        <path class="rarity-badge__edge" d="M7 3l5 6 5-6M2 9h20M9.5 9 12 22l2.5-13" />
      </template>
      <template v-else>
        <path
          class="rarity-badge__face"
          d="m12 1.5 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.3 3.6 1.5-7.1L1.8 8.9 9 8.1Z"
        />
        <path class="rarity-badge__facet" d="m12 6 1.8 4 4.3.5-3.2 2.9.9 4.2L12 15.5Z" />
        <path class="rarity-badge__shine" d="M12 1.5 9 8.1l-7.2.8L12 10Z" />
      </template>
    </svg>
    <span class="visually-hidden">{{ name }}</span>
  </span>
</template>

<style scoped>
.rarity-badge {
  display: inline-grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  color: var(--rarity-color);
  background: var(--color-rarity-plate);
  border: 1.5px solid var(--rarity-color);
  border-radius: 50%;
  box-shadow: 0 0 0.5rem color-mix(in sRGB, var(--rarity-color) 55%, transparent);
}

.rarity-badge--rare {
  --rarity-color: var(--color-rarity-rare);
}

.rarity-badge--epic {
  --rarity-color: var(--color-rarity-epic);
}

.rarity-badge--legendary {
  --rarity-color: var(--color-rarity-legendary);

  width: 1.75rem;
  height: 1.75rem;
}

.rarity-badge__gem {
  width: 70%;
  height: 70%;
}

.rarity-badge__face {
  fill: currentColor;
}

.rarity-badge__facet {
  fill: var(--color-rarity-facet);
}

.rarity-badge__shine {
  fill: var(--color-rarity-shine);
}

.rarity-badge__edge {
  fill: none;
  stroke: var(--color-rarity-edge);
  stroke-width: 0.8;
}

.rarity-badge--legendary .rarity-badge__gem {
  animation: rarity-badge-twinkle 2.4s ease-in-out infinite;
}

@keyframes rarity-badge-twinkle {
  0%,
  100% {
    transform: scale(1) rotate(0deg);
  }

  50% {
    transform: scale(1.12) rotate(8deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rarity-badge--legendary .rarity-badge__gem {
    animation: none;
  }
}
</style>
