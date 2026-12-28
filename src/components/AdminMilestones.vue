<script setup lang="ts">
import { computed, ref } from 'vue'

import { ApiError } from '@/api/errors'
import type { AdminMilestone } from '@/api/types'
import AdminMilestoneForm from '@/components/AdminMilestoneForm.vue'
import AppIcon from '@/components/AppIcon.vue'
import BadgeIcon from '@/components/BadgeIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { appIconOf } from '@/composables/useBadgeIcons'
import { IMAGE_ACCEPT, pickImage } from '@/composables/useImageFile'
import { localName, requirementText, t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'

/**
 * Meilensteine in der Reihenfolge der Abzeichen-Seite: anlegen, ändern, an- und ausschalten,
 * verschieben, das Icon austauschen und löschen, solange ihn niemand erreicht hat und kein Teil an ihm hängt
 */
const admin = useAdminStore()

/** Schlüssel des Meilensteins im Formular; `''` für einen neuen, `null` ohne Formular */
const editing = ref<string | null>(null)
const busyKey = ref<string | null>(null)
const status = ref<string | null>(null)
const error = ref<string | null>(null)
const deleting = ref<AdminMilestone | null>(null)
const deleteError = ref<string | null>(null)

const cosmeticNames = computed(
  () => new Map(admin.cosmetics.map((cosmetic) => [cosmetic.key, localName(cosmetic)])),
)

function title(milestone: AdminMilestone): string {
  const rule = requirementText(milestone)
  return milestone.badgeCategory ? localName(milestone) || rule : rule
}

const categoryNames = computed(
  () => new Map(admin.categories.map((category) => [category.key, localName(category)])),
)

function rewards(milestone: AdminMilestone): string {
  return milestone.rewards.map((key) => cosmeticNames.value.get(key) ?? key).join(', ')
}

function message(caught: unknown): string {
  return caught instanceof ApiError ? caught.message : t.admin.loadError
}

async function run(key: string, action: () => Promise<unknown>): Promise<void> {
  busyKey.value = key
  status.value = null
  error.value = null
  try {
    await action()
    status.value = t.admin.saved
  } catch (caught) {
    error.value = message(caught)
  } finally {
    busyKey.value = null
  }
}

function toggle(milestone: AdminMilestone): Promise<void> {
  return run(milestone.key, () =>
    admin.updateMilestone(milestone.key, {
      type: milestone.type,
      target: milestone.target,
      badgeCategory: milestone.badgeCategory ?? undefined,
      nameDe: milestone.nameDe ?? undefined,
      nameEn: milestone.nameEn ?? undefined,
      descriptionDe: milestone.descriptionDe ?? undefined,
      descriptionEn: milestone.descriptionEn ?? undefined,
      enabled: !milestone.enabled,
    }),
  )
}

function move(milestone: AdminMilestone, direction: -1 | 1): Promise<void> {
  return run(milestone.key, () => admin.moveMilestone(milestone.key, direction))
}

/** Woher das Icon kommt: hochgeladen, aus der App oder noch keins */
function iconSource(milestone: AdminMilestone): string {
  if (milestone.imageUrl) {
    return t.admin.cosmetics.uploaded
  }
  return appIconOf(milestone.key) ? t.admin.cosmetics.appImage : t.admin.milestones.noIcon
}

async function upload(milestone: AdminMilestone, event: Event): Promise<void> {
  const picked = pickImage(event)
  if (picked.error) {
    status.value = null
    error.value = picked.error
  }
  const { file } = picked
  if (file) {
    await run(milestone.key, () => admin.uploadMilestoneIcon(milestone.key, file))
  }
}

function removeIcon(milestone: AdminMilestone): Promise<void> {
  return run(milestone.key, () => admin.removeMilestoneIcon(milestone.key))
}

function saved(): void {
  editing.value = null
  status.value = t.admin.saved
  error.value = null
}

async function confirmDelete(): Promise<void> {
  const milestone = deleting.value
  if (!milestone) {
    return
  }
  busyKey.value = milestone.key
  deleteError.value = null
  try {
    await admin.deleteMilestone(milestone.key)
    deleting.value = null
    status.value = t.admin.saved
  } catch (caught) {
    deleteError.value = message(caught)
  } finally {
    busyKey.value = null
  }
}
</script>

<template>
  <section class="admin-list" :aria-label="t.admin.tabs.milestones">
    <p class="admin-list__intro">{{ t.admin.milestones.intro }}</p>
    <p class="admin-list__intro">{{ t.admin.milestones.iconHint }}</p>
    <p class="admin-list__status" role="status">{{ status }}</p>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>

    <button
      v-if="editing !== ''"
      type="button"
      class="button button--primary admin-list__add"
      @click="editing = ''"
    >
      <AppIcon name="plus" :size="18" />
      {{ t.admin.milestones.add }}
    </button>
    <AdminMilestoneForm v-else @saved="saved" @cancel="editing = null" />

    <ol class="admin-list__items">
      <li
        v-for="(milestone, index) in admin.milestones"
        :key="milestone.key"
        class="admin-list__item"
        :class="{ 'admin-list__item--off': !milestone.enabled }"
        :data-key="milestone.key"
      >
        <AdminMilestoneForm
          v-if="editing === milestone.key"
          :milestone="milestone"
          @saved="saved"
          @cancel="editing = null"
        />
        <template v-else>
          <span class="admin-list__preview admin-list__preview--icon">
            <BadgeIcon :milestone-key="milestone.key" :image-url="milestone.imageUrl" />
          </span>
          <div class="admin-list__main">
            <p class="admin-list__name">
              <AppIcon v-if="milestone.badgeCategory" name="trophy" :size="18" />
              {{ title(milestone) }}
            </p>
            <p class="admin-list__meta">
              <code class="admin-list__key">{{ milestone.key }}</code>
              <span>{{ requirementText(milestone) }}</span>
              <span v-if="milestone.badgeCategory" class="chip">
                {{ t.admin.milestones.badgeLabel }} ·
                {{ categoryNames.get(milestone.badgeCategory) ?? milestone.badgeCategory }}
              </span>
              <span v-if="milestone.hidden" class="chip">{{ t.admin.milestones.hidden }}</span>
              <span v-if="!milestone.available" class="chip">
                {{ t.admin.milestones.notAvailable }}
              </span>
              <span>{{ t.admin.milestones.reachedBy(milestone.reachedBy) }}</span>
              <span>{{ t.admin.milestones.icon }}: {{ iconSource(milestone) }}</span>
            </p>
            <p class="admin-list__meta">
              <AppIcon name="sparkle" :size="14" />
              {{
                milestone.rewards.length > 0
                  ? t.admin.milestones.rewards(rewards(milestone))
                  : t.admin.milestones.noRewards
              }}
            </p>
          </div>
          <div class="admin-list__actions">
            <label class="admin-list__switch" :for="`milestone-on-${milestone.key}`">
              <input
                :id="`milestone-on-${milestone.key}`"
                type="checkbox"
                class="admin-list__box"
                :checked="milestone.enabled"
                :disabled="busyKey === milestone.key"
                @change="toggle(milestone)"
              />
              <span class="visually-hidden">{{ t.admin.toggle(title(milestone)) }}</span>
              <span aria-hidden="true">{{ milestone.enabled ? t.admin.on : t.admin.off }}</span>
            </label>
            <button
              type="button"
              class="button button--ghost button--small admin-list__icon"
              :aria-label="t.admin.moveUp(title(milestone))"
              :title="t.admin.moveUp(title(milestone))"
              :disabled="index === 0 || busyKey !== null"
              @click="move(milestone, -1)"
            >
              <AppIcon class="admin-list__up" name="chevron-down" :size="18" />
            </button>
            <button
              type="button"
              class="button button--ghost button--small admin-list__icon"
              :aria-label="t.admin.moveDown(title(milestone))"
              :title="t.admin.moveDown(title(milestone))"
              :disabled="index === admin.milestones.length - 1 || busyKey !== null"
              @click="move(milestone, 1)"
            >
              <AppIcon name="chevron-down" :size="18" />
            </button>
            <button
              type="button"
              class="button button--ghost button--small"
              @click="editing = milestone.key"
            >
              <AppIcon name="edit" :size="16" />
              {{ t.admin.edit }}
            </button>
            <label
              class="button button--ghost button--small admin-list__file"
              :for="`milestone-icon-${milestone.key}`"
            >
              <input
                :id="`milestone-icon-${milestone.key}`"
                class="admin-list__file-input"
                type="file"
                :accept="IMAGE_ACCEPT"
                :aria-label="t.admin.milestones.uploadIcon(title(milestone))"
                :disabled="busyKey !== null"
                @change="upload(milestone, $event)"
              />
              <AppIcon name="upload" :size="16" />
              <span aria-hidden="true">{{ t.admin.milestones.uploadIconShort }}</span>
            </label>
            <button
              v-if="milestone.imageUrl"
              type="button"
              class="button button--ghost button--small"
              :aria-label="t.admin.milestones.removeIcon(title(milestone))"
              :disabled="busyKey !== null"
              @click="removeIcon(milestone)"
            >
              <AppIcon name="trash" :size="16" />
              <span aria-hidden="true">{{ t.admin.milestones.removeIconShort }}</span>
            </button>
            <button
              v-if="milestone.reachedBy === 0 && milestone.rewards.length === 0"
              type="button"
              class="button button--danger button--small"
              @click="deleting = milestone"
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
      :title="t.admin.milestones.deleteTitle(deleting?.key ?? '')"
      :text="t.admin.milestones.deleteText"
      :confirm-label="t.admin.milestones.delete"
      danger
      :busy="busyKey !== null"
      :error="deleteError"
      @confirm="confirmDelete"
      @cancel="deleting = null"
    />
  </section>
</template>

<style src="./admin-list.css" scoped></style>
