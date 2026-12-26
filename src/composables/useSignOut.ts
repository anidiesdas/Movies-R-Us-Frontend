import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { useAvatarStore } from '@/stores/avatar'
import { useEntriesStore } from '@/stores/entries'
import { useGroupsStore } from '@/stores/groups'
import { useProgressStore } from '@/stores/progress'
import { useSearchStore } from '@/stores/search'
import { useSocialStore } from '@/stores/social'
import { useTasteStore } from '@/stores/taste'

/** Abmelden an einer Stelle: Sitzung beenden, eigene Daten vergessen, zur Anmeldung */
export function useSignOut() {
  const auth = useAuthStore()
  const groups = useGroupsStore()
  const entries = useEntriesStore()
  const progress = useProgressStore()
  const avatar = useAvatarStore()
  const search = useSearchStore()
  const social = useSocialStore()
  const taste = useTasteStore()
  const router = useRouter()

  /** Vergisst eigene Daten im Speicher, z. B. auch nach dem Löschen des Kontos */
  function forgetPersonalData(): void {
    groups.reset()
    entries.reset()
    progress.reset()
    avatar.reset()
    search.reset()
    social.reset()
    taste.reset()
  }

  async function signOut(allDevices = false): Promise<void> {
    await auth.logout(allDevices)
    forgetPersonalData()
    await router.replace({ name: 'login' })
  }

  return { signOut, forgetPersonalData }
}
