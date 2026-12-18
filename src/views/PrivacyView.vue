<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FormField from '@/components/FormField.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { useSignOut } from '@/composables/useSignOut'
import { de } from '@/i18n/de'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const { signOut, forgetPersonalData } = useSignOut()

const deleteOpen = ref(false)
const deletePassword = ref('')
const deleteBusy = ref(false)
const deleteErrors = useFormErrors()

function openDelete(): void {
  deletePassword.value = ''
  deleteErrors.reset()
  deleteOpen.value = true
}

async function confirmDelete(): Promise<void> {
  deleteBusy.value = true
  deleteErrors.reset()
  try {
    await auth.deleteAccount(deletePassword.value)
    forgetPersonalData()
    deleteOpen.value = false
    await router.replace({ name: 'register' })
  } catch (error) {
    deleteErrors.capture(error)
  } finally {
    deleteBusy.value = false
  }
}
</script>

<template>
  <div class="privacy-view">
    <header class="privacy-view__header">
      <h1 class="privacy-view__title">{{ de.privacy.title }}</h1>
      <p class="privacy-view__intro">{{ de.privacy.intro }}</p>
    </header>

    <section class="card privacy-view__section">
      <h2 class="section-title">{{ de.privacy.dataTitle }}</h2>
      <ul class="privacy-view__points">
        <li v-for="point in de.privacy.dataPoints" :key="point" class="privacy-view__point">
          <AppIcon name="shield" :size="18" class="privacy-view__point-icon" />
          {{ point }}
        </li>
      </ul>
    </section>

    <section class="card privacy-view__section">
      <h2 class="section-title">{{ de.profile.sessionsTitle }}</h2>
      <p class="privacy-view__hint">{{ de.profile.sessionsIntro }}</p>
      <div class="privacy-view__buttons">
        <button type="button" class="button" @click="signOut(false)">
          <AppIcon name="logout" :size="18" />
          {{ de.profile.logout }}
        </button>
        <button type="button" class="button" @click="signOut(true)">
          <AppIcon name="devices" :size="18" />
          {{ de.profile.logoutAll }}
        </button>
      </div>
    </section>

    <section class="card privacy-view__section privacy-view__danger">
      <h2 class="section-title section-title--danger">{{ de.profile.dangerTitle }}</h2>
      <p class="privacy-view__hint">{{ de.profile.dangerIntro }}</p>
      <div class="privacy-view__buttons">
        <button type="button" class="button button--danger" @click="openDelete">
          <AppIcon name="trash" :size="18" />
          {{ de.profile.deleteButton }}
        </button>
      </div>
    </section>

    <ConfirmDialog
      :open="deleteOpen"
      :title="de.profile.deleteDialogTitle"
      :text="de.profile.deleteDialogText"
      :confirm-label="de.profile.deleteConfirm"
      danger
      :busy="deleteBusy"
      :error="deleteErrors.message.value"
      @cancel="deleteOpen = false"
      @confirm="confirmDelete"
    >
      <FormField
        v-model="deletePassword"
        :label="de.auth.password"
        type="password"
        autocomplete="current-password"
        :error="deleteErrors.field('password')"
      />
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.privacy-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  max-width: 44rem;
  margin: 0 auto;
}

.privacy-view__header {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.privacy-view__title {
  font-size: 2rem;
}

.privacy-view__intro,
.privacy-view__hint {
  color: var(--color-text-muted);
}

.privacy-view__section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.privacy-view__points {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  list-style: none;
}

.privacy-view__point {
  display: flex;
  gap: 0.625rem;
  align-items: flex-start;
}

.privacy-view__point-icon {
  margin-top: 0.125rem;
  color: var(--color-brand-ink);
}

.privacy-view__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.privacy-view__danger {
  border-color: var(--color-danger-text);
}
</style>
