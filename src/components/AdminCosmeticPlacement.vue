<script setup lang="ts">
import { computed, useId } from 'vue'

import type { AvatarParts, CosmeticCategory, CosmeticPlacement } from '@/api/types'
import AvatarFigure from '@/components/AvatarFigure.vue'
import {
  BROW_SETTINGS,
  DEFAULT_PARTS,
  EYE_SETTINGS,
  type FaceSetting,
  faceOf,
  GLASSES_SETTINGS,
  MOUTH_SETTINGS,
  NOSE_SETTINGS,
} from '@/composables/useAvatar'
import { AS_DRAWN, WITH_SPACING } from '@/composables/useAvatarImages'
import { t } from '@/i18n'

/**
 * Feinjustierung eines Teils mit Reglern (wo Stufe 2 liegt: Augen, Augenbrauen, Nase, Mund, Brille) oder
 * einer Frisur bzw. Kopfbedeckung. Teile mit Reglern zeigen alle drei Stufen; die Stufen 1 und 3 liegen immer
 * einen festen Schritt darunter und darüber und wandern deshalb mit. Frisuren und Kopfbedeckungen haben keine
 * Regler und zeigen eine Vorschau der ganzen Figur.
 */
const props = withDefaults(
  defineProps<{ category: CosmeticCategory; cosmeticKey: string; image?: string | null }>(),
  { image: null },
)
const placement = defineModel<CosmeticPlacement>({ required: true })

const id = useId()
const LIMITS = { height: [-60, 60], size: [40, 200], spacing: [-60, 60] } as const
type Field = keyof typeof LIMITS

const SETTINGS: Partial<Record<CosmeticCategory, readonly FaceSetting[]>> = {
  FACE: EYE_SETTINGS,
  EYEBROWS: BROW_SETTINGS,
  NOSE: NOSE_SETTINGS,
  MOUTH: MOUTH_SETTINGS,
  FACE_ACCESSORY: GLASSES_SETTINGS,
}
const LEVELS = [1, 2, 3] as const

const fields = computed<Field[]>(() =>
  WITH_SPACING.includes(props.category) ? ['height', 'size', 'spacing'] : ['height', 'size'],
)

/** Neuer Wert aus dem Feld, auf die Grenzen begrenzt; leere oder ungültige Eingaben bleiben beim alten */
function set(field: Field, event: Event): void {
  const raw = (event.target as HTMLInputElement).value.trim()
  const value = Math.round(Number(raw))
  if (raw === '' || !Number.isFinite(value)) {
    return
  }
  const [min, max] = LIMITS[field]
  placement.value = { ...placement.value, [field]: Math.min(max, Math.max(min, value)) }
}

function reset(): void {
  placement.value = { ...AS_DRAWN }
}

/** Frisuren und Kopfbedeckungen ohne Regler zeigen nur die Standardstufe, dafür die ganze Figur */
const withLevels = computed(() => SETTINGS[props.category] !== undefined)

/** Avatar mit diesem Teil und allen Reglern seiner Ebene auf einer Stufe */
const previews = computed(() =>
  (withLevels.value ? LEVELS : ([2] as const)).map((level) => ({
    level,
    face: faceOf(
      Object.fromEntries((SETTINGS[props.category] ?? []).map((setting) => [setting, level])),
    ),
  })),
)
const parts = computed(() => {
  const next: AvatarParts = { ...DEFAULT_PARTS, [props.category]: props.cosmeticKey }
  // Haare hinten zeigt die Vorschau mit einer Frisur, die sie nicht sperrt
  if (props.category === 'HAIR_BACK') {
    next.HAIR_FRONT = 'hair_medium'
  }
  return next
})
function caption(level: number): string {
  return withLevels.value
    ? t.admin.cosmetics.placement.level(level)
    : t.admin.cosmetics.placement.preview
}
const uploads = computed(() => (props.image ? { [props.cosmeticKey]: props.image } : null))
</script>

<template>
  <fieldset class="admin-cosmetic-placement">
    <legend class="admin-cosmetic-placement__title">{{ t.admin.cosmetics.placement.title }}</legend>
    <p class="admin-cosmetic-placement__hint">{{ t.admin.cosmetics.placement.hint }}</p>
    <div class="admin-cosmetic-placement__fields">
      <label
        v-for="field in fields"
        :key="field"
        class="admin-cosmetic-placement__field"
        :for="`${id}-${field}`"
      >
        <span class="admin-cosmetic-placement__label">{{
          t.admin.cosmetics.placement[field]
        }}</span>
        <input
          :id="`${id}-${field}`"
          class="admin-cosmetic-placement__input"
          type="number"
          step="1"
          :min="LIMITS[field][0]"
          :max="LIMITS[field][1]"
          :value="placement[field]"
          @change="set(field, $event)"
        />
      </label>
      <button type="button" class="button button--ghost" @click="reset">
        {{ t.admin.cosmetics.placement.reset }}
      </button>
    </div>
    <ul class="admin-cosmetic-placement__previews">
      <li
        v-for="preview in previews"
        :key="preview.level"
        class="admin-cosmetic-placement__preview"
      >
        <AvatarFigure
          class="admin-cosmetic-placement__figure"
          :class="{ 'admin-cosmetic-placement__figure--full': !withLevels }"
          :crop="withLevels ? 'head' : 'full'"
          :parts="parts"
          :face="preview.face"
          :placements="{ [category]: placement }"
          :uploads="uploads"
          :label="caption(preview.level)"
        />
        <span class="admin-cosmetic-placement__level">{{ caption(preview.level) }}</span>
      </li>
    </ul>
  </fieldset>
</template>

<style scoped>
.admin-cosmetic-placement {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-field);
}

.admin-cosmetic-placement__title {
  padding-inline: 0.25rem;
  font-weight: 700;
}

.admin-cosmetic-placement__hint {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.admin-cosmetic-placement__fields {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1rem;
  align-items: flex-end;
}

.admin-cosmetic-placement__field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.admin-cosmetic-placement__label {
  font-weight: 700;
}

.admin-cosmetic-placement__input {
  inline-size: 7rem;
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  font: inherit;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-field);
}

.admin-cosmetic-placement__input:focus-visible {
  outline: 3px solid var(--color-focus-glow);
  border-color: var(--color-focus);
}

.admin-cosmetic-placement__previews {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 0;
  list-style: none;
}

.admin-cosmetic-placement__preview {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: center;
}

.admin-cosmetic-placement__figure {
  inline-size: 9rem;
  block-size: 9rem;
}

.admin-cosmetic-placement__figure--full {
  inline-size: 15rem;
  block-size: 20rem;
}

.admin-cosmetic-placement__level {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}
</style>
