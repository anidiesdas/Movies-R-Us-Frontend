import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'
import { MOCK_PASSWORD } from '@/mocks/data'
import { createHarness, db, settle, until, useMockServer, visit } from '@/__tests__/harness'

import App from '../../App.vue'

useMockServer()

async function openPrivacy() {
  const harness = createHarness()
  await harness.signIn()
  const wrapper = harness.mount(App)
  await visit(harness.router, '/settings/privacy')
  return { harness, wrapper }
}

function buttonByText(wrapper: Awaited<ReturnType<typeof openPrivacy>>['wrapper'], text: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text().includes(text))
  if (!button) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return button
}

describe('PrivacyView', () => {
  it('erklärt, welche Daten gespeichert werden', async () => {
    const { wrapper } = await openPrivacy()

    expect(wrapper.get('.privacy-view__title').text()).toBe(de.privacy.title)
    expect(wrapper.text()).toContain(de.privacy.dataPoints[0])
    wrapper.unmount()
  })

  it('löscht das Konto erst nach Bestätigung mit Passwort', async () => {
    const { harness, wrapper } = await openPrivacy()

    await buttonByText(wrapper, de.profile.deleteButton).trigger('click')
    await settle()
    const dialog = wrapper.get('dialog')
    expect(dialog.attributes('open')).toBeDefined()

    await dialog.get('input[type="password"]').setValue('falsch-falsch')
    await dialog.get('form').trigger('submit')
    await settle()
    expect(db.accounts.some((account) => account.user.id === 1)).toBe(true)
    expect(dialog.text()).toContain('Das Passwort stimmt nicht.')

    await dialog.get('input[type="password"]').setValue(MOCK_PASSWORD)
    await dialog.get('form').trigger('submit')
    await until(() => harness.router.currentRoute.value.name === 'register')

    expect(db.accounts.some((account) => account.user.id === 1)).toBe(false)
    expect(db.entries.has(1)).toBe(false)
    wrapper.unmount()
  })

  it('bricht das Löschen ab und meldet auf allen Geräten ab', async () => {
    const { harness, wrapper } = await openPrivacy()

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
