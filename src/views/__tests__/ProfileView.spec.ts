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

  it('speichert die Bio getrimmt und zählt die Zeichen', async () => {
    const { wrapper } = await openProfile()
    const bio = wrapper.get('textarea')

    expect((bio.element as HTMLTextAreaElement).value).toBe(
      'Studio Ghibli, Popcorn und Sonntagskino.',
    )
    await bio.setValue('  Horror im Herbst.  ')
    expect(wrapper.text()).toContain(de.profile.bioHint(17))
    await wrapper.findAll('form')[0]?.trigger('submit')
    await settle()

    expect(db.accounts[0]?.user.bio).toBe('Horror im Herbst.')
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
        country: 'DE',
        streamingServices: [],
        bio: '',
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

  it('zeigt Registrierung mit Datum, Uhrzeit und Dauer', async () => {
    const { wrapper } = await openProfile()

    const time = wrapper.get('time')
    expect(time.attributes('datetime')).toBe('2026-10-01T10:00:00Z')
    expect(time.text()).toMatch(/Dabei seit 01\.10\.2026 um \d{2}:\d{2} Uhr/)
    expect(wrapper.text()).toMatch(/Seit (heute|1 Tag|\d+ Tagen) dabei/)
    wrapper.unmount()
  })
})
