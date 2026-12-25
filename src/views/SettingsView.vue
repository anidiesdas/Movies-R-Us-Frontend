<script setup lang="ts">
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import { locale, LOCALES, setLocale, t } from '@/i18n'
import { THEME_PREFERENCES, type ThemePreference, useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()

const THEME_ICONS: Record<ThemePreference, IconName> = {
  light: 'sun',
  dark: 'moon',
  system: 'monitor',
}
</script>

<template>
  <div class="settings-view">
    <header class="settings-view__header">
      <h1 class="settings-view__title">{{ t.settings.title }}</h1>
      <p class="settings-view__intro">{{ t.settings.intro }}</p>
    </header>

    <section class="card settings-view__section">
      <h2 id="settings-theme-title" class="section-title">{{ t.settings.themeTitle }}</h2>
      <p id="settings-theme-intro" class="settings-view__intro">{{ t.settings.themeIntro }}</p>
      <div
        class="settings-view__themes"
        role="radiogroup"
        aria-labelledby="settings-theme-title"
        aria-describedby="settings-theme-intro"
      >
        <label
          v-for="preference in THEME_PREFERENCES"
          :key="preference"
          class="settings-view__theme"
          :class="{ 'settings-view__theme--active': settings.theme === preference }"
          :for="`theme-${preference}`"
        >
          <input
            :id="`theme-${preference}`"
            type="radio"
            name="theme"
            class="settings-view__radio"
            :value="preference"
            :checked="settings.theme === preference"
            @change="settings.setTheme(preference)"
          />
          <AppIcon :name="THEME_ICONS[preference]" :size="28" />
          <span>{{ t.theme[preference] }}</span>
        </label>
      </div>
    </section>

    <section class="card settings-view__section">
      <h2 id="settings-language-title" class="section-title">{{ t.settings.languageTitle }}</h2>
      <p id="settings-language-intro" class="settings-view__intro">
        {{ t.settings.languageText }}
      </p>
      <div
        class="settings-view__themes"
        role="radiogroup"
        aria-labelledby="settings-language-title"
        aria-describedby="settings-language-intro"
      >
        <label
          v-for="option in LOCALES"
          :key="option"
          class="settings-view__theme"
          :class="{ 'settings-view__theme--active': locale === option }"
          :for="`language-${option}`"
          :lang="option"
        >
          <input
            :id="`language-${option}`"
            type="radio"
            name="language"
            class="settings-view__radio"
            :value="option"
            :checked="locale === option"
            @change="setLocale(option)"
          />
          <AppIcon name="globe" :size="28" />
          <span>{{ t.language[option] }}</span>
        </label>
      </div>
    </section>

    <section class="card settings-view__section">
      <h2 class="section-title">{{ t.settings.aboutTitle }}</h2>
      <p class="settings-view__intro">{{ t.settings.aboutText }}</p>
    </section>
  </div>
</template>

<style scoped>
.settings-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  max-width: 44rem;
  margin: 0 auto;
}

.settings-view__header {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.settings-view__title {
  font-size: 2rem;
}

.settings-view__intro {
  color: var(--color-text-muted);
}

.settings-view__section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.settings-view__themes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}

.settings-view__theme {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  min-height: 6rem;
  padding: 0.75rem 0.5rem;
  font-weight: 600;
  text-align: center;
  cursor: pointer;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-card);
}

.settings-view__theme:hover {
  background-color: var(--color-surface-muted);
}

.settings-view__theme:has(:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.settings-view__theme--active {
  color: var(--color-brand-ink);
  border-color: var(--color-brand-ink);
}

/* Optisch versteckt, aber per Tastatur und Screenreader bedienbar */
.settings-view__radio {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  white-space: nowrap;
  clip-path: inset(50%);
}
</style>
