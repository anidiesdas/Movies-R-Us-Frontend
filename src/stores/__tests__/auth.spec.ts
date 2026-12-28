import { describe, expect, it } from 'vitest'

import { ApiError } from '@/api/errors'
import { MOCK_PASSWORD } from '@/mocks/data'
import { createHarness, db, MOCK_EMAIL, useMockServer } from '@/__tests__/harness'

import { REFRESH_TOKEN_KEY, useAuthStore } from '../auth'

useMockServer()

describe('Auth-Store', () => {
  it('registriert ein Konto und merkt sich die Sitzung', async () => {
    const { pinia } = createHarness()
    const auth = useAuthStore(pinia)

    await auth.register({
      email: 'neu@example.org',
      password: 'lang-genug-123',
      username: 'neu.ling',
      firstName: ' Neu ',
      lastName: 'Ling',
      birthDate: '2001-03-04',
    })

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.user?.username).toBe('neu.ling')
    expect(auth.user).toMatchObject({ firstName: 'Neu', lastName: 'Ling', birthDate: '2001-03-04' })
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).not.toBeNull()
  })

  it('meldet falsche Zugangsdaten als Fehler', async () => {
    const { pinia } = createHarness()
    const auth = useAuthStore(pinia)

    await expect(auth.login({ email: MOCK_EMAIL, password: 'falsch-falsch' })).rejects.toThrow(
      ApiError,
    )
    expect(auth.isAuthenticated).toBe(false)
  })

  it('stellt die Sitzung mit dem gespeicherten Refresh-Token wieder her', async () => {
    const first = createHarness()
    await first.signIn()

    const second = createHarness()
    const auth = useAuthStore(second.pinia)
    const [restored, again] = await Promise.all([auth.restore(), auth.restore()])

    expect(restored).toBe(true)
    expect(again).toBe(true)
    expect(auth.user?.email).toBe(MOCK_EMAIL)
  })

  it('verwirft ein ungültiges Refresh-Token', async () => {
    localStorage.setItem(REFRESH_TOKEN_KEY, 'mock-refresh-999')
    const { pinia } = createHarness()
    const auth = useAuthStore(pinia)

    expect(await auth.restore()).toBe(false)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('meldet ohne gespeichertes Token nicht an', async () => {
    const { pinia } = createHarness()

    expect(await useAuthStore(pinia).refresh()).toBe(false)
  })

  it('speichert das Profil', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.updateProfile({
      username: 'ani.k',
      country: 'AT',
      streamingServices: [8, 9],
      firstName: 'Ani',
      lastName: 'Kino',
      birthDate: '2002-05-17',
    })

    expect(auth.user?.country).toBe('AT')
    expect(auth.user?.streamingServices).toEqual([8, 9])
  })

  it('meldet nach dem Passwortwechsel mit dem neuen Passwort an', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.changePassword({ currentPassword: MOCK_PASSWORD, newPassword: 'noch-geheimer-1' })

    expect(auth.isAuthenticated).toBe(true)
    expect(db.accounts[0]?.password).toBe('noch-geheimer-1')
  })

  it('löscht das Konto und beendet die Sitzung', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.deleteAccount(MOCK_PASSWORD)

    expect(auth.isAuthenticated).toBe(false)
    expect(db.accounts.some((account) => account.user.id === 1)).toBe(false)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('meldet ab, auch wenn der Server nicht antwortet', async () => {
    const { pinia, signIn } = createHarness()
    await signIn()
    const auth = useAuthStore(pinia)

    await auth.logout(true)

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.refreshToken).toBeNull()
  })
})
