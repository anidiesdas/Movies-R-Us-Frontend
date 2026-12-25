<script setup lang="ts">
import { computed, useId } from 'vue'

import type { AvatarParts } from '@/api/types'
import { drawnPart } from '@/composables/useAvatar'

/**
 * Zeichnet den Avatar aus seinen Teilen als SVG (viewBox 120 × 120). Das Backend speichert nur
 * die Auswahl je Kategorie; wie ein Teil aussieht, steht allein hier. Farben kommen aus den
 * Tokens `--color-avatar-*`.
 */
const props = withDefaults(defineProps<{ parts: AvatarParts; label?: string | null }>(), {
  label: null,
})

const clipId = `avatar-clip-${useId()}`

const base = computed(() => drawnPart(props.parts, 'BASE'))
const skin = computed(() => drawnPart(props.parts, 'SKIN_TONE').replace('_', '-'))
const hair = computed(() => drawnPart(props.parts, 'HAIR'))
const outfit = computed(() => drawnPart(props.parts, 'OUTFIT'))
const background = computed(() => drawnPart(props.parts, 'BACKGROUND'))
const frame = computed(() => drawnPart(props.parts, 'FRAME'))

/** Halbe Breite und Oberkante des Kopfes je Grundform; Ohren und Frisur richten sich danach */
const HEAD = {
  base_round: { halfWidth: 27, top: 30 },
  base_oval: { halfWidth: 23, top: 26 },
  base_square: { halfWidth: 27, top: 30 },
} as const

const head = computed(() => HEAD[base.value as keyof typeof HEAD])
/** Frisuren sind für einen Kopf mit Oberkante 30 gezeichnet und rutschen mit ihm mit */
const hairShift = computed(() => `translate(0 ${String(head.value.top - 30)})`)

/** Löcher der Filmrolle im goldenen Rahmen, gleichmäßig auf dem Ring verteilt */
const REEL_HOLES = Array.from({ length: 8 }, (_, index) => {
  const angle = (index * Math.PI) / 4 + Math.PI / 8
  return { x: 60 + 55 * Math.cos(angle), y: 60 + 55 * Math.sin(angle) }
})

/** Locken als Kreise um den Oberkopf */
const CURLS = [
  [35, 46],
  [38, 34],
  [47, 26],
  [60, 23],
  [73, 26],
  [82, 34],
  [85, 46],
] as const

const POPCORN = [
  [52, 20],
  [60, 15],
  [68, 20],
  [56, 25],
  [64, 25],
] as const

const STARS = [
  [18, 22],
  [34, 12],
  [14, 60],
  [106, 62],
  [78, 10],
  [24, 88],
] as const
</script>

<template>
  <svg
    class="avatar-figure"
    :class="`avatar-figure--${skin}`"
    viewBox="0 0 120 120"
    :role="props.label ? 'img' : undefined"
    :aria-label="props.label ?? undefined"
    :aria-hidden="props.label ? undefined : 'true'"
    focusable="false"
  >
    <defs>
      <clipPath :id="clipId">
        <circle cx="60" cy="60" r="56" />
      </clipPath>
    </defs>

    <g :clip-path="`url(#${clipId})`">
      <!-- Hintergrund -->
      <g v-if="background === 'background_night_sky'">
        <rect class="avatar-figure__night" width="120" height="120" />
        <circle class="avatar-figure__moon" cx="92" cy="26" r="10" />
        <circle class="avatar-figure__night" cx="97" cy="22" r="9" />
        <circle
          v-for="([x, y], index) in STARS"
          :key="index"
          class="avatar-figure__star"
          :cx="x"
          :cy="y"
          r="1.8"
        />
      </g>
      <g v-else-if="background === 'background_drive_in'">
        <rect class="avatar-figure__dusk" width="120" height="120" />
        <rect class="avatar-figure__screen" x="22" y="10" width="76" height="34" rx="2" />
        <rect class="avatar-figure__ground" x="38" y="44" width="4" height="40" />
        <rect class="avatar-figure__ground" x="78" y="44" width="4" height="40" />
        <rect class="avatar-figure__ground" y="100" width="120" height="20" />
      </g>
      <g v-else>
        <rect class="avatar-figure__curtain" width="120" height="120" />
        <rect
          v-for="x in [8, 28, 48, 68, 88, 108]"
          :key="x"
          class="avatar-figure__curtain-fold"
          :x="x"
          width="6"
          height="120"
        />
        <rect class="avatar-figure__gold" y="110" width="120" height="10" />
      </g>

      <!-- Frisur hinter dem Kopf -->
      <g :transform="hairShift">
        <path
          v-if="hair === 'hair_long'"
          class="avatar-figure__hair avatar-figure__hair--blond"
          d="M30 56 C28 30 44 22 60 22 C76 22 92 30 90 56 L92 100 C84 104 76 102 72 98 L72 62 L48 62 L48 98 C44 102 36 104 28 100 Z"
        />
        <g
          v-else-if="hair === 'hair_ponytail'"
          class="avatar-figure__hair avatar-figure__hair--brown"
        >
          <ellipse cx="90" cy="64" rx="8" ry="18" transform="rotate(-14 90 64)" />
        </g>
        <circle
          v-else-if="hair === 'hair_bun'"
          class="avatar-figure__hair avatar-figure__hair--auburn"
          cx="60"
          cy="20"
          r="11"
        />
      </g>

      <!-- Körper und Outfit -->
      <rect class="avatar-figure__skin" x="52" y="78" width="16" height="20" />
      <rect class="avatar-figure__shade" x="52" y="78" width="16" height="8" />
      <path
        class="avatar-figure__outfit"
        :class="`avatar-figure__outfit--${outfit.replace('outfit_', '')}`"
        d="M16 120 C16 100 34 92 60 92 C86 92 104 100 104 120 Z"
      />
      <g v-if="outfit === 'outfit_hoodie'">
        <path
          class="avatar-figure__line avatar-figure__line--shade"
          d="M42 93 C46 104 74 104 78 93"
        />
        <path
          class="avatar-figure__line avatar-figure__line--shirt"
          d="M54 100 L53 112 M66 100 L67 112"
        />
      </g>
      <ellipse
        v-else-if="outfit === 'outfit_tshirt'"
        class="avatar-figure__skin"
        cx="60"
        cy="93"
        rx="10"
        ry="5"
      />
      <g v-else-if="outfit === 'outfit_cardigan'">
        <path class="avatar-figure__shirt" d="M49 92 L60 114 L71 92 Z" />
        <circle class="avatar-figure__ink" cx="54" cy="106" r="1.6" />
        <circle class="avatar-figure__ink" cx="56" cy="114" r="1.6" />
      </g>
      <g v-else-if="outfit === 'outfit_usher'">
        <path class="avatar-figure__line avatar-figure__line--gold" d="M46 93 L60 106 L74 93" />
        <path class="avatar-figure__ink" d="M51 93 L60 97 L51 101 Z M69 93 L60 97 L69 101 Z" />
        <circle class="avatar-figure__gold" cx="60" cy="111" r="2.2" />
        <circle class="avatar-figure__gold" cx="60" cy="118" r="2.2" />
      </g>

      <!-- Kopf -->
      <circle class="avatar-figure__skin" :cx="60 - head.halfWidth" cy="60" r="6" />
      <circle class="avatar-figure__skin" :cx="60 + head.halfWidth" cy="60" r="6" />
      <ellipse
        v-if="base === 'base_oval'"
        class="avatar-figure__skin"
        cx="60"
        cy="57"
        rx="23"
        ry="31"
      />
      <rect
        v-else-if="base === 'base_square'"
        class="avatar-figure__skin"
        x="33"
        y="30"
        width="54"
        height="56"
        rx="16"
      />
      <circle v-else class="avatar-figure__skin" cx="60" cy="57" r="27" />

      <!-- Gesicht -->
      <circle class="avatar-figure__ink" cx="51" cy="59" r="2.6" />
      <circle class="avatar-figure__ink" cx="69" cy="59" r="2.6" />
      <circle class="avatar-figure__blush" cx="46" cy="67" r="4" />
      <circle class="avatar-figure__blush" cx="74" cy="67" r="4" />
      <path class="avatar-figure__line avatar-figure__line--ink" d="M53 70 C56 74 64 74 67 70" />

      <!-- Frisur vor dem Kopf -->
      <g :transform="hairShift">
        <path
          v-if="hair === 'hair_long'"
          class="avatar-figure__hair avatar-figure__hair--blond"
          d="M33 54 C32 33 45 25 60 25 C75 25 88 33 87 54 C79 41 63 37 52 43 C44 47 38 50 33 54 Z"
        />
        <g v-else-if="hair === 'hair_curly'" class="avatar-figure__hair avatar-figure__hair--dark">
          <circle v-for="([x, y], index) in CURLS" :key="index" :cx="x" :cy="y" r="9" />
        </g>
        <path
          v-else-if="hair === 'hair_buzz'"
          class="avatar-figure__hair avatar-figure__hair--brown"
          d="M35 48 C36 34 47 28 60 28 C73 28 84 34 85 48 C77 40 43 40 35 48 Z"
        />
        <path
          v-else
          class="avatar-figure__hair"
          :class="{
            'avatar-figure__hair--auburn': hair === 'hair_bun',
            'avatar-figure__hair--brown': hair === 'hair_ponytail' || hair === 'hair_popcorn_bun',
            'avatar-figure__hair--dark': hair === 'hair_short',
          }"
          d="M33 54 C31 33 45 24 60 24 C76 24 89 33 87 54 C80 44 70 38 58 40 C48 41 40 46 33 54 Z"
        />
        <g v-if="hair === 'hair_popcorn_bun'">
          <circle
            v-for="([x, y], index) in POPCORN"
            :key="index"
            class="avatar-figure__popcorn"
            :cx="x"
            :cy="y"
            r="5.5"
          />
        </g>
        <rect
          v-if="hair === 'hair_ponytail'"
          class="avatar-figure__gold"
          x="84"
          y="44"
          width="8"
          height="5"
          rx="2"
        />
      </g>
    </g>

    <!-- Rahmen -->
    <g v-if="frame === 'frame_gold_reel'">
      <circle class="avatar-figure__frame avatar-figure__frame--gold" cx="60" cy="60" r="55" />
      <circle
        v-for="(hole, index) in REEL_HOLES"
        :key="index"
        class="avatar-figure__ink"
        :cx="hole.x"
        :cy="hole.y"
        r="1.8"
      />
    </g>
    <circle v-else class="avatar-figure__frame" cx="60" cy="60" r="56" />
  </svg>
</template>

<style scoped>
.avatar-figure {
  --avatar-skin: var(--color-avatar-skin-3);

  display: block;
  width: 100%;
  height: auto;
}

.avatar-figure--skin-1 {
  --avatar-skin: var(--color-avatar-skin-1);
}

.avatar-figure--skin-2 {
  --avatar-skin: var(--color-avatar-skin-2);
}

.avatar-figure--skin-4 {
  --avatar-skin: var(--color-avatar-skin-4);
}

.avatar-figure--skin-5 {
  --avatar-skin: var(--color-avatar-skin-5);
}

.avatar-figure--skin-6 {
  --avatar-skin: var(--color-avatar-skin-6);
}

.avatar-figure__skin {
  fill: var(--avatar-skin);
}

.avatar-figure__shade {
  fill: var(--color-avatar-shade);
}

.avatar-figure__ink {
  fill: var(--color-avatar-ink);
}

.avatar-figure__blush {
  fill: var(--color-avatar-blush);
}

.avatar-figure__hair--dark {
  fill: var(--color-avatar-hair-dark);
}

.avatar-figure__hair--brown {
  fill: var(--color-avatar-hair-brown);
}

.avatar-figure__hair--blond {
  fill: var(--color-avatar-hair-blond);
}

.avatar-figure__hair--auburn {
  fill: var(--color-avatar-hair-auburn);
}

.avatar-figure__popcorn {
  fill: var(--color-avatar-popcorn);
  stroke: var(--color-avatar-gold);
  stroke-width: 1.2;
}

.avatar-figure__outfit--hoodie {
  fill: var(--color-avatar-hoodie);
}

.avatar-figure__outfit--tshirt {
  fill: var(--color-avatar-tshirt);
}

.avatar-figure__outfit--cardigan {
  fill: var(--color-avatar-cardigan);
}

.avatar-figure__outfit--usher {
  fill: var(--color-avatar-usher);
}

.avatar-figure__shirt {
  fill: var(--color-avatar-shirt);
}

.avatar-figure__gold {
  fill: var(--color-avatar-gold);
}

.avatar-figure__line {
  fill: none;
  stroke-width: 3;
  stroke-linecap: round;
}

.avatar-figure__line--ink {
  stroke: var(--color-avatar-ink);
  stroke-width: 2.4;
}

.avatar-figure__line--shade {
  stroke: var(--color-avatar-shade);
  stroke-width: 4;
}

.avatar-figure__line--shirt {
  stroke: var(--color-avatar-shirt);
  stroke-width: 2;
}

.avatar-figure__line--gold {
  stroke: var(--color-avatar-gold);
}

.avatar-figure__curtain {
  fill: var(--color-avatar-curtain);
}

.avatar-figure__curtain-fold {
  fill: var(--color-avatar-curtain-fold);
}

.avatar-figure__night {
  fill: var(--color-avatar-night);
}

.avatar-figure__moon {
  fill: var(--color-avatar-moon);
}

.avatar-figure__star {
  fill: var(--color-accent);
}

.avatar-figure__dusk {
  fill: var(--color-avatar-dusk);
}

.avatar-figure__screen {
  fill: var(--color-avatar-screen);
}

.avatar-figure__ground {
  fill: var(--color-avatar-ground);
}

.avatar-figure__frame {
  fill: none;
  stroke: var(--color-avatar-frame);
  stroke-width: 4;
}

.avatar-figure__frame--gold {
  stroke: var(--color-avatar-gold);
  stroke-width: 7;
}
</style>
