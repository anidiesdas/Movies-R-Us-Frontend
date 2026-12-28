<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import type { Avatar } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import AvatarFigure from '@/components/AvatarFigure.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { MAX_AVATARS } from '@/composables/useAvatar'
import { t } from '@/i18n'
import { useAvatarStore } from '@/stores/avatar'

/**
 * Übersicht der gespeicherten Avatare: Antippen öffnet den Editor, „+“ beginnt beim Vorschlag.
 * Der aktive Avatar ist das Profilbild und lässt sich nicht löschen.
 */
const store = useAvatarStore()
const loading = ref(true)
const loadError = ref<string | null>(null)
const toDelete = ref<Avatar | null>(null)
const full = computed(() => store.avatars.length >= MAX_AVATARS)

/** Auswahlmodus: mehrere Avatare auf einmal löschen; der aktive lässt sich nicht wählen */
const selecting = ref(false)
const selected = ref<number[]>([])
const confirmingMany = ref(false)
const busy = ref(false)
const deleteError = ref<string | null>(null)
const message = ref<string | null>(null)
const deletable = computed(() =>
  store.avatars.filter((avatar) => !avatar.active).map((avatar) => avatar.id),
)
const allSelected = computed(
  () => deletable.value.length > 0 && selected.value.length === deletable.value.length,
)

function startSelecting(): void {
  selecting.value = true
  selected.value = []
  message.value = null
}

function stopSelecting(): void {
  selecting.value = false
  selected.value = []
}

function toggleAll(): void {
  selected.value = allSelected.value ? [] : [...deletable.value]
}

/** Löscht die Avatare; scheitert es, bleibt der Dialog mit der Meldung des Backends offen */
async function remove(ids: number[]): Promise<boolean> {
  if (busy.value) {
    return false
  }
  busy.value = true
  deleteError.value = null
  try {
    await store.remove(ids)
    return true
  } catch (error) {
    deleteError.value = error instanceof Error ? error.message : t.common.unknownError
    return false
  } finally {
    busy.value = false
  }
}

async function confirmDeleteMany(): Promise<void> {
  const count = selected.value.length
  if (await remove(selected.value)) {
    confirmingMany.value = false
    stopSelecting()
    message.value = t.avatar.gallery.deletedMany(count)
  }
}

async function confirmDelete(): Promise<void> {
  const avatar = toDelete.value
  if (avatar && (await remove([avatar.id]))) {
    toDelete.value = null
    message.value = t.avatar.gallery.deletedMany(1)
  }
}

function cancelDelete(): void {
  toDelete.value = null
  confirmingMany.value = false
  deleteError.value = null
}

async function load(): Promise<void> {
  loading.value = true
  loadError.value = null
  try {
    await Promise.all([store.load(), store.loadCosmetics()])
  } catch {
    loadError.value = t.avatar.gallery.loadError
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="avatars-view">
    <header class="avatars-view__header">
      <div>
        <h1>{{ t.avatar.gallery.title }}</h1>
        <p class="avatars-view__intro">{{ t.avatar.gallery.intro }}</p>
      </div>
      <div v-if="!loading && !loadError" class="avatars-view__tools">
        <span class="avatars-view__count">
          {{ t.avatar.gallery.count(store.avatars.length, MAX_AVATARS) }}
        </span>
        <button
          v-if="deletable.length > 0"
          type="button"
          class="button button--small"
          :class="selecting ? 'button--primary' : 'button--ghost'"
          :aria-pressed="selecting"
          @click="selecting ? stopSelecting() : startSelecting()"
        >
          <AppIcon :name="selecting ? 'check' : 'trash'" :size="16" />
          {{ selecting ? t.avatar.gallery.selectDone : t.avatar.gallery.select }}
        </button>
      </div>
    </header>

    <p v-if="message" class="notice" role="status">{{ message }}</p>

    <div
      v-if="selecting"
      class="card avatars-view__selectbar"
      role="region"
      :aria-label="t.avatar.gallery.select"
    >
      <p class="avatars-view__selecthint">{{ t.avatar.gallery.selectHint }}</p>
      <div class="avatars-view__selectactions">
        <span class="avatars-view__selectcount" role="status">
          {{ t.avatar.gallery.selected(selected.length) }}
        </span>
        <button type="button" class="button button--small button--ghost" @click="toggleAll">
          {{ allSelected ? t.avatar.gallery.selectNone : t.avatar.gallery.selectAll }}
        </button>
        <button
          type="button"
          class="button button--small button--danger"
          :disabled="selected.length === 0"
          @click="confirmingMany = true"
        >
          <AppIcon name="trash" :size="16" />
          {{ t.avatar.gallery.deleteSelected(selected.length) }}
        </button>
      </div>
    </div>

    <p v-if="loading" class="notice" role="status">{{ t.common.loading }}</p>

    <div v-else-if="loadError" class="notice notice--error avatars-view__error" role="alert">
      <span>{{ loadError }}</span>
      <button type="button" class="button button--small" @click="load">
        {{ t.common.retry }}
      </button>
    </div>

    <ul v-else class="avatars-view__list" :aria-label="t.avatar.gallery.title">
      <li
        v-for="(slot, index) in store.avatars"
        :key="slot.id"
        class="avatars-view__item"
        :class="{ 'avatars-view__item--active': slot.active }"
      >
        <label
          v-if="selecting"
          :for="`avatar-select-${String(slot.id)}`"
          class="avatars-view__card avatars-view__card--selectable"
          :class="{
            'avatars-view__card--selected': selected.includes(slot.id),
            'avatars-view__card--locked': slot.active,
          }"
        >
          <input
            :id="`avatar-select-${String(slot.id)}`"
            v-model="selected"
            type="checkbox"
            class="visually-hidden"
            :value="slot.id"
            :disabled="slot.active"
            :aria-label="
              slot.active ? t.avatar.gallery.activeLocked : t.avatar.gallery.selectLabel(index + 1)
            "
          />
          <AvatarFigure
            class="avatars-view__figure"
            :parts="slot.parts"
            :skin-tone="slot.skinTone"
            :hair-color="slot.hairColor"
            :eye-color="slot.eyeColor"
            :face="slot.face"
          />
          <span v-if="slot.active" class="avatars-view__badge">
            <AppIcon name="lock" :size="14" />
            {{ t.avatar.gallery.active }}
          </span>
          <span v-else class="avatars-view__check" aria-hidden="true">
            <AppIcon v-if="selected.includes(slot.id)" name="check" :size="18" />
          </span>
        </label>
        <RouterLink
          v-else
          :to="{ name: 'avatar', query: { id: String(slot.id) } }"
          class="avatars-view__card"
          :aria-label="t.avatar.gallery.editLabel(index + 1, slot.active)"
        >
          <AvatarFigure
            class="avatars-view__figure"
            :parts="slot.parts"
            :skin-tone="slot.skinTone"
            :hair-color="slot.hairColor"
            :eye-color="slot.eyeColor"
            :face="slot.face"
          />
          <span class="avatars-view__hint" aria-hidden="true">
            <AppIcon name="edit" :size="16" />
            {{ t.avatar.gallery.edit }}
          </span>
          <span v-if="slot.active" class="avatars-view__badge">
            <AppIcon name="check" :size="14" />
            {{ t.avatar.gallery.active }}
          </span>
        </RouterLink>
        <button
          v-if="!selecting && !slot.active"
          type="button"
          class="avatars-view__delete"
          :aria-label="t.avatar.gallery.deleteLabel(index + 1)"
          :title="t.avatar.gallery.deleteLabel(index + 1)"
          @click="toDelete = slot"
        >
          <AppIcon name="close" :size="16" />
        </button>
      </li>
      <li v-if="!full && !selecting" class="avatars-view__item">
        <RouterLink
          :to="{ name: 'avatar', query: { new: '1' } }"
          class="avatars-view__card avatars-view__add"
        >
          <AppIcon name="plus" :size="36" />
          <span>{{ t.avatar.gallery.add }}</span>
        </RouterLink>
      </li>
    </ul>

    <p v-if="!loading && !loadError && full" class="avatars-view__full">
      {{ t.avatar.gallery.full(MAX_AVATARS) }}
    </p>

    <ConfirmDialog
      :open="toDelete !== null"
      :title="t.avatar.gallery.deleteTitle"
      :text="t.avatar.gallery.deleteText"
      :confirm-label="t.avatar.gallery.deleteConfirm"
      danger
      :busy="busy"
      :error="deleteError"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
    <ConfirmDialog
      :open="confirmingMany"
      :title="t.avatar.gallery.deleteManyTitle(selected.length)"
      :text="t.avatar.gallery.deleteManyText"
      :confirm-label="t.avatar.gallery.deleteSelected(selected.length)"
      danger
      :busy="busy"
      :error="deleteError"
      @cancel="cancelDelete"
      @confirm="confirmDeleteMany"
    />
  </div>
</template>

<style scoped>
.avatars-view {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.avatars-view__header {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  align-items: flex-end;
  justify-content: space-between;
}

.avatars-view__header h1 {
  font-size: 1.5rem;
}

.avatars-view__intro,
.avatars-view__count,
.avatars-view__full {
  margin: 0;
  color: var(--color-text-muted);
}

.avatars-view__count {
  font-variant-numeric: tabular-nums;
}

.avatars-view__error {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}

.avatars-view__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(clamp(9.5rem, 12vw, 14rem), 1fr));
  gap: 1rem;
  padding: 0;
  margin: 0;
  list-style: none;
}

.avatars-view__item {
  position: relative;
}

.avatars-view__card {
  position: relative;
  display: block;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  color: var(--color-text);
  background-color: var(--color-surface-muted);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-card);
  transition:
    transform var(--duration-fast) ease,
    border-color var(--duration-fast) ease;
}

.avatars-view__card:hover {
  transform: translateY(-3px);
}

.avatars-view__card:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 3px;
}

.avatars-view__item--active .avatars-view__card {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 2px var(--color-accent);
}

.avatars-view__figure {
  display: block;
  width: 100%;
  height: 100%;
}

.avatars-view__hint {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  gap: 0.375rem;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  opacity: 0%;
  transform: translateY(100%);
  transition:
    opacity var(--duration-fast) ease,
    transform var(--duration-fast) ease;
}

.avatars-view__card:hover .avatars-view__hint,
.avatars-view__card:focus-visible .avatars-view__hint {
  opacity: 100%;
  transform: none;
}

.avatars-view__badge {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  display: inline-flex;
  gap: 0.25rem;
  align-items: center;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: 999px;
}

.avatars-view__delete {
  position: absolute;
  top: 0.375rem;
  right: 0.375rem;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: 50%;
}

.avatars-view__delete:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.avatars-view__tools {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.avatars-view__selectbar {
  position: sticky;
  top: 4.5rem;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
}

.avatars-view__selecthint {
  margin: 0;
  color: var(--color-text-muted);
}

.avatars-view__selectactions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.avatars-view__selectcount {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.avatars-view__card--selectable {
  cursor: pointer;
}

.avatars-view__card--selectable:has(:focus-visible) {
  outline: 3px solid var(--color-focus);
  outline-offset: 3px;
}

.avatars-view__card--selected {
  border-color: var(--color-danger);
  box-shadow: 0 0 0 2px var(--color-danger);
}

.avatars-view__card--locked {
  cursor: not-allowed;
  opacity: 60%;
}

.avatars-view__check {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  color: var(--color-on-primary);
  background-color: var(--color-surface-raised);
  border: 2px solid var(--color-border-field);
  border-radius: 0.5rem;
}

.avatars-view__card--selected .avatars-view__check {
  background-color: var(--color-danger);
  border-color: var(--color-danger);
}

.avatars-view__add {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  font-weight: 600;
  color: var(--color-link);
  text-align: center;
  background-color: transparent;
  border-style: dashed;
}

@media (prefers-reduced-motion: reduce) {
  .avatars-view__card:hover {
    transform: none;
  }
}
</style>
