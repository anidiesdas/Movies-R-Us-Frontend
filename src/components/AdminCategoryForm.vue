<script setup lang="ts">
import { reactive, ref, useId } from 'vue'

import type { AdminBadgeCategory } from '@/api/types'
import { useFormErrors } from '@/composables/useFormErrors'
import { t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'

/** Kategorie anlegen (ohne `category`) oder umbenennen; den Schlüssel vergibt das Backend */
const props = withDefaults(defineProps<{ category?: AdminBadgeCategory | null }>(), {
  category: null,
})
const emit = defineEmits<{ saved: []; cancel: [] }>()

const admin = useAdminStore()
const errors = useFormErrors()
const id = useId()
const busy = ref(false)
const form = reactive({
  nameDe: props.category?.nameDe ?? '',
  nameEn: props.category?.nameEn ?? '',
})

async function submit(): Promise<void> {
  busy.value = true
  errors.reset()
  const request = { nameDe: form.nameDe.trim(), nameEn: form.nameEn.trim() }
  try {
    if (props.category) {
      await admin.updateCategory(props.category.key, request)
    } else {
      await admin.createCategory(request)
    }
    emit('saved')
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
          :aria-describedby="`${id}-name-de-hint`"
        />
        <span :id="`${id}-name-de-hint`" class="admin-form__hint">
          {{ errors.field('nameDe') ?? t.admin.categories.nameHint }}
        </span>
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
          :aria-describedby="`${id}-name-en-hint`"
        />
        <span :id="`${id}-name-en-hint`" class="admin-form__hint">
          {{ errors.field('nameEn') }}
        </span>
      </label>
    </div>
    <div class="admin-form__actions">
      <button type="submit" class="button button--primary" :disabled="busy" :aria-busy="busy">
        {{ busy ? t.admin.saving : category ? t.admin.save : t.admin.create }}
      </button>
      <button type="button" class="button button--ghost" @click="emit('cancel')">
        {{ t.admin.cancel }}
      </button>
    </div>
  </form>
</template>

<style src="./admin-form.css" scoped></style>
