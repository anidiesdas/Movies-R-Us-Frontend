import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { MOCK_PASSWORD } from '@/mocks/data'
import { createHarness, db, settle, until, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openProfile() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, '/profile')
  return { harness, wrapper }
}

function buttonByText(wrapper: Awaited<ReturnType<typeof openProfile>>['wrapper'], text: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text().includes(text))
  if (!button) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return button
}

describe('ProfileView', () => {
  it('speichert Anzeigename, Land und Streamingdienste', async () => {
    const { wrapper } = await openProfile()

    await wrapper.get('input[autocomplete="nickname"]').setValue('Ani K.')
    await wrapper.get('select').setValue('AT')
    await settle()
    await buttonByText(wrapper, 'Disney Plus').trigger('click')
    await wrapper.findAll('form')[0]?.trigger('submit')
    await settle()

    expect(db.accounts[0]?.user).toMatchObject({
      displayName: 'Ani K.',
      country: 'AT',
      streamingServices: [8, 337],
    })
    expect(wrapper.text()).toContain(de.common.saved)
    wrapper.unmount()
  })

  it('zeigt Feldfehler beim Profil', async () => {
    const { wrapper } = await openProfile()

    await wrapper.get('input[autocomplete="nickname"]').setValue('A')
    await wrapper.findAll('form')[0]?.trigger('submit')
    await settle()

    expect(wrapper.text()).toContain('Der Anzeigename braucht 2 bis 30 Zeichen.')
    wrapper.unmount()
  })

  it('ändert das Passwort und meldet falsche Eingaben', async () => {
    const { wrapper } = await openProfile()
    const [current, next] = wrapper.findAll('input[type="password"]')

    await current?.setValue('falsch-falsch')
    await next?.setValue('noch-geheimer-1')
    await wrapper.findAll('form')[1]?.trigger('submit')
    await settle()
    expect(wrapper.text()).toContain('Das aktuelle Passwort stimmt nicht.')

    await current?.setValue(MOCK_PASSWORD)
    await wrapper.findAll('form')[1]?.trigger('submit')
    await settle()
    expect(wrapper.text()).toContain(de.profile.passwordChanged)
    wrapper.unmount()
  })

  it('löscht das Konto erst nach Bestätigung mit Passwort', async () => {
    const { harness, wrapper } = await openProfile()

    await buttonByText(wrapper, de.profile.deleteButton).trigger('click')
    await settle()
    const dialog = wrapper.get('dialog')
    expect(dialog.attributes('open')).toBeDefined()

    await dialog.get('input[type="password"]').setValue('falsch-falsch')
    await dialog.get('form').trigger('submit')
    await settle()
    expect(db.accounts).toHaveLength(1)
    expect(dialog.text()).toContain('Das Passwort stimmt nicht.')

    await dialog.get('input[type="password"]').setValue(MOCK_PASSWORD)
    await dialog.get('form').trigger('submit')
    await until(() => harness.router.currentRoute.value.name === 'register')

    expect(db.accounts).toHaveLength(0)
    expect(harness.router.currentRoute.value.name).toBe('register')
    wrapper.unmount()
  })

  it('bricht das Löschen ab und meldet ab', async () => {
    const { harness, wrapper } = await openProfile()

    await buttonByText(wrapper, de.profile.deleteButton).trigger('click')
    await buttonByText(wrapper, de.common.cancel).trigger('click')
    await settle()
    expect(wrapper.get('dialog').attributes('open')).toBeUndefined()

    await buttonByText(wrapper, de.profile.logoutAll).trigger('click')
    await until(() => harness.router.currentRoute.value.name === 'login')
    expect(harness.router.currentRoute.value.name).toBe('login')
    wrapper.unmount()
  })
})
