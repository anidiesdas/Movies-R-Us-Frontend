<script setup lang="ts">
import { computed, ref } from 'vue'

import { ApiError } from '@/api/errors'
import type { AdminBadgeCategory } from '@/api/types'
import AdminCategoryForm from '@/components/AdminCategoryForm.vue'
import AppIcon from '@/components/AppIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { localName, t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'

/** Kategorien der Abzeichen: anlegen, umbenennen, verschieben und löschen, solange sie leer sind */
const admin = useAdminStore()

/** Schlüssel der Kategorie im Formular; `''` für eine neue, `null` ohne Formular */
const editing = ref<string | null>(null)
const busy = ref(false)
const status = ref<string | null>(null)
const error = ref<string | null>(null)
const deleting = ref<AdminBadgeCategory | null>(null)
const deleteError = ref<string | null>(null)

/** Zählt selbst mit, damit die Zahl nach dem Verschieben eines Meilensteins sofort stimmt */
const counts = computed(() => {
  const result = new Map<string, number>()
  for (const { badgeCategory } of admin.milestones) {
    if (badgeCategory) {
      result.set(badgeCategory, (result.get(badgeCategory) ?? 0) + 1)
    }
  }
  return result
})

function message(caught: unknown): string {
  return caught instanceof ApiError ? caught.message : t.admin.loadError
}

async function move(category: AdminBadgeCategory, direction: -1 | 1): Promise<void> {
  busy.value = true
  status.value = null
  error.value = null
  try {
    await admin.moveCategory(category.key, direction)
    status.value = t.admin.saved
  } catch (caught) {
    error.value = message(caught)
  } finally {
    busy.value = false
  }
}

function saved(): void {
  editing.value = null
  status.value = t.admin.saved
  error.value = null
}

async function confirmDelete(): Promise<void> {
  if (!deleting.value) {
    return
  }
  busy.value = true
  deleteError.value = null
  try {
    await admin.deleteCategory(deleting.value.key)
    deleting.value = null
    status.value = t.admin.saved
  } catch (caught) {
    deleteError.value = message(caught)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="admin-list" :aria-label="t.admin.tabs.categories">
    <p class="admin-list__intro">{{ t.admin.categories.intro }}</p>
    <p class="admin-list__status" role="status">{{ status }}</p>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>

    <button
      v-if="editing !== ''"
      type="button"
      class="button button--primary admin-list__add"
      @click="editing = ''"
    >
      <AppIcon name="plus" :size="18" />
      {{ t.admin.categories.add }}
    </button>
    <AdminCategoryForm v-else @saved="saved" @cancel="editing = null" />

    <ol class="admin-list__items">
      <li
        v-for="(category, index) in admin.categories"
        :key="category.key"
        class="admin-list__item"
        :data-key="category.key"
      >
        <AdminCategoryForm
          v-if="editing === category.key"
          :category="category"
          @saved="saved"
          @cancel="editing = null"
        />
        <template v-else>
          <div class="admin-list__main">
            <p class="admin-list__name">{{ localName(category) }}</p>
            <p class="admin-list__meta">
              <code class="admin-list__key">{{ category.key }}</code>
              <span>{{ category.nameDe }} / {{ category.nameEn }}</span>
              <span class="chip">
                {{ t.admin.categories.count(counts.get(category.key) ?? 0) }}
              </span>
            </p>
          </div>
          <div class="admin-list__actions">
            <button
              type="button"
              class="button button--ghost button--small admin-list__icon"
              :aria-label="t.admin.moveUp(localName(category))"
              :title="t.admin.moveUp(localName(category))"
              :disabled="index === 0 || busy"
              @click="move(category, -1)"
            >
              <AppIcon class="admin-list__up" name="chevron-down" :size="18" />
            </button>
            <button
              type="button"
              class="button button--ghost button--small admin-list__icon"
              :aria-label="t.admin.moveDown(localName(category))"
              :title="t.admin.moveDown(localName(category))"
              :disabled="index === admin.categories.length - 1 || busy"
              @click="move(category, 1)"
            >
              <AppIcon name="chevron-down" :size="18" />
            </button>
            <button
              type="button"
              class="button button--ghost button--small"
              @click="editing = category.key"
            >
              <AppIcon name="edit" :size="16" />
              {{ t.admin.categories.rename }}
            </button>
            <button
              v-if="!counts.has(category.key)"
              type="button"
              class="button button--danger button--small"
              @click="deleting = category"
            >
              <AppIcon name="trash" :size="16" />
              {{ t.admin.milestones.delete }}
            </button>
          </div>
        </template>
      </li>
    </ol>

    <ConfirmDialog
      :open="deleting !== null"
      :title="t.admin.categories.deleteTitle(deleting ? localName(deleting) : '')"
      :text="t.admin.categories.deleteText"
      :confirm-label="t.admin.milestones.delete"
      danger
      :busy="busy"
      :error="deleteError"
      @confirm="confirmDelete"
      @cancel="deleting = null"
    />
  </section>
</template>

<style src="./admin-list.css" scoped></style>
