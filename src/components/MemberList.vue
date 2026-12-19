<script setup lang="ts">
import type { Member } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { atName } from '@/composables/useUsername'
import { de } from '@/i18n/de'

const props = defineProps<{ members: Member[]; myUserId: number; canManage: boolean }>()

const emit = defineEmits<{ remove: [member: Member] }>()
</script>

<template>
  <ul class="member-list">
    <li v-for="member in props.members" :key="member.userId" class="member-list__item">
      <UserAvatar :name="member.username" />
      <span class="member-list__name">
        {{ atName(member.username) }}
        <span v-if="member.userId === props.myUserId" class="member-list__you">
          ({{ de.group.you }})
        </span>
      </span>
      <span class="chip member-list__role" :class="{ 'chip--accent': member.role === 'ADMIN' }">
        {{ de.groups.roles[member.role] }}
      </span>
      <button
        v-if="props.canManage && member.userId !== props.myUserId"
        type="button"
        class="button button--ghost button--small member-list__remove"
        :aria-label="de.group.removeMember(atName(member.username))"
        @click="emit('remove', member)"
      >
        <AppIcon name="close" :size="18" />
      </button>
    </li>
  </ul>
</template>

<style scoped>
.member-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  list-style: none;
}

.member-list__item {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  min-height: 3.5rem;
  padding: 0.375rem 0;
}

.member-list__item + .member-list__item {
  border-top: 1px solid var(--color-border);
}

.member-list__name {
  flex: 1;
  font-weight: 600;
}

.member-list__you {
  font-weight: 400;
  color: var(--color-text-muted);
}

.member-list__role {
  font-size: 0.75rem;
}

.member-list__remove {
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
}
</style>
