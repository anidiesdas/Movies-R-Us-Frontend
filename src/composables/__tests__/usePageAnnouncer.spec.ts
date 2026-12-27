/* eslint-disable vue/one-component-per-file -- kleine Testseiten für den Router */
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { createMemoryHistory, createRouter, RouterLink, RouterView } from 'vue-router'

import { de } from '@/i18n/de'

import { TITLE_WAIT_MS, usePageAnnouncer } from '../usePageAnnouncer'

/** Seite, deren Titel erst mit den Daten kommt */
const slowTitle = ref<string | null>(null)

const Home = defineComponent({
  setup: () => () =>
    h('div', [h('h1', 'Entdecken'), h(RouterLink, { to: '/list' }, () => 'Zu Meine Filme')]),
})
const List = defineComponent({ setup: () => () => h('h1', 'Meine Filme') })
const Slow = defineComponent({
  setup: () => () => (slowTitle.value === null ? h('p', '…') : h('h1', slowTitle.value)),
})
const Untitled = defineComponent({ setup: () => () => h('p', 'Ohne Titel') })

const Shell = defineComponent({
  setup() {
    const { message } = usePageAnnouncer()
    return () =>
      h('div', [
        h('nav', [h('a', { href: '#', class: 'nav-link' }, 'Gruppen')]),
        h('main', { id: 'main', tabindex: -1 }, [h(RouterView)]),
        h('p', { class: 'announcer', 'aria-live': 'polite' }, message.value),
      ])
  },
})

async function setUp() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Home },
      { path: '/list', component: List },
      { path: '/slow', component: Slow },
      { path: '/untitled', component: Untitled },
    ],
  })
  await router.push('/')
  const wrapper = mount(Shell, { global: { plugins: [router] }, attachTo: document.body })
  await vi.waitFor(() => {
    expect(wrapper.find('h1').exists()).toBe(true)
  })
  return { router, wrapper }
}

function announcement(wrapper: Awaited<ReturnType<typeof setUp>>['wrapper']): string {
  return wrapper.get('.announcer').text()
}

describe('usePageAnnouncer', () => {
  afterEach(() => {
    vi.useRealTimers()
    slowTitle.value = null
    document.body.innerHTML = ''
  })

  it('sagt beim ersten Laden nichts an', async () => {
    const { wrapper } = await setUp()

    expect(announcement(wrapper)).toBe('')
    wrapper.unmount()
  })

  it('sagt nach einem Seitenwechsel den Titel der neuen Seite an', async () => {
    const { router, wrapper } = await setUp()

    await router.push('/list')

    await vi.waitFor(() => {
      expect(announcement(wrapper)).toBe(de.app.pageAnnouncement('Meine Filme'))
    })
    wrapper.unmount()
  })

  it('setzt den Fokus auf main, wenn das fokussierte Element verschwindet', async () => {
    const { router, wrapper } = await setUp()
    const link = wrapper.get('main a').element as HTMLAnchorElement
    link.focus()
    expect(document.activeElement).toBe(link)

    await router.push('/list')

    await vi.waitFor(() => {
      expect(document.activeElement).toBe(wrapper.get('main').element)
    })
    wrapper.unmount()
  })

  it('lässt den Fokus in der Navigation, wenn es das Element noch gibt', async () => {
    const { router, wrapper } = await setUp()
    const navLink = wrapper.get('.nav-link').element as HTMLAnchorElement
    navLink.focus()

    await router.push('/list')
    await vi.waitFor(() => {
      expect(announcement(wrapper)).not.toBe('')
    })

    expect(document.activeElement).toBe(navLink)
    wrapper.unmount()
  })

  it('wartet auf einen Titel, der erst mit den Daten kommt', async () => {
    const { router, wrapper } = await setUp()

    await router.push('/slow')
    slowTitle.value = 'Interstellar'

    await vi.waitFor(() => {
      expect(announcement(wrapper)).toBe(de.app.pageAnnouncement('Interstellar'))
    })
    wrapper.unmount()
  })

  it('sagt ohne Titel nach kurzer Zeit „Neue Seite geöffnet“ an', async () => {
    const { router, wrapper } = await setUp()
    vi.useFakeTimers()

    await router.push('/untitled')
    await vi.advanceTimersByTimeAsync(TITLE_WAIT_MS + 50)

    expect(announcement(wrapper)).toBe(de.app.pageLoaded)
    wrapper.unmount()
  })
})
