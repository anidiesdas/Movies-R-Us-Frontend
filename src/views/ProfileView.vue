<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import type { Provider } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import FormField from '@/components/FormField.vue'
import UsernameField from '@/components/UsernameField.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { useAvatarStore } from '@/stores/avatar'
import { useBrokenImages } from '@/composables/useBrokenImages'
import {
  COUNTRIES,
  compareText,
  countryName,
  daysSince,
  formatDateTime,
} from '@/composables/useFormat'
import { useFormErrors } from '@/composables/useFormErrors'
import { atName, normalizeUsername } from '@/composables/useUsername'
import { t } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { useCatalogStore } from '@/stores/catalog'

const auth = useAuthStore()
const avatar = useAvatarStore()
const catalog = useCatalogStore()

/** Logos sind Schmuck neben dem Namen; lädt eines nicht, verschwindet es */
const images = useBrokenImages()

const profile = reactive({
  username: auth.user?.username ?? '',
  country: auth.user?.country ?? 'DE',
  streamingServices: [...(auth.user?.streamingServices ?? [])],
  bio: auth.user?.bio ?? '',
})
/** Wie im Backend: höchstens 300 Zeichen, gezählt ohne Leerzeichen am Rand */
const MAX_BIO_LENGTH = 300
const profileErrors = useFormErrors()
const profileSaved = ref(false)
const profileBusy = ref(false)

const passwords = reactive({ currentPassword: '', newPassword: '' })
const passwordErrors = useFormErrors()
const passwordSaved = ref(false)
const passwordBusy = ref(false)

const providerCatalog = ref<Provider[]>([])
const countries = computed(() =>
  [...new Set([...COUNTRIES, profile.country])].sort((a, b) =>
    compareText(countryName(a), countryName(b)),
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
    await auth.updateProfile({ ...profile, username: normalizeUsername(profile.username) })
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
</script>

<template>
  <div v-if="auth.user" class="profile-view">
    <header class="profile-view__header">
      <div class="profile-view__avatar">
        <UserAvatar
          :name="auth.user.username"
          :parts="avatar.parts"
          :skin-tone="avatar.skinTone"
          :hair-color="avatar.hairColor"
          :eye-color="avatar.eyeColor"
          :face="avatar.face"
          size="large"
        />
        <RouterLink
          :to="{ name: 'avatar' }"
          class="profile-view__edit-avatar"
          :aria-label="t.menu.avatar"
          :title="t.menu.avatar"
        >
          <AppIcon name="edit" :size="18" />
        </RouterLink>
      </div>
      <div>
        <h1 class="profile-view__name">{{ atName(auth.user.username) }}</h1>
        <p class="profile-view__meta">{{ auth.user.email }}</p>
        <p class="profile-view__meta">
          <time :datetime="auth.user.createdAt">
            {{ t.profile.memberSince(formatDateTime(auth.user.createdAt)) }}
          </time>
          <span class="profile-view__tenure">
            {{ t.profile.memberFor(daysSince(auth.user.createdAt)) }}
          </span>
        </p>
      </div>
    </header>

    <form class="card profile-view__section" @submit.prevent="saveProfile">
      <h2 class="section-title">{{ t.profile.detailsTitle }}</h2>
      <UsernameField
        v-model="profile.username"
        :own="auth.user.username"
        :error="profileErrors.field('username')"
      />
      <FormField
        v-model="profile.bio"
        :label="t.profile.bio"
        multiline
        :maxlength="MAX_BIO_LENGTH"
        :hint="t.profile.bioHint(profile.bio.trim().length)"
        :error="profileErrors.field('bio')"
      />
      <div class="profile-view__field">
        <label class="profile-view__field" for="profile-country">
          <span class="profile-view__label">{{ t.profile.country }}</span>
          <select id="profile-country" v-model="profile.country" class="profile-view__select">
            <option v-for="code in countries" :key="code" :value="code">
              {{ countryName(code) }}
            </option>
          </select>
        </label>
        <p class="profile-view__hint">{{ t.profile.countryHint }}</p>
      </div>

      <fieldset class="profile-view__services">
        <legend class="profile-view__label">{{ t.profile.servicesTitle }}</legend>
        <p class="profile-view__hint">
          {{ t.profile.servicesIntro }}
          {{ t.profile.servicesSelected(profile.streamingServices.length) }}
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
        <p class="profile-view__hint">{{ t.providers.attribution }}</p>
      </fieldset>

      <p v-if="profileErrors.message.value" class="notice notice--error" role="alert">
        {{ profileErrors.message.value }}
      </p>
      <div class="profile-view__actions">
        <span v-if="profileSaved" class="profile-view__saved" role="status">
          <AppIcon name="check" :size="18" />
          {{ t.common.saved }}
        </span>
        <button type="submit" class="button button--primary" :disabled="profileBusy">
          {{ t.common.save }}
        </button>
      </div>
    </form>

    <form class="card profile-view__section" @submit.prevent="savePassword">
      <h2 class="section-title">{{ t.profile.passwordTitle }}</h2>
      <FormField
        v-model="passwords.currentPassword"
        :label="t.profile.currentPassword"
        type="password"
        autocomplete="current-password"
        :error="passwordErrors.field('currentPassword')"
      />
      <FormField
        v-model="passwords.newPassword"
        :label="t.profile.newPassword"
        type="password"
        autocomplete="new-password"
        :hint="t.auth.passwordHint"
        :error="passwordErrors.field('newPassword')"
      />
      <p v-if="passwordErrors.message.value" class="notice notice--error" role="alert">
        {{ passwordErrors.message.value }}
      </p>
      <p v-if="passwordSaved" class="notice" role="status">{{ t.profile.passwordChanged }}</p>
      <div class="profile-view__actions">
        <button type="submit" class="button button--primary" :disabled="passwordBusy">
          {{ t.common.save }}
        </button>
      </div>
    </form>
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

.profile-view__avatar {
  position: relative;
  flex-shrink: 0;
}

.profile-view__edit-avatar {
  position: absolute;
  right: -0.25rem;
  bottom: -0.25rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border: 2px solid var(--color-primary);
  border-radius: 50%;
}

.profile-view__edit-avatar:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.profile-view__name {
  font-size: 1.75rem;
  overflow-wrap: anywhere;
}

.profile-view__meta {
  overflow-wrap: anywhere;
  opacity: 90%;
}

.profile-view__tenure {
  display: block;
  width: fit-content;
  padding: 0.125rem 0.625rem;
  margin-top: 0.375rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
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
</style>
