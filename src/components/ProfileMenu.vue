<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  useTemplateRef,
  watch,
} from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { useAvatarStore } from '@/stores/avatar'
import { shareOrCopy } from '@/composables/useShare'
import { useSignOut } from '@/composables/useSignOut'
import { atName } from '@/composables/useUsername'
import { locale, LOCALES, type Locale, setLocale, t } from '@/i18n'
import { THEME_PREFERENCES, type ThemePreference, useSettingsStore } from '@/stores/settings'

const props = withDefaults(
  defineProps<{
    userName: string
    /** `up` öffnet das Menü nach oben, für die Tab-Leiste unten am Handy */
    placement?: 'down' | 'up'
  }>(),
  { placement: 'down' },
)

const avatar = useAvatarStore()

/** Eigene ID je Menü, weil Kopfzeile und Tab-Leiste je eines haben */
const panelId = useId()

const settings = useSettingsStore()
const route = useRoute()
const { signOut } = useSignOut()

const open = ref(false)
const shareStatus = ref<string | null>(null)
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const panel = useTemplateRef<HTMLElement>('panel')

/** Nur „Profil bearbeiten“; Avatar, Fortschritt und Einstellungen erreicht man über das Profil */
const LINKS = computed<{ to: string; label: string; icon: IconName }[]>(() => [
  { to: '/profile/edit', label: t.menu.editProfile, icon: 'settings' },
])
const THEME_ICONS: Record<ThemePreference, IconName> = {
  light: 'sun',
  dark: 'moon',
  system: 'monitor',
}
const STATUS_MS = 3000
let statusTimer: ReturnType<typeof setTimeout> | undefined

function items(): HTMLElement[] {
  return [...(panel.value?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]
}

async function show(focus: 'first' | 'last' = 'first'): Promise<void> {
  open.value = true
  await nextTick()
  const all = items()
  ;(focus === 'first' ? all[0] : all[all.length - 1])?.focus()
}

function close(returnFocus = true): void {
  if (!open.value) {
    return
  }
  open.value = false
  if (returnFocus) {
    trigger.value?.focus()
  }
}

function toggle(): void {
  if (open.value) {
    close()
  } else {
    void show()
  }
}

/**
 * Pfeiltasten, Pos1 und Ende wandern durch die Einträge (WAI-ARIA Menu Button); rechts und links
 * gehen wie unten und oben, weil Design und Sprache als Umschalter nebeneinander stehen
 */
function onMenuKeydown(event: KeyboardEvent): void {
  const all = items()
  const index = all.indexOf(document.activeElement as HTMLElement)
  const next = (index + 1) % all.length
  const previous = (index - 1 + all.length) % all.length
  const moves: Record<string, number> = {
    ArrowDown: next,
    ArrowRight: next,
    ArrowUp: previous,
    ArrowLeft: previous,
    Home: 0,
    End: all.length - 1,
  }
  const target = moves[event.key]
  if (target !== undefined) {
    event.preventDefault()
    all[target]?.focus()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    close()
  } else if (event.key === 'Tab') {
    close(false)
  }
}

function onTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    void show(event.key === 'ArrowDown' ? 'first' : 'last')
  }
}

function onDocumentPointer(event: PointerEvent): void {
  if (open.value && !root.value?.contains(event.target as Node)) {
    close(false)
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointer)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointer)
  clearTimeout(statusTimer)
})

watch(
  () => route.fullPath,
  () => {
    close(false)
  },
)

function announce(message: string): void {
  shareStatus.value = message
  clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    shareStatus.value = null
  }, STATUS_MS)
}

/** Web Share API auf dem Handy, sonst den Link in die Zwischenablage */
async function share(): Promise<void> {
  close()
  try {
    const result = await shareOrCopy({
      title: t.menu.shareTitle,
      text: t.menu.shareText,
      url: window.location.origin,
    })
    if (result === 'copied') {
      announce(t.menu.linkCopied)
    }
  } catch {
    announce(t.menu.shareFailed)
  }
}

function chooseTheme(preference: ThemePreference): void {
  settings.setTheme(preference)
}

function chooseLanguage(value: Locale): void {
  setLocale(value)
}

async function logout(): Promise<void> {
  close(false)
  await signOut()
}
</script>

<template>
  <div ref="root" class="profile-menu" :class="`profile-menu--${props.placement}`">
    <button
      ref="trigger"
      type="button"
      class="profile-menu__trigger"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="panelId"
      :aria-label="t.menu.open"
      @click="toggle"
      @keydown="onTriggerKeydown"
    >
      <UserAvatar
        :name="props.userName"
        :parts="avatar.parts"
        :skin-tone="avatar.skinTone"
        :hair-color="avatar.hairColor"
        :eye-color="avatar.eyeColor"
        :face="avatar.face"
        size="small"
      />
      <AppIcon
        v-if="props.placement === 'down'"
        name="chevron-down"
        :size="16"
        class="profile-menu__chevron"
      />
    </button>

    <div
      v-show="open"
      :id="panelId"
      ref="panel"
      class="profile-menu__panel"
      role="menu"
      tabindex="-1"
      :aria-label="t.menu.label"
      @keydown="onMenuKeydown"
    >
      <div class="profile-menu__identity" role="presentation">
        <UserAvatar
          :name="props.userName"
          :parts="avatar.parts"
          :skin-tone="avatar.skinTone"
          :hair-color="avatar.hairColor"
          :eye-color="avatar.eyeColor"
          :face="avatar.face"
          size="small"
        />
        <span class="profile-menu__name">{{ atName(props.userName) }}</span>
      </div>

      <div class="profile-menu__group" role="group">
        <RouterLink
          v-for="link in LINKS"
          :key="link.to"
          :to="link.to"
          class="profile-menu__item"
          role="menuitem"
          tabindex="-1"
        >
          <AppIcon :name="link.icon" :size="18" />
          {{ link.label }}
        </RouterLink>
        <button
          type="button"
          class="profile-menu__item"
          role="menuitem"
          tabindex="-1"
          @click="share"
        >
          <AppIcon name="share" :size="18" />
          {{ t.menu.share }}
        </button>
      </div>

      <div class="profile-menu__group profile-menu__group--options">
        <div class="profile-menu__option" role="group" :aria-label="t.menu.theme">
          <span class="profile-menu__option-label" aria-hidden="true">{{ t.menu.theme }}</span>
          <span class="profile-menu__segments">
            <button
              v-for="preference in THEME_PREFERENCES"
              :key="preference"
              type="button"
              class="profile-menu__segment"
              :class="{ 'profile-menu__segment--checked': settings.theme === preference }"
              role="menuitemradio"
              :aria-checked="settings.theme === preference"
              :aria-label="t.theme[preference]"
              :title="t.theme[preference]"
              tabindex="-1"
              @click="chooseTheme(preference)"
            >
              <AppIcon :name="THEME_ICONS[preference]" :size="18" />
            </button>
          </span>
        </div>
        <div class="profile-menu__option" role="group" :aria-label="t.menu.language">
          <span class="profile-menu__option-label" aria-hidden="true">{{ t.menu.language }}</span>
          <span class="profile-menu__segments">
            <button
              v-for="option in LOCALES"
              :key="option"
              type="button"
              class="profile-menu__segment"
              :class="{ 'profile-menu__segment--checked': locale === option }"
              role="menuitemradio"
              :aria-checked="locale === option"
              :aria-label="t.language[option]"
              :title="t.language[option]"
              :lang="option"
              tabindex="-1"
              @click="chooseLanguage(option)"
            >
              {{ t.menu.languageShort[option] }}
            </button>
          </span>
        </div>
      </div>

      <div class="profile-menu__group" role="group">
        <button
          type="button"
          class="profile-menu__item"
          role="menuitem"
          tabindex="-1"
          @click="logout"
        >
          <AppIcon name="logout" :size="18" />
          {{ t.menu.logout }}
        </button>
      </div>
    </div>

    <p class="profile-menu__status" role="status">{{ shareStatus }}</p>
  </div>
</template>

<style scoped>
.profile-menu {
  position: relative;
}

.profile-menu__trigger {
  display: inline-flex;
  gap: 0.125rem;
  align-items: center;
  justify-content: center;
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.125rem 0.375rem 0.125rem 0.125rem;
  color: var(--color-text-muted);
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: var(--radius-button);
}

.profile-menu__trigger:hover,
.profile-menu__trigger[aria-expanded='true'] {
  background-color: var(--color-surface-muted);
}

.profile-menu__chevron {
  transition: transform var(--duration-fast) var(--ease-out);
}

.profile-menu__trigger[aria-expanded='true'] .profile-menu__chevron {
  transform: rotate(180deg);
}

/* Weniger Bewegung: der Pfeil zeigt den Zustand sofort, ohne sich zu drehen */
@media (prefers-reduced-motion: reduce) {
  .profile-menu__chevron {
    transition: none;
  }
}

.profile-menu__panel {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  width: min(18rem, calc(100vw - 2rem));
  padding: 0.5rem;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-lift);
}

.profile-menu--up .profile-menu__trigger {
  padding: 0.125rem;
}

.profile-menu--up .profile-menu__panel {
  top: auto;
  bottom: calc(100% + 0.75rem);
}

.profile-menu__identity {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  padding: 0.5rem 0.625rem 0.75rem;
}

.profile-menu__name {
  font-weight: 700;
  overflow-wrap: anywhere;
}

.profile-menu__group {
  display: flex;
  flex-direction: column;
  padding: 0.375rem 0;
  border-top: 1px solid var(--color-border);
}

.profile-menu__item {
  display: flex;
  gap: 0.625rem;
  align-items: center;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.5rem 0.625rem;
  font: inherit;
  font-weight: 500;
  color: var(--color-text);
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: var(--radius-field);
}

.profile-menu__item:hover,
.profile-menu__item:focus-visible {
  background-color: var(--color-surface-muted);
}

.profile-menu__item:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.profile-menu__group--options {
  gap: 0.375rem;
}

/* Design und Sprache: Name links, Umschalter rechts, je eine Zeile */
.profile-menu__option {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
  padding: 0.125rem 0.625rem;
}

.profile-menu__option-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.profile-menu__segments {
  display: inline-flex;
  padding: 0.1875rem;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-button);
}

.profile-menu__segment {
  display: grid;
  place-items: center;
  min-width: 2.75rem;
  min-height: 2.25rem;
  padding: 0 0.5rem;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--color-text-muted);
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: var(--radius-button);
  transition:
    color 150ms ease,
    background-color 150ms ease;
}

.profile-menu__segment:hover {
  color: var(--color-text);
}

.profile-menu__segment:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.profile-menu__segment--checked {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
}

.profile-menu__segment--checked:hover {
  color: var(--color-on-primary);
}

/* Meldung nach dem Teilen; leer unsichtbar, aber für Screenreader vorhanden */
.profile-menu__status {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  padding: 0.5rem 0.875rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-on-accent);
  white-space: nowrap;
  background-color: var(--color-accent);
  border-radius: var(--radius-button);
  box-shadow: var(--shadow-card);
}

.profile-menu__status:empty {
  padding: 0;
  box-shadow: none;
}
</style>
