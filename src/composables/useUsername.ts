import { ref, watch, type Ref } from 'vue'

import * as userApi from '@/api/user'
import { useApiClient } from '@/api/injection'
import { de } from '@/i18n/de'

/** Regeln des Backends (`AccountRules.USERNAME_PATTERN`): 3–30 Zeichen aus a–z, 0–9, Punkt, Unterstrich */
const USERNAME_PATTERN = /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9._]{3,30}$/
const MIN_LENGTH = 3
const MAX_LENGTH = 30

/** Wartezeit nach dem Tippen, bevor das Backend gefragt wird */
const CHECK_DELAY_MS = 400

/** Wie das Backend speichert: ohne Leerzeichen am Rand, klein geschrieben */
export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase()
}

/** Was an einem Nutzernamen nicht stimmt, oder `null`, wenn er die Regeln erfüllt */
export function usernameProblem(value: string): string | null {
  const name = normalizeUsername(value)
  if (name.includes('@')) {
    return de.username.noAt
  }
  if (name.length < MIN_LENGTH || name.length > MAX_LENGTH) {
    return de.username.length
  }
  if (!/^[a-z0-9._]+$/.test(name)) {
    return de.username.characters
  }
  if (!USERNAME_PATTERN.test(name)) {
    return de.username.dots
  }
  return null
}

/** Nutzername mit @ davor, wie er in der App angezeigt wird */
export function atName(username: string): string {
  return `@${username}`
}

export type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'unknown'

/**
 * Prüft beim Tippen, ob ein Nutzername erlaubt und frei ist. Erst die Regeln im Browser, dann nach
 * einer kurzen Pause das Backend; ältere Antworten werden verworfen.
 *
 * @param username  eingegebener Name
 * @param own       eigener Name, der als frei gilt (im Profil)
 */
export function useUsernameCheck(username: Ref<string>, own: Ref<string | null> = ref(null)) {
  const client = useApiClient()
  const status = ref<UsernameStatus>('idle')
  const problem = ref<string | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  let latest = 0

  async function check(name: string, request: number): Promise<void> {
    try {
      const result = await userApi.checkUsername(client, name)
      if (request === latest) {
        status.value = result.available ? 'available' : 'taken'
      }
    } catch {
      // Ohne Antwort entscheidet das Backend beim Speichern
      if (request === latest) {
        status.value = 'unknown'
      }
    }
  }

  watch(
    username,
    (value) => {
      clearTimeout(timer)
      const request = ++latest
      const name = normalizeUsername(value)
      if (name === '') {
        status.value = 'idle'
        problem.value = null
        return
      }
      problem.value = usernameProblem(name)
      if (problem.value) {
        status.value = 'invalid'
        return
      }
      if (own.value !== null && name === own.value) {
        status.value = 'available'
        return
      }
      status.value = 'checking'
      timer = setTimeout(() => void check(name, request), CHECK_DELAY_MS)
    },
    { immediate: true },
  )

  return { status, problem }
}
