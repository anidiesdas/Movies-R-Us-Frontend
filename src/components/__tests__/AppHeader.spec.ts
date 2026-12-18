import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'

import { de } from '@/i18n/de'

import AppHeader from '../AppHeader.vue'

describe('AppHeader', () => {
  it('zeigt das Logo mit Alternativtext', () => {
    const wrapper = mount(AppHeader, {
      props: { userName: null },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    const logo = wrapper.get('img')

    expect(logo.attributes('alt')).toBe('Movies "R" Us mit dem Wolf-Maskottchen')
  })

  it('zeigt Gästen Anmelden und Registrieren statt der Navigation', () => {
    const wrapper = mount(AppHeader, {
      props: { userName: null },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    expect(wrapper.text()).toContain(de.nav.login)
    expect(wrapper.text()).toContain(de.nav.register)
    expect(wrapper.text()).not.toContain(de.nav.groups)
  })

  it('zeigt Angemeldeten Navigation und Profil', () => {
    const wrapper = mount(AppHeader, {
      props: { userName: 'Ani' },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    expect(wrapper.text()).toContain(de.nav.groups)
    expect(wrapper.text()).not.toContain(de.nav.register)
  })

  it('legt keine Fläche hinter das Logo', () => {
    const wrapper = mount(AppHeader, {
      props: { userName: null },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    expect(wrapper.get('img').element.parentElement?.className).not.toContain('plate')
  })
})
