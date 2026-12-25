<script setup lang="ts">
import { computed, useId } from 'vue'

import type { AvatarParts, CosmeticCategory } from '@/api/types'
import {
  DEFAULT_FACE,
  DEFAULT_PARTS,
  drawnPart,
  LAYERS,
  type FaceSettings,
  optionalPart,
  skinTone,
} from '@/composables/useAvatar'
import {
  BACKGROUNDS,
  BODIES,
  HAIR_BACKS,
  HAIRS,
  FACES,
  MOUTHS,
  NOSES,
  OUTFITS,
  SHOES,
  uploadedImages,
} from '@/composables/useAvatarImages'

/**
 * Zeichnet den Avatar in Ebenen von hinten nach vorne (siehe `LAYERS`). Der Körper ist eine
 * 3D-Figur als Bild (432 × 576), je Hautfarbe ein eigenes Bild; Hintergrund, Aura, Rahmen und
 * Status-Bubble sind SVG. Mit `crop="head"` zeigt die Figur nur den Kopf in einem Kreis, für
 * kleine Avatare in Menü und Tab-Leiste. Farben kommen aus den Tokens `--color-avatar-*`. Ein in der
 * Verwaltung hochgeladenes Bild ersetzt die Zeichnung seiner Ebene und liegt wie die Kleidung genau auf
 * der Figur; die Regler für Augen, Nase und Mund verschieben nur die Bilder der App.
 */
const props = withDefaults(
  defineProps<{
    parts: AvatarParts
    face?: FaceSettings | null
    label?: string | null
    crop?: 'full' | 'head'
    /** Nur diese Ebene zeichnen, z. B. einen Hintergrund allein für die Auswahl im Editor */
    only?: CosmeticCategory | null
  }>(),
  { face: null, label: null, crop: 'full', only: null },
)

const clipId = `avatar-clip-${useId()}`
function shows(layer: CosmeticCategory): boolean {
  return props.only === null || props.only === layer
}
const head = computed(() => props.crop === 'head')
const viewBox = computed(() => (head.value ? '106 40 220 220' : '0 0 432 576'))

const background = computed(() => drawnPart(props.parts, 'BACKGROUND'))
const body = computed(() => drawnPart(props.parts, 'BODY'))
const aura = computed(() => optionalPart(props.parts, 'AURA'))
const frame = computed(() => optionalPart(props.parts, 'FRAME'))
/** Hochgeladene Bilder der gewählten Teile je Ebene */
const uploads = computed(() => {
  const result: Partial<Record<CosmeticCategory, string>> = {}
  for (const layer of LAYERS) {
    const key = props.parts[layer]
    const url = key === undefined ? undefined : uploadedImages.value[key]
    if (url) {
      result[layer] = url
    }
  }
  return result
})
/** Ebenen, die es nur als hochgeladenes Bild gibt, in Zeichenreihenfolge über der Kleidung */
const UPLOAD_ONLY: CosmeticCategory[] = [
  'HAND_ITEM',
  'HAIR_FRONT',
  'FACE_ACCESSORY',
  'HEADWEAR',
  'PET',
]
/** Lage eines Bildes, das genau auf die Figur passt */
const FULL = { x: 0, y: 0, width: 432, height: 576, preserveAspectRatio: 'xMidYMid meet' }
/** Hintergründe als Bild (Studio in fünf Farben oder hochgeladen); die übrigen zeichnet das SVG */
const backgroundImage = computed(
  () => uploads.value.BACKGROUND ?? BACKGROUNDS[background.value] ?? null,
)
const bodyImage = computed(
  () => uploads.value.BODY ?? BODIES[body.value] ?? BODIES[DEFAULT_PARTS.BODY],
)
/** Haare hinten liegen hinter der Figur; Frisuren vorne fallen über Kopf und Schultern */
const hairBackImage = computed(() => {
  const hair = optionalPart(props.parts, 'HAIR_BACK')
  return uploads.value.HAIR_BACK ?? (hair ? (HAIR_BACKS[hair] ?? null) : null)
})
/** Schuhe liegen unter der Kleidung, damit die Hose darüber fällt */
const shoesImage = computed(() => {
  const shoes = optionalPart(props.parts, 'SHOES')
  return uploads.value.SHOES ?? (shoes ? (SHOES[shoes] ?? null) : null)
})
/** Bilder über der Kleidung: Frisuren der App, sonst nur hochgeladene Bilder */
const overlays = computed(() => {
  const result: Partial<Record<CosmeticCategory, string>> = { ...uploads.value }
  const hair = optionalPart(props.parts, 'HAIR_FRONT')
  result.HAIR_FRONT ??= hair ? HAIRS[hair] : undefined
  return result
})
const outfitImage = computed(
  () => uploads.value.OUTFIT ?? OUTFITS[drawnPart(props.parts, 'OUTFIT')] ?? null,
)
const status = computed(() => optionalPart(props.parts, 'STATUS'))

/**
 * Augen: Das Bild (1024 × 1024 gedacht) zeigt beide Augen; jede Hälfte wird für sich verschoben und
 * um die eigene Mitte vergrößert. Mitte der Augen auf der Figur, Verschiebung je Stufe in Bildpunkten.
 */
const EYE_CENTER = { x: 216, y: 164 }
const EYE_WIDTH = 164
const EYE_SPACING_STEP = 7
const EYE_HEIGHT_STEP = 8
const EYE_SIZES = [0.85, 1, 1.15]
const faceImage = computed(() => FACES[drawnPart(props.parts, 'FACE')] ?? null)
const eyeHalves = computed(() => {
  const eyes = props.face ?? DEFAULT_FACE
  const center = EYE_CENTER
  const width = EYE_WIDTH * (EYE_SIZES[eyes.eyeSize - 1] ?? 1)
  const spread = (eyes.eyeSpacing - DEFAULT_FACE.eyeSpacing) * EYE_SPACING_STEP
  const lift = (eyes.eyeHeight - DEFAULT_FACE.eyeHeight) * EYE_HEIGHT_STEP
  // Die Augen liegen im Bild etwas über der Mitte (bei 470 von 1024)
  const y = center.y - lift - width * 0.46
  return [-1, 1].map((side) => ({
    side,
    x: center.x + side * (EYE_WIDTH / 4 + spread) - width / 4,
    y,
    width: width / 2,
    height: width,
    viewBox: side < 0 ? '0 0 512 1024' : '512 0 512 1024',
  }))
})

/**
 * Mund: Das Bild (1024 × 1024 gedacht) hat den Mund in der Mitte; vergrößert wird um diese Mitte.
 * Mitte des Munds auf der Figur, Verschiebung je Stufe in Bildpunkten.
 */
/** Nase zwischen Augen und Mund, im Hautton der Figur (Bild 256 × 256, Nase in der Mitte) */
const NOSE_CENTER = { x: 216, y: 188 }
const NOSE_WIDTH = 36
const NOSE_HEIGHT_STEP = 4
const NOSE_SIZES = [0.8, 1, 1.25]
const noseImage = computed(() => {
  const nose = optionalPart(props.parts, 'NOSE')
  return nose ? (NOSES[`${nose}_${String(skinTone(props.parts))}`] ?? null) : null
})
const nose = computed(() => {
  const face = props.face ?? DEFAULT_FACE
  const width = NOSE_WIDTH * (NOSE_SIZES[face.noseSize - 1] ?? 1)
  const lift = (face.noseHeight - DEFAULT_FACE.noseHeight) * NOSE_HEIGHT_STEP
  return { x: NOSE_CENTER.x - width / 2, y: NOSE_CENTER.y - lift - width / 2, width }
})

const MOUTH_CENTER = { x: 216, y: 208 }
const MOUTH_WIDTH = 110
const MOUTH_HEIGHT_STEP = 6
const MOUTH_SIZES = [0.8, 1, 1.2]
const mouthImage = computed(() => MOUTHS[drawnPart(props.parts, 'MOUTH')] ?? null)
const mouth = computed(() => {
  const face = props.face ?? DEFAULT_FACE
  const center = MOUTH_CENTER
  const width = MOUTH_WIDTH * (MOUTH_SIZES[face.mouthSize - 1] ?? 1)
  const lift = (face.mouthHeight - DEFAULT_FACE.mouthHeight) * MOUTH_HEIGHT_STEP
  return { x: center.x - width / 2, y: center.y - lift - width / 2, width }
})

/** Kreis für den Kopf-Ausschnitt, abgerundetes Rechteck für die ganze Figur */
const CIRCLE = { cx: 216, cy: 150, r: 106 }
const RECT = { x: 10, y: 10, width: 412, height: 556, rx: 36 }

/** Punkte gleichmäßig auf dem Rahmen, z. B. für die Löcher einer Filmrolle */
function framePoints(count: number): { x: number; y: number }[] {
  if (head.value) {
    return Array.from({ length: count }, (_, index) => {
      const angle = (index * 2 * Math.PI) / count + Math.PI / count
      return {
        x: CIRCLE.cx + CIRCLE.r * Math.cos(angle),
        y: CIRCLE.cy + CIRCLE.r * Math.sin(angle),
      }
    })
  }
  const points: { x: number; y: number }[] = []
  const left = RECT.x
  const right = RECT.x + RECT.width
  const top = RECT.y
  const bottom = RECT.y + RECT.height
  const across = Math.round(count / 7)
  const down = Math.round((count - 2 * across) / 2)
  for (let index = 0; index < across; index++) {
    const x = left + RECT.rx + ((index + 0.5) * (RECT.width - 2 * RECT.rx)) / across
    points.push({ x, y: top }, { x, y: bottom })
  }
  for (let index = 0; index < down; index++) {
    const y = top + RECT.rx + ((index + 0.5) * (RECT.height - 2 * RECT.rx)) / down
    points.push({ x: left, y }, { x: right, y })
  }
  return points
}

const holes = computed(() => framePoints(head.value ? 10 : 22))

/** Lorbeerblätter auf der unteren Hälfte des Rahmens, gedreht entlang der Kante */
const laurel = computed(() =>
  framePoints(head.value ? 16 : 28)
    .filter((point) => point.y > (head.value ? CIRCLE.cy : 300))
    .map((point) => ({
      ...point,
      angle: (Math.atan2(point.y - 300, point.x - 216) * 180) / Math.PI + 90,
    })),
)

/** Stern oben auf dem Rahmen */
const starTop = computed(() => (head.value ? CIRCLE.cy - CIRCLE.r : RECT.y))
function starPath(cx: number, cy: number, outer: number): string {
  return Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : outer * 0.45
    const angle = (index * Math.PI) / 5 - Math.PI / 2
    return `${index === 0 ? 'M' : 'L'}${String(cx + radius * Math.cos(angle))} ${String(cy + radius * Math.sin(angle))}`
  }).join(' ')
}

const frameWidth = computed(() => (head.value ? 0.5 : 1))

/** Funkeln der Aura als vierzackige Sterne */
const SPARKLES = [
  [86, 150, 18],
  [350, 120, 22],
  [70, 330, 14],
  [366, 300, 16],
  [120, 70, 12],
  [312, 420, 12],
] as const
function sparklePath(x: number, y: number, size: number): string {
  const inner = size * 0.25
  return `M${String(x)} ${String(y - size)} L${String(x + inner)} ${String(y - inner)} L${String(x + size)} ${String(y)} L${String(x + inner)} ${String(y + inner)} L${String(x)} ${String(y + size)} L${String(x - inner)} ${String(y + inner)} L${String(x - size)} ${String(y)} L${String(x - inner)} ${String(y - inner)} Z`
}

/** Sterne der Hintergründe im Raster 120 × 160 */
const STARS = [
  [18, 22],
  [34, 12],
  [14, 60],
  [106, 62],
  [78, 10],
  [24, 98],
  [100, 110],
] as const
const MANY_STARS = [
  [10, 14],
  [26, 30],
  [44, 8],
  [62, 22],
  [84, 12],
  [104, 28],
  [12, 56],
  [110, 66],
  [8, 96],
  [112, 104],
  [20, 128],
  [100, 136],
] as const
const BULBS = Array.from({ length: 9 }, (_, index) => 18 + index * 10.5)
const POPCORN = [
  [38, 26],
  [50, 20],
  [62, 26],
  [44, 34],
  [56, 34],
] as const
</script>

<template>
  <svg
    class="avatar-figure"
    :class="{ 'avatar-figure--head': head }"
    :viewBox="viewBox"
    :role="props.label ? 'img' : undefined"
    :aria-label="props.label ?? undefined"
    :aria-hidden="props.label ? undefined : 'true'"
    focusable="false"
  >
    <defs>
      <clipPath :id="clipId">
        <circle v-if="head" :cx="CIRCLE.cx" :cy="CIRCLE.cy" :r="CIRCLE.r" />
        <rect v-else v-bind="RECT" />
      </clipPath>
    </defs>

    <g :clip-path="`url(#${clipId})`">
      <!-- Ebene 1: Hintergrund (Raster 120 × 160) -->
      <image
        v-if="shows('BACKGROUND') && backgroundImage"
        data-layer="BACKGROUND"
        :href="backgroundImage"
        v-bind="FULL"
      />
      <g v-else-if="shows('BACKGROUND')" transform="scale(3.6)" data-layer="BACKGROUND">
        <g v-if="background === 'background_night_sky'">
          <rect class="avatar-figure__night" width="120" height="160" />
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
          <rect class="avatar-figure__dusk" width="120" height="160" />
          <rect class="avatar-figure__screen" x="18" y="12" width="84" height="40" rx="2" />
          <rect class="avatar-figure__ground" x="36" y="52" width="4" height="90" />
          <rect class="avatar-figure__ground" x="80" y="52" width="4" height="90" />
          <rect class="avatar-figure__ground" y="138" width="120" height="22" />
        </g>
        <g v-else-if="background === 'background_retro_cinema'">
          <rect class="avatar-figure__curtain-fold" width="120" height="160" />
          <rect class="avatar-figure__gold" x="12" y="8" width="96" height="30" rx="4" />
          <rect class="avatar-figure__screen" x="16" y="12" width="88" height="22" rx="2" />
          <circle v-for="x in BULBS" :key="x" class="avatar-figure__star" :cx="x" cy="42" r="2.2" />
          <rect class="avatar-figure__gold" y="146" width="120" height="14" />
        </g>
        <g v-else-if="background === 'background_starry_night'">
          <rect class="avatar-figure__starry" width="120" height="160" />
          <circle
            v-for="([x, y], index) in MANY_STARS"
            :key="index"
            class="avatar-figure__star"
            :cx="x"
            :cy="y"
            r="1.5"
          />
          <path class="avatar-figure__comet" d="M70 44 L96 34" />
          <circle class="avatar-figure__star" cx="96" cy="34" r="2.4" />
        </g>
        <g v-else>
          <rect class="avatar-figure__curtain" width="120" height="160" />
          <rect
            v-for="x in [8, 28, 48, 68, 88, 108]"
            :key="x"
            class="avatar-figure__curtain-fold"
            :x="x"
            width="6"
            height="160"
          />
          <rect class="avatar-figure__gold" y="146" width="120" height="14" />
        </g>
      </g>

      <!-- Ebene 2: Aura -->
      <image
        v-if="shows('AURA') && uploads.AURA"
        data-layer="AURA"
        :href="uploads.AURA"
        v-bind="FULL"
      />
      <g v-else-if="shows('AURA') && aura === 'aura_sparkle'" data-layer="AURA">
        <ellipse class="avatar-figure__aura" cx="216" cy="300" rx="160" ry="240" />
        <path
          v-for="([x, y, size], index) in SPARKLES"
          :key="index"
          class="avatar-figure__star"
          :d="sparklePath(x, y, size)"
        />
      </g>

      <!-- Ebenen 3–11: Haare hinten, Körper, Gesicht, Kleidung, Hand-Item, Frisur, Brille,
           Kopfbedeckung und Begleiter. Die App hat Bilder für Figur, Augen, Nasen, Münder, Schuhe und
           Kleidung; die übrigen Ebenen zeichnet sie, sobald die Verwaltung ein Bild hochgeladen hat. -->
      <image
        v-if="shows('HAIR_BACK') && hairBackImage"
        data-layer="HAIR_BACK"
        :href="hairBackImage"
        v-bind="FULL"
      />
      <image v-if="shows('BODY')" data-layer="BODY" :href="bodyImage" v-bind="FULL" />
      <image
        v-if="shows('FACE') && uploads.FACE"
        data-layer="FACE"
        :href="uploads.FACE"
        v-bind="FULL"
      />
      <g v-else-if="shows('FACE') && faceImage" data-layer="FACE">
        <svg
          v-for="half in eyeHalves"
          :key="half.side"
          :x="half.x"
          :y="half.y"
          :width="half.width"
          :height="half.height"
          :viewBox="half.viewBox"
        >
          <image :href="faceImage" x="0" y="0" width="1024" height="1024" />
        </svg>
      </g>
      <image
        v-if="shows('NOSE') && uploads.NOSE"
        data-layer="NOSE"
        :href="uploads.NOSE"
        v-bind="FULL"
      />
      <image
        v-else-if="shows('NOSE') && noseImage"
        data-layer="NOSE"
        :href="noseImage"
        :x="nose.x"
        :y="nose.y"
        :width="nose.width"
        :height="nose.width"
      />
      <image
        v-if="shows('MOUTH') && uploads.MOUTH"
        data-layer="MOUTH"
        :href="uploads.MOUTH"
        v-bind="FULL"
      />
      <image
        v-else-if="shows('MOUTH') && mouthImage"
        data-layer="MOUTH"
        :href="mouthImage"
        :x="mouth.x"
        :y="mouth.y"
        :width="mouth.width"
        :height="mouth.width"
      />
      <image
        v-if="shows('SHOES') && shoesImage"
        data-layer="SHOES"
        :href="shoesImage"
        v-bind="FULL"
      />
      <image
        v-if="shows('OUTFIT') && outfitImage"
        data-layer="OUTFIT"
        :href="outfitImage"
        v-bind="FULL"
      />
      <template v-for="layer in UPLOAD_ONLY" :key="layer">
        <image
          v-if="shows(layer) && overlays[layer]"
          :data-layer="layer"
          :href="overlays[layer]"
          v-bind="FULL"
        />
      </template>
    </g>

    <!-- Ebene 12: Rahmen -->
    <image
      v-if="shows('FRAME') && uploads.FRAME"
      data-layer="FRAME"
      :href="uploads.FRAME"
      v-bind="FULL"
    />
    <g
      v-else-if="shows('FRAME') && frame"
      data-layer="FRAME"
      :style="{ '--frame-scale': frameWidth }"
    >
      <circle
        v-if="head"
        class="avatar-figure__frame"
        :class="`avatar-figure__frame--${frame.replace('frame_', '').replace(/_/g, '-')}`"
        :cx="CIRCLE.cx"
        :cy="CIRCLE.cy"
        :r="CIRCLE.r"
      />
      <rect
        v-else
        class="avatar-figure__frame"
        :class="`avatar-figure__frame--${frame.replace('frame_', '').replace(/_/g, '-')}`"
        v-bind="RECT"
      />
      <g v-if="frame === 'frame_gold_reel' || frame === 'frame_film_strip'">
        <circle
          v-for="(point, index) in holes"
          :key="index"
          :class="frame === 'frame_gold_reel' ? 'avatar-figure__ink' : 'avatar-figure__screen'"
          :cx="point.x"
          :cy="point.y"
          :r="head ? 3.5 : 6"
        />
      </g>
      <path
        v-else-if="frame === 'frame_golden_star'"
        class="avatar-figure__gold avatar-figure__outline"
        :d="starPath(216, starTop, head ? 18 : 30)"
      />
      <g v-else-if="frame === 'frame_quiz_laurel'">
        <ellipse
          v-for="(leaf, index) in laurel"
          :key="index"
          class="avatar-figure__laurel"
          :cx="leaf.x"
          :cy="leaf.y"
          :rx="head ? 5 : 9"
          :ry="head ? 10 : 18"
          :transform="`rotate(${String(leaf.angle + 40)} ${String(leaf.x)} ${String(leaf.y)})`"
        />
      </g>
    </g>

    <!-- Ebene 13: Status-Bubble -->
    <image
      v-if="shows('STATUS') && uploads.STATUS"
      data-layer="STATUS"
      :href="uploads.STATUS"
      v-bind="FULL"
    />
    <g
      v-else-if="shows('STATUS') && status === 'status_popcorn'"
      data-layer="STATUS"
      :transform="head ? 'translate(262 58) scale(0.55)' : 'translate(312 22)'"
    >
      <path class="avatar-figure__bubble" d="M18 66 L8 84 L34 66 Z" />
      <rect class="avatar-figure__bubble" width="100" height="68" rx="22" />
      <path class="avatar-figure__usher" d="M36 40 L64 40 L60 60 L40 60 Z" />
      <circle
        v-for="([x, y], index) in POPCORN"
        :key="index"
        class="avatar-figure__popcorn"
        :cx="x"
        :cy="y"
        r="7"
      />
    </g>
  </svg>
</template>

<style scoped>
.avatar-figure {
  display: block;
  width: 100%;
  height: auto;
}

.avatar-figure__ink {
  fill: var(--color-avatar-ink);
}

.avatar-figure__gold {
  fill: var(--color-avatar-gold);
}

.avatar-figure__outline {
  stroke: var(--color-avatar-ink);
  stroke-width: 2;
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

.avatar-figure__starry {
  fill: var(--color-avatar-starry);
}

.avatar-figure__moon {
  fill: var(--color-avatar-moon);
}

.avatar-figure__star {
  fill: var(--color-accent);
}

.avatar-figure__comet {
  stroke: var(--color-accent);
  stroke-width: 1.2;
  stroke-linecap: round;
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

.avatar-figure__aura {
  fill: var(--color-avatar-aura);
}

.avatar-figure__frame {
  fill: none;
  stroke: var(--color-avatar-frame);
  stroke-width: calc(12px * var(--frame-scale));
}

.avatar-figure__frame--gold-reel {
  stroke: var(--color-avatar-gold);
  stroke-width: calc(24px * var(--frame-scale));
}

.avatar-figure__frame--film-strip {
  stroke: var(--color-avatar-ink);
  stroke-width: calc(28px * var(--frame-scale));
}

.avatar-figure__frame--golden-star {
  stroke: var(--color-avatar-gold);
  stroke-width: calc(16px * var(--frame-scale));
}

.avatar-figure__frame--quiz-laurel {
  stroke: var(--color-avatar-gold);
  stroke-width: calc(8px * var(--frame-scale));
}

.avatar-figure__laurel {
  fill: var(--color-avatar-laurel);
}

.avatar-figure__bubble {
  fill: var(--color-avatar-frame);
}

.avatar-figure__usher {
  fill: var(--color-avatar-usher);
}

.avatar-figure__popcorn {
  fill: var(--color-avatar-popcorn);
  stroke: var(--color-avatar-gold);
  stroke-width: 1.5;
}
</style>
