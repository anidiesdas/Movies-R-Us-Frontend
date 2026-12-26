<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'

import { useAppConfig } from '@/api/injection'
import type { AdminCosmetic, CosmeticCategory, Rarity, UnlockType } from '@/api/types'
import { backendUrl } from '@/api/urls'
import AdminCosmeticPlacement from '@/components/AdminCosmeticPlacement.vue'
import { LAYERS } from '@/composables/useAvatar'
import { AS_DRAWN, PLACEABLE } from '@/composables/useAvatarImages'
import { useFormErrors } from '@/composables/useFormErrors'
import { localName, t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'

/**
 * Cosmetic anlegen (ohne `cosmetic`, auf der Ebene `category`) oder ändern. Schlüssel und Ebene
 * bleiben nach dem Anlegen fest; ein Teil mit Meilenstein ist frei, sobald jemand ihn erreicht.
 */
const props = withDefaults(
  defineProps<{ cosmetic?: AdminCosmetic | null; category?: CosmeticCategory }>(),
  { cosmetic: null, category: 'HAIR_FRONT' },
)
const emit = defineEmits<{ saved: [cosmetic: AdminCosmetic]; cancel: [] }>()

const RARITIES: Rarity[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY']
const UNLOCK_TYPES: UnlockType[] = ['STARTER', 'MILESTONE', 'CHALLENGE']

const admin = useAdminStore()
const errors = useFormErrors()
const id = useId()
const busy = ref(false)

const form = reactive({
  key: props.cosmetic?.key ?? '',
  category: props.cosmetic?.category ?? props.category,
  rarity: props.cosmetic?.rarity ?? 'COMMON',
  unlockType: props.cosmetic?.unlockType ?? 'MILESTONE',
  milestoneKey: props.cosmetic?.milestoneKey ?? '',
  nameDe: props.cosmetic?.nameDe ?? '',
  nameEn: props.cosmetic?.nameEn ?? '',
  // Neue Teile sind aus, bis ihr Bild hochgeladen ist
  enabled: props.cosmetic?.enabled ?? false,
  blocksHairBack: props.cosmetic?.blocksHairBack ?? false,
  placement: { ...(props.cosmetic?.placement ?? AS_DRAWN) },
})

const editing = computed(() => props.cosmetic !== null)
const config = useAppConfig()
/** Augen, Augenbrauen, Nase und Mund lassen sich feinjustieren, sobald der Schlüssel feststeht */
const placeable = computed(() => PLACEABLE.includes(form.category) && form.key.trim() !== '')
const image = computed(() =>
  props.cosmetic?.imageUrl ? backendUrl(props.cosmetic.imageUrl, config.apiBaseUrl) : null,
)

/** Meilensteine zur Auswahl, z. B. „Erster Film · 1 Film gesehen“ */
const milestoneOptions = computed(() =>
  admin.milestones.map((milestone) => {
    const rule = t.milestones.text(milestone.type, milestone.target)
    const name = milestone.badgeCategory ? localName(milestone) : null
    return { key: milestone.key, label: name ? `${name} · ${rule}` : rule }
  }),
)

async function submit(): Promise<void> {
  busy.value = true
  errors.reset()
  const request = {
    rarity: form.rarity,
    unlockType: form.unlockType,
    milestoneKey:
      form.unlockType === 'MILESTONE' && form.milestoneKey ? form.milestoneKey : undefined,
    nameDe: form.nameDe.trim(),
    nameEn: form.nameEn.trim(),
    enabled: form.enabled,
    blocksHairBack: form.category === 'HAIR_FRONT' && form.blocksHairBack,
    placement: PLACEABLE.includes(form.category) ? form.placement : undefined,
  }
  try {
    const saved = props.cosmetic
      ? await admin.updateCosmetic(props.cosmetic.key, request)
      : await admin.createCosmetic({ ...request, key: form.key.trim(), category: form.category })
    emit('saved', saved)
  } catch (error) {
    errors.capture(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="admin-form card" novalidate @submit.prevent="submit">
    <p v-if="errors.message.value" class="notice notice--error" role="alert">
      {{ errors.message.value }}
    </p>
    <div v-if="!editing" class="admin-form__grid">
      <label class="admin-form__field" :for="`${id}-key`">
        <span class="admin-form__label">{{ t.admin.key }}</span>
        <input
          :id="`${id}-key`"
          v-model="form.key"
          class="admin-form__input"
          type="text"
          autocomplete="off"
          maxlength="60"
          required
          :aria-describedby="`${id}-key-hint`"
          :aria-invalid="errors.field('key') !== null"
        />
        <span :id="`${id}-key-hint`" class="admin-form__hint">
          {{ errors.field('key') ?? t.admin.cosmetics.keyHint }}
        </span>
      </label>
      <label class="admin-form__field" :for="`${id}-category`">
        <span class="admin-form__label">{{ t.admin.cosmetics.category }}</span>
        <select :id="`${id}-category`" v-model="form.category" class="admin-form__input">
          <option v-for="layer in LAYERS" :key="layer" :value="layer">
            {{ t.avatar.categories[layer] }}
          </option>
        </select>
      </label>
    </div>
    <div class="admin-form__grid">
      <label class="admin-form__field" :for="`${id}-name-de`">
        <span class="admin-form__label">{{ t.admin.nameDe }}</span>
        <input
          :id="`${id}-name-de`"
          v-model="form.nameDe"
          class="admin-form__input"
          type="text"
          lang="de"
          maxlength="60"
          required
          :aria-invalid="errors.field('nameDe') !== null"
        />
      </label>
      <label class="admin-form__field" :for="`${id}-name-en`">
        <span class="admin-form__label">{{ t.admin.nameEn }}</span>
        <input
          :id="`${id}-name-en`"
          v-model="form.nameEn"
          class="admin-form__input"
          type="text"
          lang="en"
          maxlength="60"
          required
          :aria-invalid="errors.field('nameEn') !== null"
        />
      </label>
      <label class="admin-form__field" :for="`${id}-rarity`">
        <span class="admin-form__label">{{ t.admin.cosmetics.rarity }}</span>
        <select :id="`${id}-rarity`" v-model="form.rarity" class="admin-form__input">
          <option v-for="rarity in RARITIES" :key="rarity" :value="rarity">
            {{ t.admin.cosmetics.rarities[rarity] }}
          </option>
        </select>
      </label>
    </div>
    <div class="admin-form__grid">
      <label class="admin-form__field" :for="`${id}-unlock`">
        <span class="admin-form__label">{{ t.admin.cosmetics.unlockType }}</span>
        <select :id="`${id}-unlock`" v-model="form.unlockType" class="admin-form__input">
          <option v-for="type in UNLOCK_TYPES" :key="type" :value="type">
            {{ t.admin.cosmetics.unlockTypes[type] }}
          </option>
        </select>
      </label>
      <label
        v-if="form.unlockType === 'MILESTONE'"
        class="admin-form__field"
        :for="`${id}-milestone`"
      >
        <span class="admin-form__label">{{ t.admin.cosmetics.milestone }}</span>
        <select :id="`${id}-milestone`" v-model="form.milestoneKey" class="admin-form__input">
          <option value="" disabled>{{ t.admin.cosmetics.chooseMilestone }}</option>
          <option v-for="option in milestoneOptions" :key="option.key" :value="option.key">
            {{ option.label }}
          </option>
        </select>
      </label>
    </div>

    <label
      v-if="form.category === 'HAIR_FRONT'"
      class="admin-form__check"
      :for="`${id}-blocks-hair-back`"
    >
      <input
        :id="`${id}-blocks-hair-back`"
        v-model="form.blocksHairBack"
        type="checkbox"
        class="admin-form__box"
      />
      {{ t.admin.cosmetics.blocksHairBack }}
    </label>

    <AdminCosmeticPlacement
      v-if="placeable"
      v-model="form.placement"
      :category="form.category"
      :cosmetic-key="form.key.trim()"
      :image="image"
    />

    <label class="admin-form__check" :for="`${id}-enabled`">
      <input :id="`${id}-enabled`" v-model="form.enabled" type="checkbox" class="admin-form__box" />
      {{ t.admin.toggle(form.nameDe || form.key || t.admin.cosmetics.add) }}
    </label>

    <div class="admin-form__actions">
      <button type="submit" class="button button--primary" :disabled="busy" :aria-busy="busy">
        {{ busy ? t.admin.saving : editing ? t.admin.save : t.admin.create }}
      </button>
      <button type="button" class="button button--ghost" @click="emit('cancel')">
        {{ t.admin.cancel }}
      </button>
    </div>
  </form>
</template>

<style src="./admin-form.css" scoped></style>
