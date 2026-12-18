import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { useGroupsStore } from '@/stores/groups'

/** Abmelden an einer Stelle: Sitzung beenden, eigene Daten vergessen, zur Anmeldung */
export function useSignOut() {
  const auth = useAuthStore()
  const groups = useGroupsStore()
  const entries = useEntriesStore()
  const router = useRouter()

  /** Vergisst eigene Daten im Speicher, z. B. auch nach dem Löschen des Kontos */
  function forgetPersonalData(): void {
    groups.reset()
    entries.reset()
  }

  async function signOut(allDevices = false): Promise<void> {
    await auth.logout(allDevices)
    forgetPersonalData()
    await router.replace({ name: 'login' })
  }

  return { signOut, forgetPersonalData }
}
