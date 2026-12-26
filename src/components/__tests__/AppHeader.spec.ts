import { describe, expect, it } from 'vitest'

import { createHarness, settle, useMockServer, visit } from '@/__tests__/harness'
import { de } from '@/i18n/de'
import { useSearchStore } from '@/stores/search'

import AppHeader from '../AppHeader.vue'

useMockServer()

function mountHeader(props: Record<string, unknown>) {
  const harness = createHarness()
  return { harness, wrapper: harness.mount(AppHeader, props) }
}

describe('AppHeader', () => {
  it('zeigt das Logo mit Alternativtext', () => {
    const { wrapper } = mountHeader({ userName: null })

    expect(wrapper.get('img').attributes('alt')).toBe('Movies "R" Us mit dem Wolf-Maskottchen')
    wrapper.unmount()
  })

  it('zeigt Gästen Anmelden, Registrieren und die Suche statt der Navigation', () => {
    const { wrapper } = mountHeader({ userName: null })

    expect(wrapper.text()).toContain(de.nav.login)
    expect(wrapper.text()).toContain(de.nav.register)
    expect(wrapper.text()).not.toContain(de.nav.groups)
    expect(wrapper.get('input[type="search"]').attributes('placeholder')).toBe(
      de.home.guestSearchPlaceholder,
    )
    wrapper.unmount()
  })

  it('zeigt Angemeldeten Bereiche, Suche und Profilmenü mit Nutzernamen', () => {
    const { wrapper } = mountHeader({ userName: 'ani', email: 'ani@example.org' })

    expect(wrapper.text()).toContain(de.nav.home)
    expect(wrapper.text()).toContain(de.nav.myMovies)
    expect(wrapper.text()).toContain(de.nav.groups)
    expect(wrapper.text()).not.toContain(de.nav.register)
    expect(wrapper.get('input[type="search"]').attributes('placeholder')).toBe(
      de.home.searchPlaceholder,
    )
    expect(wrapper.get('.profile-menu__trigger').text()).toContain('@ani')
    wrapper.unmount()
  })

  it('sucht wie bei Steam in der Kopfzeile und führt dafür zur Startseite', async () => {
    const { harness, wrapper } = mountHeader({ userName: null })
    await visit(harness.router, '/login')

    await wrapper.get('input[type="search"]').setValue('inter')
    await settle()

    expect(useSearchStore(harness.pinia).input).toBe('inter')
    expect(harness.router.currentRoute.value.name).toBe('home')
    wrapper.unmount()
  })

  it('legt keine Fläche hinter das Logo', () => {
    const { wrapper } = mountHeader({ userName: null })

    expect(wrapper.get('img').element.parentElement?.className).not.toContain('plate')
    wrapper.unmount()
  })
})
