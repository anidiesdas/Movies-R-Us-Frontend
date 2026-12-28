<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'

import type { AdminMilestone, MilestoneType } from '@/api/types'
import { useFormErrors } from '@/composables/useFormErrors'
import { localName, t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'

/** Meilenstein anlegen (ohne `milestone`) oder ändern; der Schlüssel bleibt nach dem Anlegen fest */
const props = withDefaults(defineProps<{ milestone?: AdminMilestone | null }>(), {
  milestone: null,
})
const emit = defineEmits<{ saved: [milestone: AdminMilestone]; cancel: [] }>()

/** Regeln in der Reihenfolge der Auswahl; die letzten drei lassen sich noch nicht verdienen */
const TYPES: MilestoneType[] = [
  'MOVIES_WATCHED',
  'MOVIES_RATED',
  'DECADES_WATCHED',
  'GENRES_WATCHED',
  'MOVIES_ON_ONE_DAY',
  'COLLECTIONS_COMPLETED',
  'LEVEL_REACHED',
  'ONBOARDING_FINISHED',
  'MOVIE_NIGHTS_JOINED',
  'QUIZZES_WON',
]

const admin = useAdminStore()
const errors = useFormErrors()
const id = useId()
const busy = ref(false)

const form = reactive({
  key: props.milestone?.key ?? '',
  type: props.milestone?.type ?? 'MOVIES_WATCHED',
  target: props.milestone?.target ?? 1,
  badge: props.milestone ? props.milestone.badgeCategory !== null : true,
  badgeCategory: props.milestone?.badgeCategory ?? admin.categories[0]?.key ?? '',
  nameDe: props.milestone?.nameDe ?? '',
  nameEn: props.milestone?.nameEn ?? '',
  descriptionDe: props.milestone?.descriptionDe ?? '',
  descriptionEn: props.milestone?.descriptionEn ?? '',
  // Neue Meilensteine sind aus, bis sie fertig eingerichtet sind
  enabled: props.milestone?.enabled ?? false,
})

const editing = computed(() => props.milestone !== null)
/** Regel und Zielwert von Meilensteinen aus dem Google Sheet stehen fest */
const fromSheet = computed(() => props.milestone?.fromSheet ?? false)
/** Eigene Regeln gibt es nur für Meilensteine aus dem Google Sheet */
const types = computed(() => (fromSheet.value ? [form.type] : TYPES))
/** Voraussetzung, die die App selbst baut, wenn keine eingetragen ist */
const preview = computed(() => t.milestones.text(form.type, form.target || 1))

async function submit(): Promise<void> {
  busy.value = true
  errors.reset()
  const request = {
    type: form.type,
    target: form.target || 1,
    badgeCategory: form.badge ? form.badgeCategory : undefined,
    nameDe: form.badge ? form.nameDe.trim() : undefined,
    nameEn: form.badge ? form.nameEn.trim() : undefined,
    descriptionDe: form.badge ? form.descriptionDe.trim() : undefined,
    descriptionEn: form.badge ? form.descriptionEn.trim() : undefined,
    enabled: form.enabled,
  }
  try {
    const saved = props.milestone
      ? await admin.updateMilestone(props.milestone.key, request)
      : await admin.createMilestone({ ...request, key: form.key.trim() })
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
    <div class="admin-form__grid">
      <label v-if="!editing" class="admin-form__field" :for="`${id}-key`">
        <span class="admin-form__label">{{ t.admin.key }}</span>
        <input
          :id="`${id}-key`"
          v-model="form.key"
          class="admin-form__input"
          type="text"
          autocomplete="off"
          maxlength="40"
          required
          :aria-describedby="`${id}-key-hint`"
          :aria-invalid="errors.field('key') !== null"
        />
        <span :id="`${id}-key-hint`" class="admin-form__hint">
          {{ errors.field('key') ?? t.admin.milestones.keyHint }}
        </span>
      </label>
      <label class="admin-form__field" :for="`${id}-type`">
        <span class="admin-form__label">{{ t.admin.milestones.type }}</span>
        <select
          :id="`${id}-type`"
          v-model="form.type"
          class="admin-form__input"
          :disabled="fromSheet"
          :aria-describedby="fromSheet ? `${id}-type-hint` : undefined"
        >
          <option v-for="type in types" :key="type" :value="type">
            {{ t.milestones.types[type] }}
          </option>
        </select>
        <span v-if="fromSheet" :id="`${id}-type-hint`" class="admin-form__hint">
          {{ t.admin.milestones.ruleFromSheet }}
        </span>
      </label>
      <label class="admin-form__field" :for="`${id}-target`">
        <span class="admin-form__label">{{ t.admin.milestones.target }}</span>
        <input
          :id="`${id}-target`"
          v-model.number="form.target"
          class="admin-form__input"
          type="number"
          min="1"
          max="100000"
          step="1"
          required
          :disabled="fromSheet"
          :aria-describedby="`${id}-target-hint`"
          :aria-invalid="errors.field('target') !== null"
        />
        <span :id="`${id}-target-hint`" class="admin-form__hint">
          {{ errors.field('target') ?? (fromSheet ? '' : preview) }}
        </span>
      </label>
    </div>

    <label class="admin-form__check" :for="`${id}-badge`">
      <input
        :id="`${id}-badge`"
        v-model="form.badge"
        type="checkbox"
        class="admin-form__box"
        :disabled="fromSheet"
      />
      {{ t.admin.milestones.badge }}
    </label>
    <div v-if="form.badge" class="admin-form__grid">
      <label class="admin-form__field" :for="`${id}-category`">
        <span class="admin-form__label">{{ t.admin.milestones.category }}</span>
        <select :id="`${id}-category`" v-model="form.badgeCategory" class="admin-form__input">
          <option v-for="category in admin.categories" :key="category.key" :value="category.key">
            {{ localName(category) }}
          </option>
        </select>
      </label>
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
        />
      </label>
    </div>

    <div v-if="form.badge" class="admin-form__grid">
      <label class="admin-form__field" :for="`${id}-description-de`">
        <span class="admin-form__label">{{ t.admin.milestones.descriptionDe }}</span>
        <textarea
          :id="`${id}-description-de`"
          v-model="form.descriptionDe"
          class="admin-form__input"
          lang="de"
          rows="2"
          maxlength="200"
          :aria-describedby="`${id}-description-hint`"
        />
      </label>
      <label class="admin-form__field" :for="`${id}-description-en`">
        <span class="admin-form__label">{{ t.admin.milestones.descriptionEn }}</span>
        <textarea
          :id="`${id}-description-en`"
          v-model="form.descriptionEn"
          class="admin-form__input"
          lang="en"
          rows="2"
          maxlength="200"
          :aria-describedby="`${id}-description-hint`"
        />
      </label>
    </div>
    <p v-if="form.badge" :id="`${id}-description-hint`" class="admin-form__hint">
      {{ fromSheet ? t.admin.milestones.sheetHint : t.admin.milestones.descriptionHint(preview) }}
    </p>

    <label class="admin-form__check" :for="`${id}-enabled`">
      <input :id="`${id}-enabled`" v-model="form.enabled" type="checkbox" class="admin-form__box" />
      {{ t.admin.toggle(form.badge && form.nameDe ? form.nameDe : preview) }}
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
