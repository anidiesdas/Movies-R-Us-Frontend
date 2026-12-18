<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import type { Provider } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FormField from '@/components/FormField.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { COUNTRIES, countryName, formatDate } from '@/composables/useFormat'
import { useFormErrors } from '@/composables/useFormErrors'
import { de } from '@/i18n/de'
import { useAuthStore } from '@/stores/auth'
import { useCatalogStore } from '@/stores/catalog'
import { useGroupsStore } from '@/stores/groups'

const auth = useAuthStore()
const catalog = useCatalogStore()
const groups = useGroupsStore()
const router = useRouter()

/** Logos sind Schmuck neben dem Namen; lädt eines nicht, verschwindet es */
const images = useBrokenImages()

const profile = reactive({
  displayName: auth.user?.displayName ?? '',
  country: auth.user?.country ?? 'DE',
  streamingServices: [...(auth.user?.streamingServices ?? [])],
})
const profileErrors = useFormErrors()
const profileSaved = ref(false)
const profileBusy = ref(false)

const passwords = reactive({ currentPassword: '', newPassword: '' })
const passwordErrors = useFormErrors()
const passwordSaved = ref(false)
const passwordBusy = ref(false)

const deleteOpen = ref(false)
const deletePassword = ref('')
const deleteBusy = ref(false)
const deleteErrors = useFormErrors()

const providerCatalog = ref<Provider[]>([])
const countries = computed(() =>
  [...new Set([...COUNTRIES, profile.country])].sort((a, b) =>
    countryName(a).localeCompare(countryName(b), 'de'),
  ),
)

async function loadCatalog(country: string): Promise<void> {
  try {
    providerCatalog.value = await catalog.loadProviderCatalog(country)
  } catch {
    providerCatalog.value = []
  }
}

onMounted(() => void loadCatalog(profile.country))
watch(
  () => profile.country,
  (country) => void loadCatalog(country),
)

function toggleService(id: number): void {
  profile.streamingServices = profile.streamingServices.includes(id)
    ? profile.streamingServices.filter((candidate) => candidate !== id)
    : [...profile.streamingServices, id]
  profileSaved.value = false
}

async function saveProfile(): Promise<void> {
  profileBusy.value = true
  profileSaved.value = false
  profileErrors.reset()
  try {
    await auth.updateProfile({ ...profile })
    profileSaved.value = true
  } catch (error) {
    profileErrors.capture(error)
  } finally {
    profileBusy.value = false
  }
}

async function savePassword(): Promise<void> {
  passwordBusy.value = true
  passwordSaved.value = false
  passwordErrors.reset()
  try {
    await auth.changePassword({ ...passwords })
    passwords.currentPassword = ''
    passwords.newPassword = ''
    passwordSaved.value = true
  } catch (error) {
    passwordErrors.capture(error)
  } finally {
    passwordBusy.value = false
  }
}

async function logout(allDevices: boolean): Promise<void> {
  await auth.logout(allDevices)
  groups.reset()
  await router.replace({ name: 'login' })
}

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
    groups.reset()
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
  <div v-if="auth.user" class="profile-view">
    <header class="profile-view__header">
      <UserAvatar :name="auth.user.displayName" size="large" />
      <div>
        <h1 class="profile-view__name">{{ auth.user.displayName }}</h1>
        <p class="profile-view__meta">{{ auth.user.email }}</p>
        <p class="profile-view__meta">
          {{ de.profile.memberSince(formatDate(auth.user.createdAt)) }}
        </p>
      </div>
    </header>

    <form class="card profile-view__section" @submit.prevent="saveProfile">
      <h2 class="section-title">{{ de.profile.detailsTitle }}</h2>
      <FormField
        v-model="profile.displayName"
        :label="de.auth.displayName"
        autocomplete="nickname"
        :maxlength="30"
        :error="profileErrors.field('displayName')"
      />
      <div class="profile-view__field">
        <label class="profile-view__field" for="profile-country">
          <span class="profile-view__label">{{ de.profile.country }}</span>
          <select id="profile-country" v-model="profile.country" class="profile-view__select">
            <option v-for="code in countries" :key="code" :value="code">
              {{ countryName(code) }}
            </option>
          </select>
        </label>
        <p class="profile-view__hint">{{ de.profile.countryHint }}</p>
      </div>

      <fieldset class="profile-view__services">
        <legend class="profile-view__label">{{ de.profile.servicesTitle }}</legend>
        <p class="profile-view__hint">
          {{ de.profile.servicesIntro }}
          {{ de.profile.servicesSelected(profile.streamingServices.length) }}
        </p>
        <ul class="profile-view__service-list">
          <li v-for="provider in providerCatalog" :key="provider.id">
            <button
              type="button"
              class="profile-view__service"
              :class="{
                'profile-view__service--active': profile.streamingServices.includes(provider.id),
              }"
              :aria-pressed="profile.streamingServices.includes(provider.id)"
              @click="toggleService(provider.id)"
            >
              <img
                v-if="!images.isBroken(provider.logoUrl)"
                class="profile-view__service-logo"
                :src="provider.logoUrl ?? undefined"
                alt=""
                loading="lazy"
                @error="images.markBroken(provider.logoUrl)"
              />
              <span>{{ provider.name }}</span>
              <AppIcon
                v-if="profile.streamingServices.includes(provider.id)"
                name="check"
                :size="16"
              />
            </button>
          </li>
        </ul>
        <p class="profile-view__hint">{{ de.providers.attribution }}</p>
      </fieldset>

      <p v-if="profileErrors.message.value" class="notice notice--error" role="alert">
        {{ profileErrors.message.value }}
      </p>
      <div class="profile-view__actions">
        <span v-if="profileSaved" class="profile-view__saved" role="status">
          <AppIcon name="check" :size="18" />
          {{ de.common.saved }}
        </span>
        <button type="submit" class="button button--primary" :disabled="profileBusy">
          {{ de.common.save }}
        </button>
      </div>
    </form>

    <form class="card profile-view__section" @submit.prevent="savePassword">
      <h2 class="section-title">{{ de.profile.passwordTitle }}</h2>
      <FormField
        v-model="passwords.currentPassword"
        :label="de.profile.currentPassword"
        type="password"
        autocomplete="current-password"
        :error="passwordErrors.field('currentPassword')"
      />
      <FormField
        v-model="passwords.newPassword"
        :label="de.profile.newPassword"
        type="password"
        autocomplete="new-password"
        :hint="de.auth.passwordHint"
        :error="passwordErrors.field('newPassword')"
      />
      <p v-if="passwordErrors.message.value" class="notice notice--error" role="alert">
        {{ passwordErrors.message.value }}
      </p>
      <p v-if="passwordSaved" class="notice" role="status">{{ de.profile.passwordChanged }}</p>
      <div class="profile-view__actions">
        <button type="submit" class="button button--primary" :disabled="passwordBusy">
          {{ de.common.save }}
        </button>
      </div>
    </form>

    <section class="card profile-view__section">
      <h2 class="section-title">{{ de.profile.sessionsTitle }}</h2>
      <p class="profile-view__hint">{{ de.profile.sessionsIntro }}</p>
      <div class="profile-view__buttons">
        <button type="button" class="button" @click="logout(false)">
          <AppIcon name="logout" :size="18" />
          {{ de.profile.logout }}
        </button>
        <button type="button" class="button" @click="logout(true)">
          <AppIcon name="devices" :size="18" />
          {{ de.profile.logoutAll }}
        </button>
      </div>
    </section>

    <section class="card profile-view__section profile-view__danger">
      <h2 class="section-title section-title--danger">{{ de.profile.dangerTitle }}</h2>
      <p class="profile-view__hint">{{ de.profile.dangerIntro }}</p>
      <div class="profile-view__buttons">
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
.profile-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  max-width: 44rem;
  margin: 0 auto;
}

.profile-view__header {
  display: flex;
  gap: 1.25rem;
  align-items: center;
  padding: 1.5rem 1.25rem;
  color: var(--color-on-primary);
  background:
    radial-gradient(circle at 90% 10%, var(--color-primary-300) 0, transparent 45%),
    var(--color-primary);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}

/* Gelber Ring wie das Funkeln im Logo */
.profile-view__header :deep(.user-avatar) {
  box-shadow: 0 0 0 4px var(--color-accent);
}

.profile-view__name {
  font-size: 1.75rem;
  overflow-wrap: anywhere;
}

.profile-view__meta {
  overflow-wrap: anywhere;
  opacity: 90%;
}

.profile-view__section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.profile-view__field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.profile-view__label {
  font-weight: 600;
}

.profile-view__select {
  min-height: 3rem;
  padding: 0.5rem 1rem;
  font: inherit;
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 2px solid var(--color-border-field);
  border-radius: var(--radius-field);
}

.profile-view__hint {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.profile-view__services {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  border: 0;
}

.profile-view__service-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.25rem 0;
  list-style: none;
}

.profile-view__service {
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.25rem 0.875rem;
  font: inherit;
  color: var(--color-text);
  cursor: pointer;
  background-color: var(--color-surface);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-button);
}

.profile-view__service:has(.profile-view__service-logo) {
  padding-left: 0.25rem;
}

.profile-view__service--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.profile-view__service-logo {
  width: 2.125rem;
  height: 2.125rem;
  border-radius: 50%;
}

.profile-view__actions {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: flex-end;
}

.profile-view__saved {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  color: var(--color-success);
}

.profile-view__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.profile-view__danger {
  border-color: var(--color-danger-text);
}
</style>
