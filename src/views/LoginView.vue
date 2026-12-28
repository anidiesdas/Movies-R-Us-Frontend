<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import type { MascotPose } from '@/assets/brand/mascot'
import logoWordmark from '@/assets/brand/logo-wordmark-tight.webp'
import AppIcon from '@/components/AppIcon.vue'
import BrandMascot from '@/components/BrandMascot.vue'
import DateField from '@/components/DateField.vue'
import FormField from '@/components/FormField.vue'
import UsernameField from '@/components/UsernameField.vue'
import { latestBirthDate, MIN_AGE } from '@/composables/useBirthDate'
import { useFormErrors } from '@/composables/useFormErrors'
import { normalizeUsername } from '@/composables/useUsername'
import { t } from '@/i18n'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{ mode: 'login' | 'register' }>()

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const errors = useFormErrors()

const form = reactive({
  email: '',
  password: '',
  username: '',
  firstName: '',
  lastName: '',
  birthDate: '',
})
const maxBirthDate = latestBirthDate()
const busy = ref(false)

const isRegister = computed(() => props.mode === 'register')
const expired = computed(() => route.query.expired === '1')

/** Leerraum und Steuerzeichen; der URL-Parser entfernt z. B. Tabs, aus `/\t/host` wird `//host` */
function hasControlOrSpace(path: string): boolean {
  return /[\s\p{Cc}]/u.test(path)
}

/** Nur Pfade innerhalb der App; `//host` und `/\host` würden Browser als fremde Adresse lesen */
function isInternalPath(path: string): boolean {
  return (
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.startsWith('/\\') &&
    !hasControlOrSpace(path)
  )
}

/** Neue werden bejubelt, Bekannte auf dem roten Teppich begrüßt; nach langer Pause wird gegähnt */
const pose = computed<MascotPose>(() => {
  if (isRegister.value) {
    return 'cheering'
  }
  return expired.value ? 'sleepy' : 'red-carpet'
})

function redirectTarget(): string {
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && isInternalPath(redirect)) {
    return redirect
  }
  // Nach der ersten Registrierung kommt die Checkliste, sonst die Startseite
  return isRegister.value ? '/onboarding' : '/'
}

async function submit(): Promise<void> {
  busy.value = true
  errors.reset()
  try {
    if (isRegister.value) {
      await auth.register({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: normalizeUsername(form.username),
      })
    } else {
      await auth.login({ email: form.email, password: form.password })
    }
    await router.replace(redirectTarget())
  } catch (error) {
    errors.capture(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="login-view">
    <section class="login-view__stage">
      <span class="login-view__sparkle login-view__sparkle--big" aria-hidden="true" />
      <span class="login-view__sparkle login-view__sparkle--small" aria-hidden="true" />
      <RouterLink to="/" class="login-view__home" :aria-label="t.app.homeLink">
        <img class="login-view__sticker" :src="logoWordmark" alt="" />
      </RouterLink>
      <span class="login-view__spotlight">
        <BrandMascot class="login-view__mascot" :pose="pose" />
      </span>
      <p class="login-view__claim">{{ t.auth.heroTitle }}</p>
      <ul class="login-view__points">
        <li v-for="point in t.auth.heroPoints" :key="point" class="login-view__point">
          <AppIcon name="sparkle" :size="18" />
          {{ point }}
        </li>
      </ul>
    </section>

    <section class="login-view__panel">
      <span class="login-view__brand">
        <RouterLink to="/" class="login-view__home" :aria-label="t.app.homeLink">
          <img class="login-view__logo" :src="logoWordmark" alt="" />
        </RouterLink>
      </span>
      <h1 class="login-view__title">
        {{ isRegister ? t.auth.registerTitle : t.auth.loginTitle }}
      </h1>
      <p class="login-view__intro">
        {{ isRegister ? t.auth.registerIntro : t.auth.loginIntro }}
      </p>
      <p v-if="expired && !errors.message.value" class="notice" role="status">
        {{ t.auth.sessionExpired }}
      </p>
      <p v-if="errors.message.value" class="notice notice--error" role="alert">
        {{ errors.message.value }}
      </p>

      <form class="login-view__form" novalidate @submit.prevent="submit">
        <FormField
          v-model="form.email"
          :label="t.auth.email"
          type="email"
          autocomplete="email"
          required
          :error="errors.field('email')"
        />
        <template v-if="isRegister">
          <UsernameField v-model="form.username" :error="errors.field('username')" />
          <div class="login-view__names">
            <FormField
              v-model="form.firstName"
              :label="t.auth.firstName"
              autocomplete="given-name"
              :maxlength="50"
              required
              :error="errors.field('firstName')"
            />
            <FormField
              v-model="form.lastName"
              :label="t.auth.lastName"
              autocomplete="family-name"
              :maxlength="50"
              required
              :error="errors.field('lastName')"
            />
          </div>
          <DateField
            v-model="form.birthDate"
            :label="t.auth.birthDate"
            :max="maxBirthDate"
            :max-error="t.auth.tooYoung(MIN_AGE)"
            :hint="t.auth.birthDateHint(MIN_AGE)"
            :quick-picks="false"
            autocomplete="bday"
            :error="errors.field('birthDate')"
          />
        </template>
        <FormField
          v-model="form.password"
          :label="t.auth.password"
          type="password"
          :autocomplete="isRegister ? 'new-password' : 'current-password'"
          :hint="isRegister ? t.auth.passwordHint : undefined"
          required
          :error="errors.field('password')"
        />
        <button
          type="submit"
          class="button button--primary login-view__submit"
          :disabled="busy"
          :aria-busy="busy"
        >
          {{ busy ? t.common.loading : isRegister ? t.auth.registerSubmit : t.auth.loginSubmit }}
        </button>
      </form>

      <p class="login-view__switch">
        {{ isRegister ? t.auth.hasAccount : t.auth.noAccount }}
        <RouterLink
          class="login-view__switch-link"
          :to="{ name: isRegister ? 'login' : 'register', query: route.query }"
        >
          {{ isRegister ? t.auth.toLogin : t.auth.toRegister }}
        </RouterLink>
      </p>
      <RouterLink class="login-view__browse" :to="{ name: 'home' }">
        {{ t.auth.browseWithout }}
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.login-view {
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: 100dvh;
}

/* Bühne: auf dem Handy oben mit Logo, am Desktop links; Logos ohne Fläche dahinter */
.login-view__stage {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: flex-start;
  padding: 1.5rem 1.25rem 0.5rem;
  overflow: hidden;
}

.login-view__sparkle {
  position: absolute;
  background-color: var(--color-accent);
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
  animation: login-sparkle 3.2s var(--ease-in-out) 3;
}

@media (prefers-reduced-motion: reduce) {
  .login-view__sparkle {
    animation: none;
  }
}

.login-view__sparkle--big {
  top: 1.25rem;
  right: 1.5rem;
  width: 2rem;
  height: 2rem;
}

.login-view__sparkle--small {
  top: 3.5rem;
  right: 3.75rem;
  width: 1rem;
  height: 1rem;
  animation-delay: 1.1s;
}

@keyframes login-sparkle {
  0%,
  100% {
    opacity: 100%;
    transform: scale(1) rotate(0);
  }

  50% {
    opacity: 60%;
    transform: scale(0.7) rotate(20deg);
  }
}

.login-view__home {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  border-radius: var(--radius-card);
}

.login-view__home:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 4px;
}

.login-view__sticker {
  width: 11rem;
}

.login-view__spotlight {
  display: none;
}

.login-view__claim {
  max-width: 22rem;
  font-family: var(--font-display);
  font-size: 1.375rem;
  line-height: 1.2;
}

.login-view__points {
  display: none;
  flex-direction: column;
  gap: 0.75rem;
  list-style: none;
}

.login-view__point {
  display: flex;
  gap: 0.625rem;
  align-items: center;
  font-size: 1.0625rem;
}

.login-view__point :deep(svg) {
  flex-shrink: 0;
  color: var(--color-brand-ink);
}

/* Formular */
.login-view__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 28rem;
  padding: 1.75rem 1.25rem 2.5rem;
  margin: 0 auto;
}

.login-view__brand {
  display: none;
  align-self: flex-start;
  margin: 0 0 1rem -0.625rem;
}

.login-view__logo {
  width: 15rem;
}

.login-view__title {
  font-size: 1.75rem;
}

.login-view__intro {
  color: var(--color-text-muted);
}

.login-view__form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 0.5rem;
}

.login-view__names {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  gap: 1rem;
}

.login-view__submit {
  width: 100%;
  min-height: 3rem;
  margin-top: 0.5rem;
}

.login-view__switch {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.375rem;
  align-items: center;
  justify-content: center;
  padding-top: 1rem;
  margin-top: 0.5rem;
  color: var(--color-text-muted);
  border-top: 1px solid var(--color-border);
}

.login-view__switch-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-weight: 700;
}

.login-view__browse {
  display: inline-flex;
  align-items: center;
  align-self: center;
  min-height: 2.75rem;
  font-weight: 600;
}

@media (width >= 56rem) {
  .login-view {
    grid-template-rows: none;
    grid-template-columns: 1fr 1fr;
  }

  .login-view__stage {
    gap: 1.5rem;
    justify-content: center;
    padding: 3rem;
    border-right: 1px solid var(--color-border);
  }

  .login-view__sparkle--big {
    top: 18%;
    right: 18%;
    width: 3rem;
    height: 3rem;
  }

  .login-view__sparkle--small {
    top: 26%;
    right: 12%;
    width: 1.5rem;
    height: 1.5rem;
  }

  .login-view__sticker {
    display: none;
  }

  /* Maskottchen ohne Fläche dahinter, direkt auf dem Seitenhintergrund */
  .login-view__spotlight {
    display: grid;
    place-items: center;
    width: min(18rem, 70%);
  }

  .login-view__mascot {
    width: 100%;
  }

  .login-view__claim {
    max-width: 24rem;
    font-size: 2rem;
    line-height: 1.15;
  }

  .login-view__points {
    display: flex;
  }

  .login-view__panel {
    justify-content: center;
    padding: 2rem 1.25rem 3rem;
    margin: 0 auto;
    border-radius: 0;
  }

  .login-view__brand {
    display: inline-flex;
  }
}
</style>
