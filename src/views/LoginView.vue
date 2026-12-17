<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import logoIcon from '@/assets/brand/logo-icon-tight.webp'
import logoWordmark from '@/assets/brand/logo-wordmark-tight.webp'
import AppIcon from '@/components/AppIcon.vue'
import FormField from '@/components/FormField.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { de } from '@/i18n/de'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{ mode: 'login' | 'register' }>()

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const errors = useFormErrors()

const form = reactive({ email: '', password: '', displayName: '' })
const busy = ref(false)

const isRegister = computed(() => props.mode === 'register')
const expired = computed(() => route.query.expired === '1')

function redirectTarget(): string {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/'
}

async function submit(): Promise<void> {
  busy.value = true
  errors.reset()
  try {
    if (isRegister.value) {
      await auth.register({ ...form })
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
  <div class="login-view">
    <section class="login-view__stage">
      <span class="login-view__sparkle login-view__sparkle--big" aria-hidden="true" />
      <span class="login-view__sparkle login-view__sparkle--small" aria-hidden="true" />
      <img class="login-view__sticker" :src="logoWordmark" :alt="de.app.logoAlt" />
      <span class="login-view__spotlight">
        <img class="login-view__mascot" :src="logoIcon" alt="" />
      </span>
      <p class="login-view__claim">{{ de.auth.heroTitle }}</p>
      <ul class="login-view__points">
        <li v-for="point in de.auth.heroPoints" :key="point" class="login-view__point">
          <AppIcon name="sparkle" :size="18" />
          {{ point }}
        </li>
      </ul>
    </section>

    <section class="login-view__panel">
      <span class="brand-plate login-view__brand">
        <img class="login-view__logo" :src="logoWordmark" :alt="de.app.logoAlt" />
      </span>
      <h1 class="login-view__title">
        {{ isRegister ? de.auth.registerTitle : de.auth.loginTitle }}
      </h1>
      <p class="login-view__intro">
        {{ isRegister ? de.auth.registerIntro : de.auth.loginIntro }}
      </p>
      <p v-if="expired && !errors.message.value" class="notice" role="status">
        {{ de.auth.sessionExpired }}
      </p>
      <p v-if="errors.message.value" class="notice notice--error" role="alert">
        {{ errors.message.value }}
      </p>

      <form class="login-view__form" novalidate @submit.prevent="submit">
        <FormField
          v-model="form.email"
          :label="de.auth.email"
          type="email"
          autocomplete="email"
          required
          :error="errors.field('email')"
        />
        <FormField
          v-if="isRegister"
          v-model="form.displayName"
          :label="de.auth.displayName"
          autocomplete="nickname"
          :hint="de.auth.displayNameHint"
          :maxlength="30"
          required
          :error="errors.field('displayName')"
        />
        <FormField
          v-model="form.password"
          :label="de.auth.password"
          type="password"
          :autocomplete="isRegister ? 'new-password' : 'current-password'"
          :hint="isRegister ? de.auth.passwordHint : undefined"
          required
          :error="errors.field('password')"
        />
        <button
          type="submit"
          class="button button--primary login-view__submit"
          :disabled="busy"
          :aria-busy="busy"
        >
          {{ busy ? de.common.loading : isRegister ? de.auth.registerSubmit : de.auth.loginSubmit }}
        </button>
      </form>

      <p class="login-view__switch">
        {{ isRegister ? de.auth.hasAccount : de.auth.noAccount }}
        <RouterLink
          class="login-view__switch-link"
          :to="{ name: isRegister ? 'login' : 'register', query: route.query }"
        >
          {{ isRegister ? de.auth.toLogin : de.auth.toRegister }}
        </RouterLink>
      </p>
    </section>
  </div>
</template>

<style scoped>
.login-view {
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: 100dvh;
}

/* Bühne: auf dem Handy ein blaues Band mit Logo-Aufkleber, am Desktop die linke Hälfte */
.login-view__stage {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: flex-start;
  padding: 1.5rem 1.25rem 3.5rem;
  overflow: hidden;
  color: var(--color-on-primary);
  background:
    radial-gradient(circle at 20% 20%, var(--color-primary-300) 0, transparent 40%),
    radial-gradient(circle at 80% 90%, var(--color-primary-900) 0, transparent 50%),
    var(--color-primary);
}

.login-view__sparkle {
  position: absolute;
  background-color: var(--color-accent);
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
  animation: login-sparkle 3.2s ease-in-out infinite;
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

.login-view__sticker {
  width: 11rem;
  padding: 0.375rem 0.875rem;
  background-color: var(--color-on-primary);
  border-radius: var(--radius-button);
  box-shadow: var(--shadow-lift);
  transform: rotate(-3deg);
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
  color: var(--color-accent);
}

/* Formular: auf dem Handy eine Karte, die über das blaue Band ragt */
.login-view__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 28rem;
  padding: 1.75rem 1.25rem 2.5rem;
  margin: -2rem auto 0;
  background-color: var(--color-surface);
  border-radius: var(--radius-card) var(--radius-card) 0 0;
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

@media (width >= 56rem) {
  .login-view {
    grid-template-rows: none;
    grid-template-columns: 1fr 1fr;
  }

  .login-view__stage {
    gap: 1.5rem;
    justify-content: center;
    padding: 3rem;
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

  /* Scheinwerfer hinter dem Maskottchen, damit das blaue „R“ auf Blau sichtbar bleibt */
  .login-view__spotlight {
    display: grid;
    place-items: center;
    width: min(18rem, 70%);
    aspect-ratio: 1;
    background: radial-gradient(
      circle at 50% 58%,
      var(--color-on-primary) 0 54%,
      var(--color-accent) 54.5% 57%,
      transparent 57.5%
    );
  }

  .login-view__mascot {
    width: 78%;
    filter: drop-shadow(0 14px 24px var(--color-scrim));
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
