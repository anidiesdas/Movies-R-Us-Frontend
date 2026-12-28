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
  await visit(harness.router, '/profile/edit')
  return { harness, wrapper }
}

function buttonByText(wrapper: Awaited<ReturnType<typeof openProfile>>['wrapper'], text: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text().includes(text))
  if (!button) {
    throw new Error(`Knopf „${text}“ fehlt`)
  }
  return button
}

describe('ProfileDetailsView', () => {
  it('speichert Nutzername, Land und Streamingdienste', async () => {
    const { wrapper } = await openProfile()

    await wrapper.get('input[autocomplete="username"]').setValue('Ani.K')
    await wrapper.get('select').setValue('AT')
    await settle()
    await buttonByText(wrapper, 'Disney Plus').trigger('click')
    await wrapper.findAll('form')[0]?.trigger('submit')
    await settle()

    expect(db.accounts[0]?.user).toMatchObject({
      username: 'ani.k',
      country: 'AT',
      streamingServices: [8, 337],
    })
    expect(wrapper.text()).toContain(de.common.saved)
    wrapper.unmount()
  })

  it('zeigt Regeln des Nutzernamens schon beim Tippen', async () => {
    const { wrapper } = await openProfile()
    const input = wrapper.get('input[autocomplete="username"]')

    await input.setValue('a')
    expect(wrapper.text()).toContain(de.username.length)
    await input.setValue('jürgen')
    expect(wrapper.text()).toContain(de.username.characters)
    await input.setValue('.ani')
    expect(wrapper.text()).toContain(de.username.dots)
    await input.setValue('@ani')
    expect(wrapper.text()).toContain(de.username.noAt)
    wrapper.unmount()
  })

  it('meldet einen vergebenen Nutzernamen, der eigene gilt als frei', async () => {
    db.accounts.push({
      user: {
        id: 2,
        email: 'mika@example.org',
        username: 'mika.k',
        firstName: null,
        lastName: null,
        birthDate: null,
        country: 'DE',
        streamingServices: [],
        createdAt: '2026-10-05T18:00:00Z',
      },
      password: MOCK_PASSWORD,
    })
    const { wrapper } = await openProfile()
    const input = wrapper.get('input[autocomplete="username"]')

    await input.setValue('ANI')
    await until(() => wrapper.text().includes(de.username.available))

    await input.setValue('Mika.K')
    await until(() => wrapper.text().includes(de.username.taken))

    await wrapper.findAll('form')[0]?.trigger('submit')
    await settle()
    expect(db.accounts[0]?.user.username).toBe('ani')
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

  it('zeigt die E-Mail nur zum Lesen und keine Abzeichen', async () => {
    const { wrapper } = await openProfile()

    expect(wrapper.get('.profile-view__readonly').text()).toBe('ani@example.org')
    expect(wrapper.find('input[type="email"]').exists()).toBe(false)
    expect(wrapper.find('.badge-grid').exists()).toBe(false)
    wrapper.unmount()
  })

  it('speichert Vor- und Nachname und Geburtsdatum', async () => {
    const { wrapper } = await openProfile()

    await wrapper.get('input[autocomplete="given-name"]').setValue('  Zoë ')
    await wrapper.get('input[autocomplete="family-name"]').setValue("O'Neill-Müller")
    await wrapper.get('input[autocomplete="bday"]').setValue('03.04.1999')
    await wrapper.findAll('form')[0]?.trigger('submit')
    await settle()

    expect(db.accounts[0]?.user).toMatchObject({
      firstName: 'Zoë',
      lastName: "O'Neill-Müller",
      birthDate: '1999-04-03',
    })
    wrapper.unmount()
  })

  it('meldet ein zu junges Geburtsdatum schon im Feld', async () => {
    const { wrapper } = await openProfile()
    const nextYear = new Date().getFullYear() - 10

    const input = wrapper.get('input[autocomplete="bday"]')
    await input.setValue(`01.01.${String(nextYear)}`)
    await input.trigger('blur')

    expect(wrapper.text()).toContain(de.auth.tooYoung(16))
    wrapper.unmount()
  })

  it('meldet Fehler des Servers am Feld', async () => {
    const { wrapper } = await openProfile()

    await wrapper.get('input[autocomplete="given-name"]').setValue('Ani2')
    await wrapper.findAll('form')[0]?.trigger('submit')
    await settle()

    expect(wrapper.text()).toContain('Der Name darf nur Buchstaben')
    expect(db.accounts[0]?.user.firstName).toBe('Ani')
    wrapper.unmount()
  })

  it('bittet ältere Konten, die Stammdaten nachzutragen', async () => {
    const account = db.accounts[0]
    if (account) {
      Object.assign(account.user, { firstName: null, lastName: null, birthDate: null })
    }
    const { wrapper } = await openProfile()

    expect(wrapper.text()).toContain(de.profile.namesMissing)
    wrapper.unmount()
  })
})
