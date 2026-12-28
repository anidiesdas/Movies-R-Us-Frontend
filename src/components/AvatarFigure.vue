<script setup lang="ts">
import { computed, useId } from 'vue'

import type {
  AvatarParts,
  CosmeticCategory,
  CosmeticPlacement,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/api/types'
import {
  backgroundPart,
  DEFAULT_EYE_COLOR,
  DEFAULT_FACE,
  DEFAULT_HAIR_COLOR,
  DEFAULT_SKIN_TONE,
  eyeColorVar,
  type FaceSettings,
  hairColorVar,
  optionalPart,
  skinColorVar,
  TINTED_LAYERS,
} from '@/composables/useAvatar'
import {
  CANVAS,
  HEAD_VIEWBOX,
  imageOf,
  highlightImageOf,
  irisImageOf,
  PART_VIEWBOX,
  PART_VIEWBOX_BY_KEY,
  placementOf,
  skinImageOf,
} from '@/composables/useAvatarImages'

/**
 * Zeichnet den Avatar in Ebenen von hinten nach vorne (siehe `LAYERS`). Hintergrund, Aura, Rahmen und
 * Status-Bubble sind SVG; alle anderen Ebenen sind Bilder des Teams oder aus der Verwaltung, die auf
 * derselben Leinwand liegen (3:4, hier 432 × 576). Körper und Nase färbt ein SVG-Filter mit der
 * Hautfarbe, Frisur und Haare hinten mit der Haarfarbe, die Iris der Augen mit der Augenfarbe: Er multipliziert jedes Pixel mit der Farbe, so
 * werden weiße Flächen zur Farbe, graue Schatten zu dunkleren Tönen und schwarze Linien bleiben schwarz.
 * Mit `crop="head"` zeigt die Figur nur den Kopf in einem Kreis, für kleine Avatare in Menü und
 * Tab-Leiste. Farben kommen aus den Tokens `--color-avatar-*`.
 */
const props = withDefaults(
  defineProps<{
    parts: AvatarParts
    skinTone?: SkinTone | null
    hairColor?: HairColor | null
    eyeColor?: EyeColor | null
    face?: FaceSettings | null
    label?: string | null
    crop?: 'full' | 'head'
    /** Nur diese Ebene zeichnen, im Ausschnitt dieser Ebene, z. B. ein Teil allein für den Editor */
    only?: CosmeticCategory | null
    /** Feinjustierung je Ebene statt der gespeicherten, z. B. für die Vorschau in der Verwaltung */
    placements?: Partial<Record<CosmeticCategory, CosmeticPlacement>> | null
    /** Bilder je Teil statt der bekannten, z. B. ein hochgeladenes Bild in der Verwaltung */
    uploads?: Record<string, string> | null
  }>(),
  {
    skinTone: null,
    hairColor: null,
    eyeColor: null,
    face: null,
    label: null,
    crop: 'full',
    only: null,
    placements: null,
    uploads: null,
  },
)

const id = useId()
const clipId = `avatar-clip-${id}`
const shadowId = `avatar-shadow-${id}`
const tintIds = {
  skin: `avatar-skin-${id}`,
  hair: `avatar-hair-${id}`,
  eye: `avatar-eye-${id}`,
  shine: `avatar-shine-${id}`,
}
const eyeClipIds = { left: `avatar-eye-left-${id}`, right: `avatar-eye-right-${id}` }
function shows(layer: CosmeticCategory): boolean {
  return props.only === null || props.only === layer
}
const head = computed(() => props.crop === 'head')
const viewBox = computed(() => {
  if (props.only !== null) {
    return (
      PART_VIEWBOX_BY_KEY[props.parts[props.only] ?? ''] ??
      PART_VIEWBOX[props.only] ??
      `0 0 ${String(CANVAS.width)} ${String(CANVAS.height)}`
    )
  }
  return head.value ? HEAD_VIEWBOX : `0 0 ${String(CANVAS.width)} ${String(CANVAS.height)}`
})

/** Farben der Filter als Tokens */
const tints = computed(() => ({
  skin: skinColorVar(props.skinTone ?? DEFAULT_SKIN_TONE),
  hair: hairColorVar(props.hairColor ?? DEFAULT_HAIR_COLOR),
  eye: eyeColorVar(props.eyeColor ?? DEFAULT_EYE_COLOR),
  /*
   * Glanzlichter in einem helleren Ton der Haarfarbe statt in Weiß, sonst wirken sie auf dunklen Haaren
   * grau; Silber-Weiß sieht damit fast aus wie gezeichnet
   */
  shine: `color-mix(in srgb, ${hairColorVar(props.hairColor ?? DEFAULT_HAIR_COLOR)} 55%, var(--color-avatar-hair-shine))`,
}))
function filterOf(layer: CosmeticCategory): string | undefined {
  const tint = TINTED_LAYERS[layer]
  return tint ? `url(#${tintIds[tint]})` : undefined
}

const background = computed(() => backgroundPart(props.parts))
const aura = computed(() => optionalPart(props.parts, 'AURA'))
const frame = computed(() => optionalPart(props.parts, 'FRAME'))
const status = computed(() => optionalPart(props.parts, 'STATUS'))
/** Bild der gewählten Teile je Ebene, hochgeladen oder aus der App */
const images = computed(() => {
  const result: Partial<Record<CosmeticCategory, string>> = {}
  for (const [layer, key] of Object.entries(props.parts) as [CosmeticCategory, string][]) {
    const href = props.uploads?.[key] ?? imageOf(key)
    if (href) {
      result[layer] = href
    }
  }
  return result
})
/** Hautfarbene Teile der Augen, z. B. Lider; unter den Linien der Augen gezeichnet */
const eyeSkin = computed(() =>
  props.uploads?.[props.parts.FACE ?? ''] ? null : skinImageOf(props.parts.FACE),
)
/**
 * Hautfarbene Hände der Gegenstände in der Hand, unter deren Linien mit der Hautfarbe gefärbt, damit sie zur
 * Figur passen
 */
const handSkin = computed(() =>
  props.uploads?.[props.parts.HAND_ITEM ?? ''] ? null : skinImageOf(props.parts.HAND_ITEM),
)
/** Iris der Augen, über den Linien mit der Augenfarbe gefärbt */
const eyeIris = computed(() =>
  props.uploads?.[props.parts.FACE ?? ''] ? null : irisImageOf(props.parts.FACE),
)
/** Glanzlichter der Haare, ungefärbt über Frisur und Haaren hinten */
const highlights = computed(() => {
  const result: Partial<Record<CosmeticCategory, string>> = {}
  for (const layer of ['HAIR_BACK', 'HAIR_FRONT'] as const) {
    const key = props.parts[layer]
    const href = key && !props.uploads?.[key] ? highlightImageOf(key) : null
    if (href) {
      result[layer] = href
    }
  }
  return result
})
/** Bildebenen zwischen Körper und Rahmen in Zeichenreihenfolge; Augen zeichnet die Vorlage eigens */
const BEHIND: CosmeticCategory[] = ['HAIR_BACK', 'BODY', 'NOSE']
const BETWEEN: CosmeticCategory[] = ['MOUTH']

/**
 * Bodenschatten: Die Figur steht auf jedem Hintergrund auf einem weichen Schatten unter den Füßen.
 * Haustiere, die auf dem Boden sitzen, bekommen einen eigenen (Mitte x, Boden y, halbe Breite).
 */
const FIGURE_SHADOW = { cx: 216, cy: 522, rx: 124, ry: 21 }
const PET_SHADOWS: Record<string, [number, number, number]> = {
  pet_yeti_ball: [312, 522, 56],
  pet_yeti_sitting: [105, 515, 54],
}
const petShadow = computed(() => {
  const shadow = PET_SHADOWS[props.parts.PET ?? '']
  return shadow ? { cx: shadow[0], cy: shadow[1], rx: shadow[2], ry: shadow[2] * 0.16 } : null
})
const FRONT: CosmeticCategory[] = [
  'HAIR_FRONT',
  'FACE_ACCESSORY',
  'OUTFIT',
  'HAND_ITEM',
  'SHOES',
  'HEADWEAR',
]
/** Lage eines Bildes auf der Leinwand */
const FULL = { x: 0, y: 0, ...CANVAS, preserveAspectRatio: 'xMidYMid meet' }

/**
 * Augen, Nase und Mund wie bei Spielfiguren: Jede Stufe verschiebt oder vergrößert das Bild um einen festen
 * Punkt des Teils auf der Leinwand. Augen und Nase stehen mit ihrem tiefsten Pixel auf einer gemeinsamen
 * Grundlinie (`BASELINE`) und wachsen von dort aus, damit sie bei jeder Größe darauf stehen bleiben. Die
 * Augen werden in zwei Hälften gezeichnet, damit sich ihr Abstand ändern lässt. Punkte und Schritte in
 * Bildpunkten der Zeichenfläche, passend zum Gesicht der Figur.
 */
const FACE_CENTER_X = CANVAS.width / 2
const BASELINE = 202
/**
 * Schritte der Regler je Stufe; Größen als Faktoren zu Stufe 2. Wo Stufe 2 liegt, legt die Verwaltung je
 * Teil fest (`placementOf`), die Stufen 1 und 3 wandern mit.
 */
const EYE = { y: BASELINE, offset: 38, spacingStep: 7, heightStep: 8, sizes: [0.85, 1, 1.15] }
const BROW = { y: 142, offset: 38, spacingStep: 7, heightStep: 8, sizes: [0.85, 1, 1.15] }
const NOSE = { y: BASELINE, heightStep: 4, sizes: [0.8, 1, 1.25] }
const MOUTH = { y: 220, heightStep: 6, sizes: [0.8, 1, 1.2] }
/** Brillen wachsen um die Mitte der Gläser, damit sie bei jeder Größe vor den Augen bleiben */
const GLASSES = { y: 178, heightStep: 6, sizes: [0.88, 1, 1.12] }

function scaled(x: number, y: number, size: number, dx: number, dy: number): string {
  const [cx, cy] = [String(x), String(y)]
  // Gerundet, damit z. B. 0,8 × 0,8 als 0.64 statt 0.6400000000000001 im Attribut steht
  size = Math.round(size * 1000) / 1000
  return `translate(${String(dx)} ${String(dy)}) translate(${cx} ${cy}) scale(${String(size)}) translate(-${cx} -${cy})`
}
const steps = computed(() => props.face ?? DEFAULT_FACE)
/** Feinjustierung des gewählten Teils einer Ebene */
function placed(layer: CosmeticCategory): CosmeticPlacement {
  return props.placements?.[layer] ?? placementOf(props.parts[layer])
}
/** Stufe 2 der Regler, auf der die Feinjustierung aus der Verwaltung liegt */
const STANDARD_LEVEL = 2
/** Verschiebung durch den Regler: Stufen über oder unter der Standardstufe mal Schritt */
function offset(level: number, step: number): number {
  return (level - STANDARD_LEVEL) * step
}
/** Zwei Hälften links und rechts der Mitte, jede um ihre eigene Mitte vergrößert */
function halves(center: { y: number; offset: number }, size: number, spread: number, lift: number) {
  return (['left', 'right'] as const).map((side) => {
    const direction = side === 'left' ? -1 : 1
    return {
      side,
      clip: `url(#${eyeClipIds[side]})`,
      transform: scaled(
        FACE_CENTER_X + direction * center.offset,
        center.y,
        size,
        direction * spread,
        -lift,
      ),
    }
  })
}
const eyeHalves = computed(() => {
  const face = steps.value
  const place = placed('FACE')
  return halves(
    EYE,
    (place.size / 100) * (EYE.sizes[face.eyeSize - 1] ?? 1),
    place.spacing + offset(face.eyeSpacing, EYE.spacingStep),
    place.height + offset(face.eyeHeight, EYE.heightStep),
  )
})
/**
 * Augenbrauen in zwei Hälften wie die Augen, ganz unabhängig von ihnen: Nur die eigenen Regler und die
 * Feinjustierung der Brauen verschieben und vergrößern sie. Die Schritte sind so groß wie bei den Augen,
 * damit man Brauen und Augen gleich weit verschieben kann.
 */
const browHalves = computed(() => {
  const face = steps.value
  const place = placed('EYEBROWS')
  return halves(
    BROW,
    (place.size / 100) * (BROW.sizes[face.browSize - 1] ?? 1),
    place.spacing + offset(face.browSpacing, BROW.spacingStep),
    place.height + offset(face.browHeight, BROW.heightStep),
  )
})
/**
 * Frisuren und Kopfbedeckungen haben keine Regler; die Verwaltung verschiebt und vergrößert sie um die Mitte des
 * Kopfs
 */
const HEAD_CENTER_Y = 160
function hairTransform(layer: CosmeticCategory): string {
  const place = placed(layer)
  return scaled(FACE_CENTER_X, HEAD_CENTER_Y, place.size / 100, 0, -place.height)
}
const featureTransforms = computed<Partial<Record<CosmeticCategory, string>>>(() => {
  const face = steps.value
  const nose = placed('NOSE')
  const mouth = placed('MOUTH')
  const glasses = placed('FACE_ACCESSORY')
  return {
    HAIR_BACK: hairTransform('HAIR_BACK'),
    HAIR_FRONT: hairTransform('HAIR_FRONT'),
    HEADWEAR: hairTransform('HEADWEAR'),
    NOSE: scaled(
      FACE_CENTER_X,
      NOSE.y,
      (nose.size / 100) * (NOSE.sizes[face.noseSize - 1] ?? 1),
      0,
      -(nose.height + offset(face.noseHeight, NOSE.heightStep)),
    ),
    MOUTH: scaled(
      FACE_CENTER_X,
      MOUTH.y,
      (mouth.size / 100) * (MOUTH.sizes[face.mouthSize - 1] ?? 1),
      0,
      -(mouth.height + offset(face.mouthHeight, MOUTH.heightStep)),
    ),
    FACE_ACCESSORY: scaled(
      FACE_CENTER_X,
      GLASSES.y,
      (glasses.size / 100) * (GLASSES.sizes[face.glassesSize - 1] ?? 1),
      0,
      -(glasses.height + offset(face.glassesHeight, GLASSES.heightStep)),
    ),
  }
})

/** Kreis für den Kopf-Ausschnitt, abgerundetes Rechteck für die ganze Figur */
const CIRCLE = { cx: 216, cy: 160, r: 120 }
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
      <clipPath :id="eyeClipIds.left">
        <rect :width="FACE_CENTER_X" :height="CANVAS.height" />
      </clipPath>
      <clipPath :id="eyeClipIds.right">
        <rect :x="FACE_CENTER_X" :width="FACE_CENTER_X" :height="CANVAS.height" />
      </clipPath>
      <filter
        v-for="(color, tint) in tints"
        :id="tintIds[tint]"
        :key="tint"
        color-interpolation-filters="sRGB"
      >
        <feFlood :style="{ floodColor: color }" result="tint" />
        <feComposite
          in="SourceGraphic"
          in2="tint"
          operator="arithmetic"
          k1="1"
          k2="0"
          k3="0"
          k4="0"
        />
      </filter>
      <radialGradient :id="shadowId">
        <stop offset="0" class="avatar-figure__shadow-stop" stop-opacity="0.34" />
        <stop offset="0.35" class="avatar-figure__shadow-stop" stop-opacity="0.26" />
        <stop offset="0.7" class="avatar-figure__shadow-stop" stop-opacity="0.1" />
        <stop offset="1" class="avatar-figure__shadow-stop" stop-opacity="0" />
      </radialGradient>
    </defs>

    <g :clip-path="`url(#${clipId})`">
      <!-- Ebene 1: Hintergrund (Raster 120 × 160) -->
      <image
        v-if="shows('BACKGROUND') && images.BACKGROUND"
        data-layer="BACKGROUND"
        :href="images.BACKGROUND"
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
        v-if="shows('AURA') && images.AURA"
        data-layer="AURA"
        :href="images.AURA"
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

      <ellipse
        v-if="props.only === null && images.BODY"
        data-shadow
        v-bind="FIGURE_SHADOW"
        :fill="`url(#${shadowId})`"
      />

      <!-- Ebenen 3–14: Bilder auf der Leinwand, Haut und Haare gefärbt -->
      <template v-for="layer in BEHIND" :key="layer">
        <template v-if="shows(layer) && images[layer]">
          <image
            :data-layer="layer"
            :href="images[layer]"
            :filter="filterOf(layer)"
            :transform="featureTransforms[layer]"
            v-bind="FULL"
          />
          <image
            v-if="highlights[layer]"
            :href="highlights[layer]"
            :transform="featureTransforms[layer]"
            :filter="`url(#${tintIds.shine})`"
            data-highlight
            v-bind="FULL"
          />
        </template>
      </template>
      <g v-if="shows('FACE') && images.FACE" data-layer="FACE">
        <g v-for="half in eyeHalves" :key="half.side" :transform="half.transform">
          <image
            v-if="eyeSkin"
            :href="eyeSkin"
            :clip-path="half.clip"
            :filter="`url(#${tintIds.skin})`"
            data-skin
            v-bind="FULL"
          />
          <image :href="images.FACE" :clip-path="half.clip" v-bind="FULL" />
          <image
            v-if="eyeIris"
            :href="eyeIris"
            :clip-path="half.clip"
            :filter="`url(#${tintIds.eye})`"
            data-iris
            v-bind="FULL"
          />
        </g>
      </g>
      <template v-for="layer in BETWEEN" :key="layer">
        <template v-if="shows(layer) && images[layer]">
          <image
            :data-layer="layer"
            :href="images[layer]"
            :filter="filterOf(layer)"
            :transform="featureTransforms[layer]"
            v-bind="FULL"
          />
          <image
            v-if="highlights[layer]"
            :href="highlights[layer]"
            :transform="featureTransforms[layer]"
            :filter="`url(#${tintIds.shine})`"
            data-highlight
            v-bind="FULL"
          />
        </template>
      </template>
      <g v-if="shows('EYEBROWS') && images.EYEBROWS" data-layer="EYEBROWS">
        <g v-for="half in browHalves" :key="half.side" :transform="half.transform">
          <image
            :href="images.EYEBROWS"
            :clip-path="half.clip"
            :filter="`url(#${tintIds.hair})`"
            v-bind="FULL"
          />
        </g>
      </g>
      <template v-for="layer in FRONT" :key="layer">
        <template v-if="shows(layer) && images[layer]">
          <image
            v-if="layer === 'HAND_ITEM' && handSkin"
            :href="handSkin"
            :filter="`url(#${tintIds.skin})`"
            data-skin
            v-bind="FULL"
          />
          <image
            :data-layer="layer"
            :href="images[layer]"
            :filter="filterOf(layer)"
            :transform="featureTransforms[layer]"
            v-bind="FULL"
          />
          <image
            v-if="highlights[layer]"
            :href="highlights[layer]"
            :transform="featureTransforms[layer]"
            :filter="`url(#${tintIds.shine})`"
            data-highlight
            v-bind="FULL"
          />
        </template>
      </template>
    </g>

    <!-- Ebene 12: Rahmen -->
    <image
      v-if="shows('FRAME') && images.FRAME"
      data-layer="FRAME"
      :href="images.FRAME"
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
      v-if="shows('STATUS') && images.STATUS"
      data-layer="STATUS"
      :href="images.STATUS"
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

    <!-- Oberste Ebene: Haustier, auch über Rahmen und Status-Bubble -->
    <g v-if="shows('PET') && images.PET" data-layer="PET" :clip-path="`url(#${clipId})`">
      <ellipse v-if="petShadow" v-bind="petShadow" :fill="`url(#${shadowId})`" data-shadow />
      <image :href="images.PET" v-bind="FULL" />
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

.avatar-figure__shadow-stop {
  stop-color: var(--color-avatar-shadow);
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
