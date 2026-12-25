<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import { ApiError } from '@/api/errors'
import { useAppConfig } from '@/api/injection'
import type { AdminCosmetic, CosmeticCategory } from '@/api/types'
import { backendUrl } from '@/api/urls'
import AdminCosmeticForm from '@/components/AdminCosmeticForm.vue'
import AppIcon from '@/components/AppIcon.vue'
import AvatarPart from '@/components/AvatarPart.vue'
import { localName, requirementText, t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'
import { AVATAR_CATEGORIES } from '@/stores/avatar'

/** Wie im Backend: WebP oder PNG, höchstens 2 MB */
const IMAGE_TYPES = ['image/webp', 'image/png']
const MAX_IMAGE_BYTES = 2 * 1024 * 1024

/**
 * Cosmetics je Ebene in der Reihenfolge des Avatar-Editors: anlegen, ändern, mit einem Meilenstein
 * verbinden, an- und ausschalten, verschieben und ein Bild hochladen
 */
const admin = useAdminStore()
const config = useAppConfig()
const id = useId()

const category = ref<CosmeticCategory>('BODY')
/** Schlüssel des Teils im Formular; `''` für ein neues, `null` ohne Formular */
const editing = ref<string | null>(null)
const busyKey = ref<string | null>(null)
const status = ref<string | null>(null)
const error = ref<string | null>(null)

const items = computed(() => admin.cosmeticsByCategory.get(category.value) ?? [])
const milestones = computed(() => new Map(admin.milestones.map((item) => [item.key, item])))

function unlockText(cosmetic: AdminCosmetic): string {
  if (cosmetic.unlockType === 'STARTER') {
    return t.admin.cosmetics.unlockTypes.STARTER ?? ''
  }
  const milestone = cosmetic.milestoneKey ? milestones.value.get(cosmetic.milestoneKey) : undefined
  if (cosmetic.unlockType === 'MILESTONE') {
    return milestone ? requirementText(milestone) : t.admin.cosmetics.notLinked
  }
  return t.admin.cosmetics.challengeLocked
}

function imageOf(cosmetic: AdminCosmetic): string | null {
  return cosmetic.imageUrl ? backendUrl(cosmetic.imageUrl, config.apiBaseUrl) : null
}

async function run(key: string, action: () => Promise<unknown>): Promise<void> {
  busyKey.value = key
  status.value = null
  error.value = null
  try {
    await action()
    status.value = t.admin.saved
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : t.admin.loadError
  } finally {
    busyKey.value = null
  }
}

function toggle(cosmetic: AdminCosmetic): Promise<void> {
  return run(cosmetic.key, () =>
    admin.updateCosmetic(cosmetic.key, {
      rarity: cosmetic.rarity,
      unlockType: cosmetic.unlockType,
      milestoneKey: cosmetic.milestoneKey ?? undefined,
      nameDe: cosmetic.nameDe,
      nameEn: cosmetic.nameEn,
      enabled: !cosmetic.enabled,
    }),
  )
}

function move(cosmetic: AdminCosmetic, direction: -1 | 1): Promise<void> {
  return run(cosmetic.key, () => admin.moveCosmetic(cosmetic.key, direction))
}

async function upload(cosmetic: AdminCosmetic, event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) {
    return
  }
  if (!IMAGE_TYPES.includes(file.type)) {
    error.value = t.admin.cosmetics.wrongType
    return
  }
  if (file.size > MAX_IMAGE_BYTES) {
    error.value = t.admin.cosmetics.tooLarge
    return
  }
  await run(cosmetic.key, () => admin.uploadImage(cosmetic.key, file))
}

function removeImage(cosmetic: AdminCosmetic): Promise<void> {
  return run(cosmetic.key, () => admin.removeImage(cosmetic.key))
}

function saved(cosmetic: AdminCosmetic): void {
  editing.value = null
  category.value = cosmetic.category
  status.value = t.admin.saved
  error.value = null
}
</script>

<template>
  <section class="admin-list" :aria-label="t.admin.tabs.cosmetics">
    <p class="admin-list__intro">{{ t.admin.cosmetics.intro }}</p>
    <p class="admin-list__status" role="status">{{ status }}</p>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>

    <div class="admin-list__toolbar">
      <label class="admin-form__field" :for="`${id}-layer`">
        <span class="admin-form__label">{{ t.admin.cosmetics.category }}</span>
        <select :id="`${id}-layer`" v-model="category" class="admin-form__input">
          <option v-for="layer in AVATAR_CATEGORIES" :key="layer" :value="layer">
            {{ t.avatar.categories[layer] }}
            ({{ admin.cosmeticsByCategory.get(layer)?.length ?? 0 }})
          </option>
        </select>
      </label>
      <button
        v-if="editing !== ''"
        type="button"
        class="button button--primary"
        @click="editing = ''"
      >
        <AppIcon name="plus" :size="18" />
        {{ t.admin.cosmetics.add }}
      </button>
    </div>
    <p class="admin-list__meta">
      {{ t.admin.cosmetics.imageHint }}
    </p>
    <AdminCosmeticForm
      v-if="editing === ''"
      :category="category"
      @saved="saved"
      @cancel="editing = null"
    />

    <ol class="admin-list__items" :aria-label="t.admin.cosmetics.count(items.length)">
      <li
        v-for="(cosmetic, index) in items"
        :key="cosmetic.key"
        class="admin-list__item"
        :class="{ 'admin-list__item--off': !cosmetic.enabled }"
        :data-key="cosmetic.key"
      >
        <AdminCosmeticForm
          v-if="editing === cosmetic.key"
          :cosmetic="cosmetic"
          @saved="saved"
          @cancel="editing = null"
        />
        <template v-else>
          <span class="admin-list__preview">
            <img
              v-if="imageOf(cosmetic)"
              class="admin-list__image"
              :src="imageOf(cosmetic) ?? ''"
              :alt="t.admin.cosmetics.preview(localName(cosmetic))"
            />
            <AvatarPart v-else :category="cosmetic.category" :cosmetic-key="cosmetic.key" />
          </span>
          <div class="admin-list__main">
            <p class="admin-list__name">{{ localName(cosmetic) }}</p>
            <p class="admin-list__meta">
              <code class="admin-list__key">{{ cosmetic.key }}</code>
              <span>{{ t.admin.cosmetics.rarities[cosmetic.rarity] }}</span>
              <span class="chip">{{ unlockText(cosmetic) }}</span>
              <span v-if="cosmetic.blocksHairBack" class="chip">
                {{ t.admin.cosmetics.blocksHairBackShort }}
              </span>
              <span>
                {{ t.admin.cosmetics.image }}:
                {{ cosmetic.imageUrl ? t.admin.cosmetics.uploaded : t.admin.cosmetics.appImage }}
              </span>
            </p>
          </div>
          <div class="admin-list__actions">
            <label class="admin-list__switch" :for="`cosmetic-on-${cosmetic.key}`">
              <input
                :id="`cosmetic-on-${cosmetic.key}`"
                type="checkbox"
                class="admin-list__box"
                :checked="cosmetic.enabled"
                :disabled="busyKey === cosmetic.key"
                @change="toggle(cosmetic)"
              />
              <span class="visually-hidden">{{ t.admin.toggle(localName(cosmetic)) }}</span>
              <span aria-hidden="true">{{ cosmetic.enabled ? t.admin.on : t.admin.off }}</span>
            </label>
            <button
              type="button"
              class="button button--ghost button--small admin-list__icon"
              :aria-label="t.admin.moveUp(localName(cosmetic))"
              :title="t.admin.moveUp(localName(cosmetic))"
              :disabled="index === 0 || busyKey !== null"
              @click="move(cosmetic, -1)"
            >
              <AppIcon class="admin-list__up" name="chevron-down" :size="18" />
            </button>
            <button
              type="button"
              class="button button--ghost button--small admin-list__icon"
              :aria-label="t.admin.moveDown(localName(cosmetic))"
              :title="t.admin.moveDown(localName(cosmetic))"
              :disabled="index === items.length - 1 || busyKey !== null"
              @click="move(cosmetic, 1)"
            >
              <AppIcon name="chevron-down" :size="18" />
            </button>
            <button
              type="button"
              class="button button--ghost button--small"
              @click="editing = cosmetic.key"
            >
              <AppIcon name="edit" :size="16" />
              {{ t.admin.edit }}
            </button>
            <label
              class="button button--ghost button--small admin-list__file"
              :for="`cosmetic-image-${cosmetic.key}`"
            >
              <input
                :id="`cosmetic-image-${cosmetic.key}`"
                class="admin-list__file-input"
                type="file"
                accept="image/webp,image/png"
                :aria-label="t.admin.cosmetics.upload(localName(cosmetic))"
                :disabled="busyKey !== null"
                @change="upload(cosmetic, $event)"
              />
              <AppIcon name="upload" :size="16" />
              <span aria-hidden="true">{{ t.admin.cosmetics.uploadShort }}</span>
            </label>
            <button
              v-if="cosmetic.imageUrl"
              type="button"
              class="button button--ghost button--small"
              :aria-label="t.admin.cosmetics.removeImage(localName(cosmetic))"
              :disabled="busyKey !== null"
              @click="removeImage(cosmetic)"
            >
              <AppIcon name="trash" :size="16" />
              <span aria-hidden="true">{{ t.admin.cosmetics.removeImageShort }}</span>
            </button>
          </div>
        </template>
      </li>
    </ol>
  </section>
</template>

<style src="./admin-list.css" scoped></style>
<style src="./admin-form.css" scoped></style>
