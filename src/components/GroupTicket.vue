<script setup lang="ts">
import { RouterLink } from 'vue-router'

import type { Group } from '@/api/types'
import UserAvatar from '@/components/UserAvatar.vue'
import { t } from '@/i18n'

const props = defineProps<{ group: Group }>()

const MAX_FACES = 4
</script>

<template>
  <RouterLink
    class="group-ticket"
    :to="{ name: 'group', params: { id: props.group.id } }"
    :aria-label="t.groups.open(props.group.name)"
  >
    <span class="group-ticket__main">
      <span class="group-ticket__role">{{ t.groups.roles[props.group.myRole] }}</span>
      <span class="group-ticket__name">{{ props.group.name }}</span>
      <span class="group-ticket__members">
        <span class="group-ticket__faces">
          <UserAvatar
            v-for="member in props.group.members.slice(0, MAX_FACES)"
            :key="member.userId"
            class="group-ticket__face"
            :name="member.username"
            size="small"
          />
        </span>
        {{ t.groups.members(props.group.members.length) }}
      </span>
    </span>
    <span class="group-ticket__stub">
      <span class="group-ticket__admit">{{ t.groups.admitOne }}</span>
      <span class="group-ticket__code">{{ props.group.inviteCode }}</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.group-ticket {
  --ticket-notch: 0.875rem;

  display: grid;
  grid-template-columns: 1fr auto;
  min-height: 8.5rem;
  color: var(--color-text);
  text-decoration: none;
  filter: drop-shadow(0 6px 14px var(--color-glow));
  transition: transform var(--duration-fast) var(--ease-out);
}

.group-ticket:hover,
.group-ticket:focus-visible {
  transform: translateY(-3px) rotate(-0.5deg);
}

@media (prefers-reduced-motion: reduce) {
  .group-ticket:hover,
  .group-ticket:focus-visible {
    transform: none;
  }
}

.group-ticket__main,
.group-ticket__stub {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 1.125rem 1.25rem;
}

.group-ticket__main {
  background-color: var(--color-surface-raised);
  border-radius: var(--radius-card) 0 0 var(--radius-card);
  mask:
    radial-gradient(circle at right top, transparent var(--ticket-notch), var(--color-stage) 0)
      top / 100% 51% no-repeat,
    radial-gradient(circle at right bottom, transparent var(--ticket-notch), var(--color-stage) 0)
      bottom / 100% 51% no-repeat;
}

.group-ticket__stub {
  align-items: center;
  justify-content: center;
  min-width: 6.5rem;
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-left: 2px dashed var(--color-primary-300);
  border-radius: 0 var(--radius-card) var(--radius-card) 0;
  mask:
    radial-gradient(circle at left top, transparent var(--ticket-notch), var(--color-stage) 0) top /
      100% 51% no-repeat,
    radial-gradient(circle at left bottom, transparent var(--ticket-notch), var(--color-stage) 0)
      bottom / 100% 51% no-repeat;
}

.group-ticket__role {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-brand-ink);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.group-ticket__name {
  font-family: var(--font-display);
  font-size: 1.25rem;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.group-ticket__members {
  display: flex;
  gap: 0.625rem;
  align-items: center;
  margin-top: auto;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.group-ticket__faces {
  display: flex;
}

.group-ticket__face + .group-ticket__face {
  margin-left: -0.625rem;
}

.group-ticket__admit {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--color-accent);
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

.group-ticket__code {
  font-size: 0.9375rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  writing-mode: vertical-rl;
}

@media (width >= 30rem) {
  .group-ticket__code {
    writing-mode: horizontal-tb;
  }
}
</style>
