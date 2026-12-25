import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'

import { de } from '@/i18n/de'

import AppTabBar from '../AppTabBar.vue'

const USER = { userName: 'Ani', email: 'ani@example.org' }

describe('AppTabBar', () => {
  it('zeigt die drei Bereiche als Symbole mit zugänglichem Namen', () => {
    const wrapper = mount(AppTabBar, {
      props: USER,
      global: { stubs: { RouterLink: RouterLinkStub, ProfileMenu: true } },
    })

    const labels = wrapper
      .findAllComponents(RouterLinkStub)
      .map((link) => link.attributes('aria-label'))

    expect(labels).toEqual([de.nav.home, de.nav.myMovies, de.nav.groups])
    expect(wrapper.text()).toBe('')
  })

  it('hat ganz rechts das Profilmenü, das sich nach oben öffnet', () => {
    const wrapper = mount(AppTabBar, {
      props: USER,
      global: { stubs: { RouterLink: RouterLinkStub, ProfileMenu: true } },
    })

    const menu = wrapper.get('profile-menu-stub')

    expect(menu.attributes('placement')).toBe('up')
    expect(menu.attributes('username')).toBe(USER.userName)
  })
})
