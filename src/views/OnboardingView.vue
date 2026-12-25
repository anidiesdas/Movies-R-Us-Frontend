<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { t } from '@/i18n'

const text = computed(() => t.onboarding)
</script>

<template>
  <PagePlaceholder page="onboarding">
    <section class="card onboarding-view__checklist" aria-labelledby="onboarding-steps">
      <h2 id="onboarding-steps" class="section-title">{{ text.stepsTitle }}</h2>
      <ol class="onboarding-view__steps">
        <li class="onboarding-view__step">
          <span class="onboarding-view__number" aria-hidden="true">1</span>
          <div class="onboarding-view__body">
            <h3 class="onboarding-view__step-title">{{ text.avatarTitle }}</h3>
            <p class="onboarding-view__text">{{ text.avatarText }}</p>
            <RouterLink
              :to="{ name: 'avatar', query: { from: 'onboarding' } }"
              class="button button--primary"
            >
              <AppIcon name="user" :size="18" />
              {{ text.avatarAction }}
            </RouterLink>
          </div>
        </li>
        <li class="onboarding-view__step">
          <span class="onboarding-view__number" aria-hidden="true">2</span>
          <div class="onboarding-view__body">
            <h3 class="onboarding-view__step-title">{{ text.tasteTitle }}</h3>
            <p class="onboarding-view__text">{{ text.tasteText }}</p>
            <div class="onboarding-view__choices">
              <RouterLink :to="{ name: 'import' }" class="button">
                <AppIcon name="upload" :size="18" />
                {{ text.importAction }}
              </RouterLink>
              <span class="onboarding-view__or">{{ text.or }}</span>
              <RouterLink :to="{ name: 'onboarding-swipe' }" class="button">
                <AppIcon name="swap" :size="18" />
                {{ text.swipeAction }}
              </RouterLink>
            </div>
          </div>
        </li>
      </ol>
      <RouterLink :to="{ name: 'home' }" class="button button--ghost onboarding-view__skip">
        {{ text.skip }}
      </RouterLink>
    </section>
  </PagePlaceholder>
</template>

<style scoped>
.onboarding-view__checklist,
.onboarding-view__steps,
.onboarding-view__body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.onboarding-view__steps {
  padding: 0;
  list-style: none;
}

.onboarding-view__step {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
}

.onboarding-view__number {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  font-weight: 700;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: 50%;
}

.onboarding-view__body {
  gap: 0.5rem;
  align-items: flex-start;
}

.onboarding-view__step-title {
  font-size: 1.125rem;
}

.onboarding-view__text,
.onboarding-view__or {
  color: var(--color-text-muted);
}

.onboarding-view__choices {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.onboarding-view__skip {
  align-self: flex-start;
}
</style>
