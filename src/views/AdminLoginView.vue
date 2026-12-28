<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import BrandMascot from '@/components/BrandMascot.vue'
import FormField from '@/components/FormField.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { t } from '@/i18n'
import { useAdminStore } from '@/stores/admin'

/** Anmeldung der Verwaltung; kein Konto der App, sondern der Zugang aus der Umgebung des Backends */
const admin = useAdminStore()
const router = useRouter()
const errors = useFormErrors()

const form = reactive({ email: '', password: '' })
const busy = ref(false)

async function submit(): Promise<void> {
  busy.value = true
  errors.reset()
  try {
    await admin.login({ email: form.email, password: form.password })
    await router.replace({ name: 'admin' })
  } catch (error) {
    errors.capture(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="admin-login">
    <section class="admin-login__panel card">
      <BrandMascot class="admin-login__logo" pose="hello" />
      <h1 class="admin-login__title">{{ t.admin.title }}</h1>
      <p class="admin-login__intro">{{ t.admin.loginIntro }}</p>
      <p v-if="admin.expired && !errors.message.value" class="notice" role="status">
        {{ t.admin.expired }}
      </p>
      <p v-if="errors.message.value" class="notice notice--error" role="alert">
        {{ errors.message.value }}
      </p>
      <form class="admin-login__form" novalidate @submit.prevent="submit">
        <FormField
          v-model="form.email"
          :label="t.admin.email"
          type="email"
          autocomplete="username"
          required
          :error="errors.field('email')"
        />
        <FormField
          v-model="form.password"
          :label="t.admin.password"
          type="password"
          autocomplete="current-password"
          required
          :error="errors.field('password')"
        />
        <button type="submit" class="button button--primary" :disabled="busy" :aria-busy="busy">
          {{ busy ? t.admin.submitting : t.admin.submit }}
        </button>
      </form>
      <RouterLink class="admin-login__back" :to="{ name: 'home' }">
        {{ t.admin.backToApp }}
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.admin-login {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  padding: 1.5rem;
  background-color: var(--color-surface-muted);
}

.admin-login__panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 26rem;
  padding: 2rem 1.5rem;
}

.admin-login__logo {
  width: 3.5rem;
}

.admin-login__title {
  margin: 0;
}

.admin-login__intro {
  margin: 0;
  color: var(--color-text-muted);
}

.admin-login__form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.admin-login__back {
  display: inline-flex;
  align-items: center;
  align-self: center;
  min-height: 2.75rem;
  font-weight: 700;
}
</style>
