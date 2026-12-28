<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'
import GroupTicket from '@/components/GroupTicket.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { useReveal } from '@/composables/useReveal'
import { t } from '@/i18n'
import { useGroupsStore } from '@/stores/groups'

const groups = useGroupsStore()
const { vReveal } = useReveal()
const router = useRouter()
const route = useRoute()

/** Code aus einem Einladungslink (`/groups?join=CODE`), wie beim Beitreten normalisiert */
function normalizeCode(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase()
}
const invited = computed(() =>
  typeof route.query.join === 'string' ? normalizeCode(route.query.join) : '',
)
/** Wer schon in der Gruppe ist, bekommt statt des Formulars einen Link zu ihr */
const invitedGroup = computed(() =>
  invited.value ? groups.groups.find((group) => group.inviteCode === invited.value) : undefined,
)

const name = ref('')
const code = ref('')
const codeFromInvite = ref(false)
const createErrors = useFormErrors()
const joinErrors = useFormErrors()
const busy = ref(false)

onMounted(() => {
  if (invited.value) {
    code.value = invited.value
    codeFromInvite.value = true
  }
  void groups.loadGroups()
})

async function create(): Promise<void> {
  busy.value = true
  createErrors.reset()
  try {
    const group = await groups.create(name.value)
    name.value = ''
    await router.push({ name: 'group', params: { id: group.id } })
  } catch (error) {
    createErrors.capture(error)
  } finally {
    busy.value = false
  }
}

async function join(): Promise<void> {
  busy.value = true
  joinErrors.reset()
  try {
    const group = await groups.join(code.value)
    code.value = ''
    codeFromInvite.value = false
    await router.push({ name: 'group', params: { id: group.id } })
  } catch (error) {
    joinErrors.capture(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="groups-view">
    <header class="groups-view__header">
      <h1 class="groups-view__title">{{ t.groups.title }}</h1>
      <p class="groups-view__intro">{{ t.groups.intro }}</p>
    </header>

    <p v-if="groups.error" class="notice notice--error" role="alert">{{ groups.error }}</p>
    <div v-else-if="groups.loading && !groups.loaded" class="groups-view__list" aria-busy="true">
      <span v-for="index in 2" :key="index" class="skeleton groups-view__placeholder" />
    </div>
    <EmptyState v-else-if="groups.groups.length === 0" :text="t.groups.empty" pose="hello" />
    <ul v-else class="groups-view__list">
      <li v-for="group in groups.groups" :key="group.id" v-reveal>
        <GroupTicket :group="group" />
      </li>
    </ul>

    <div class="groups-view__forms">
      <form class="card groups-view__form" @submit.prevent="create">
        <h2 class="section-title">{{ t.groups.createTitle }}</h2>
        <FormField
          v-model="name"
          :label="t.groups.createName"
          :placeholder="t.groups.createPlaceholder"
          :maxlength="40"
          :error="createErrors.field('name') ?? createErrors.message.value"
        />
        <button type="submit" class="button button--primary" :disabled="busy">
          <AppIcon name="plus" :size="18" />
          {{ t.groups.createSubmit }}
        </button>
      </form>

      <form class="card groups-view__form" @submit.prevent="join">
        <h2 class="section-title">{{ t.groups.joinTitle }}</h2>
        <p v-if="invitedGroup" class="notice groups-view__invite" role="status">
          {{ t.groups.alreadyMember(invitedGroup.name) }}
          <RouterLink
            class="button button--primary button--small"
            :to="{ name: 'group', params: { id: invitedGroup.id } }"
          >
            {{ t.groups.openGroup }}
          </RouterLink>
        </p>
        <p v-else-if="codeFromInvite" class="notice groups-view__invite" role="status">
          {{ t.groups.inviteFilled }}
        </p>
        <FormField
          v-model="code"
          :label="t.groups.joinCode"
          :placeholder="t.groups.joinPlaceholder"
          autocomplete="off"
          :error="joinErrors.field('inviteCode') ?? joinErrors.message.value"
        />
        <button type="submit" class="button button--accent" :disabled="busy">
          <AppIcon name="ticket" :size="18" />
          {{ t.groups.joinSubmit }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.groups-view__invite {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  align-items: center;
}

.groups-view {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.groups-view__title {
  font-size: 2rem;
}

.groups-view__intro {
  max-width: 40rem;
  margin-top: 0.5rem;
  color: var(--color-text-muted);
}

.groups-view__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr));
  gap: 1.25rem;
  list-style: none;
}

.groups-view__placeholder {
  display: block;
  height: 8.5rem;
}

.groups-view__forms {
  display: grid;
  gap: 1.25rem;
}

.groups-view__form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: stretch;
}

@media (width >= 48rem) {
  .groups-view__forms {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
