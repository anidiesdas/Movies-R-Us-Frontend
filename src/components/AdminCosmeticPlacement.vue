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
  MOUTH_SETTINGS,
  NOSE_SETTINGS,
} from '@/composables/useAvatar'
import { WITH_SPACING } from '@/composables/useAvatarImages'
import { t } from '@/i18n'

/**
 * Feinjustierung eines Teils im Gesicht (wo Stufe 2 der Regler liegt) oder einer Frisur. Die Vorschau zeigt
 * im Gesicht alle drei Stufen; die Stufen 1 und 3 liegen immer einen festen Schritt darunter und darüber und
 * wandern deshalb mit. Frisuren haben keine Regler und zeigen eine Vorschau der ganzen Figur.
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
}
const LEVELS = [1, 2, 3] as const

const fields = computed<Field[]>(() =>
  WITH_SPACING.includes(props.category) ? ['height', 'size', 'spacing'] : ['height', 'size'],
)

/** Neuer Wert aus dem Feld, auf die Grenzen begrenzt; leere oder ungültige Eingaben bleiben beim alten */
function set(field: Field, event: Event): void {
  const value = Math.round(Number((event.target as HTMLInputElement).value))
  if (!Number.isFinite(value)) {
    return
  }
  const [min, max] = LIMITS[field]
  placement.value = { ...placement.value, [field]: Math.min(max, Math.max(min, value)) }
}

function reset(): void {
  placement.value = { height: 0, size: 100, spacing: 0 }
}

/** Frisuren ohne Regler zeigen nur die Standardstufe, dafür die ganze Figur */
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
  <fieldset class="admin-placement">
    <legend class="admin-placement__title">{{ t.admin.cosmetics.placement.title }}</legend>
    <p class="admin-placement__hint">{{ t.admin.cosmetics.placement.hint }}</p>
    <div class="admin-placement__fields">
      <label
        v-for="field in fields"
        :key="field"
        class="admin-placement__field"
        :for="`${id}-${field}`"
      >
        <span class="admin-placement__label">{{ t.admin.cosmetics.placement[field] }}</span>
        <input
          :id="`${id}-${field}`"
          class="admin-placement__input"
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
    <ul class="admin-placement__previews">
      <li v-for="preview in previews" :key="preview.level" class="admin-placement__preview">
        <AvatarFigure
          class="admin-placement__figure"
          :class="{ 'admin-placement__figure--full': !withLevels }"
          :crop="withLevels ? 'head' : 'full'"
          :parts="parts"
          :face="preview.face"
          :placements="{ [category]: placement }"
          :uploads="uploads"
          :label="caption(preview.level)"
        />
        <span class="admin-placement__level">{{ caption(preview.level) }}</span>
      </li>
    </ul>
  </fieldset>
</template>

<style scoped>
.admin-placement {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-field);
}

.admin-placement__title {
  padding-inline: 0.25rem;
  font-weight: 700;
}

.admin-placement__hint {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.admin-placement__fields {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1rem;
  align-items: flex-end;
}

.admin-placement__field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.admin-placement__label {
  font-weight: 700;
}

.admin-placement__input {
  inline-size: 7rem;
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  font: inherit;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-field);
}

.admin-placement__input:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  border-color: var(--color-focus);
}

.admin-placement__previews {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 0;
  list-style: none;
}

.admin-placement__preview {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: center;
}

.admin-placement__figure {
  inline-size: 9rem;
  block-size: 9rem;
}

.admin-placement__figure--full {
  inline-size: 15rem;
  block-size: 20rem;
}

.admin-placement__level {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}
</style>
