<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'
import GroupTicket from '@/components/GroupTicket.vue'
import { useFormErrors } from '@/composables/useFormErrors'
import { de } from '@/i18n/de'
import { useGroupsStore } from '@/stores/groups'

const groups = useGroupsStore()
const router = useRouter()

const name = ref('')
const code = ref('')
const createErrors = useFormErrors()
const joinErrors = useFormErrors()
const busy = ref(false)

onMounted(() => void groups.loadGroups())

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
      <h1 class="groups-view__title">{{ de.groups.title }}</h1>
      <p class="groups-view__intro">{{ de.groups.intro }}</p>
    </header>

    <p v-if="groups.error" class="notice notice--error" role="alert">{{ groups.error }}</p>
    <div v-else-if="groups.loading && !groups.loaded" class="groups-view__list" aria-busy="true">
      <span v-for="index in 2" :key="index" class="skeleton groups-view__placeholder" />
    </div>
    <EmptyState v-else-if="groups.groups.length === 0" :text="de.groups.empty" />
    <ul v-else class="groups-view__list">
      <li v-for="group in groups.groups" :key="group.id">
        <GroupTicket :group="group" />
      </li>
    </ul>

    <div class="groups-view__forms">
      <form class="card groups-view__form" @submit.prevent="create">
        <h2 class="section-title">{{ de.groups.createTitle }}</h2>
        <FormField
          v-model="name"
          :label="de.groups.createName"
          :placeholder="de.groups.createPlaceholder"
          :maxlength="40"
          :error="createErrors.field('name') ?? createErrors.message.value"
        />
        <button type="submit" class="button button--primary" :disabled="busy">
          <AppIcon name="plus" :size="18" />
          {{ de.groups.createSubmit }}
        </button>
      </form>

      <form class="card groups-view__form" @submit.prevent="join">
        <h2 class="section-title">{{ de.groups.joinTitle }}</h2>
        <FormField
          v-model="code"
          :label="de.groups.joinCode"
          :placeholder="de.groups.joinPlaceholder"
          autocomplete="off"
          :error="joinErrors.field('inviteCode') ?? joinErrors.message.value"
        />
        <button type="submit" class="button button--accent" :disabled="busy">
          <AppIcon name="ticket" :size="18" />
          {{ de.groups.joinSubmit }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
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
