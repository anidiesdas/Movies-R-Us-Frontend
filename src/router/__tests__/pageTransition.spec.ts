import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'

import { installPageTransitions, PAGE_UPDATE_TIMEOUT_MS } from '../pageTransition'

const Page = defineComponent({ render: () => null })

function createTestRouter(): Router {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Page },
      { path: '/list', component: Page },
      { path: '/groups', component: Page },
    ],
  })
}

/** Was der Browser während eines Übergangs sieht */
interface Seen {
  directionDuringUpdate: string | undefined
  pathBeforeUpdate: string
  pathAfterUpdate: string
}

interface FakeTransition {
  ready: Promise<void>
  updateCallbackDone: Promise<void>
  finished: Promise<void>
}

type Start = (update: () => Promise<void>) => FakeTransition

/** Nachgebaute View Transitions API: ruft den Rückruf auf und meldet `finished` danach */
function fakeViewTransitions(router: Router) {
  const seen: Seen[] = []
  const start = vi.fn<Start>((update) => {
    const entry: Seen = {
      directionDuringUpdate: undefined,
      pathBeforeUpdate: router.currentRoute.value.path,
      pathAfterUpdate: '',
    }
    seen.push(entry)
    const updateCallbackDone = Promise.resolve().then(async () => {
      entry.directionDuringUpdate = document.documentElement.dataset.pageTransition
      await update()
      entry.pathAfterUpdate = router.currentRoute.value.path
    })
    return {
      ready: Promise.resolve(),
      updateCallbackDone,
      finished: updateCallbackDone.then(() => undefined),
    }
  })
  Reflect.set(document, 'startViewTransition', start)
  return { start, seen }
}

describe('installPageTransitions', () => {
  beforeEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
  })

  afterEach(() => {
    vi.useRealTimers()
    Reflect.deleteProperty(document, 'startViewTransition')
    Reflect.deleteProperty(document.documentElement.dataset, 'pageTransition')
  })

  it('wechselt ohne View Transitions API die Seite wie bisher', async () => {
    const router = createTestRouter()
    installPageTransitions(router)
    await router.push('/')

    await router.push('/list')

    expect(router.currentRoute.value.path).toBe('/list')
    expect(document.documentElement.dataset.pageTransition).toBeUndefined()
  })

  it('startet beim ersten Laden keinen Übergang', async () => {
    const router = createTestRouter()
    const { start } = fakeViewTransitions(router)
    installPageTransitions(router)

    await router.push('/')

    expect(start).not.toHaveBeenCalled()
  })

  it('wechselt die Seite im Rückruf des Übergangs und meldet erst danach fertig', async () => {
    const router = createTestRouter()
    const { start, seen } = fakeViewTransitions(router)
    installPageTransitions(router)
    await router.push('/')

    await router.push('/list')
    await flushPromises()

    expect(start).toHaveBeenCalledOnce()
    expect(seen[0]).toEqual({
      directionDuringUpdate: 'push',
      pathBeforeUpdate: '/',
      pathAfterUpdate: '/list',
    })
    // Nach dem Übergang bekommt `main` keinen Namen mehr
    expect(document.documentElement.dataset.pageTransition).toBeUndefined()
  })

  it('startet keinen Übergang, wenn sich nur die Query ändert', async () => {
    const router = createTestRouter()
    const { start } = fakeViewTransitions(router)
    installPageTransitions(router)
    await router.push('/')

    await router.push('/?q=inter')

    expect(start).not.toHaveBeenCalled()
  })

  it('kennt die Richtung von Zurück und Vor im Verlauf', async () => {
    const router = createTestRouter()
    const { seen } = fakeViewTransitions(router)
    installPageTransitions(router)
    await router.push('/')
    await router.push('/list')
    await flushPromises()

    router.back()
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/')
    })
    await flushPromises()
    router.forward()
    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/list')
    })
    await flushPromises()
    await router.push('/groups')
    await flushPromises()

    expect(seen.map((entry) => entry.directionDuringUpdate)).toEqual([
      'push',
      'back',
      'forward',
      'push',
    ])
  })

  it('wechselt die Seite auch, wenn der Browser den Übergang verweigert', async () => {
    const router = createTestRouter()
    Reflect.set(document, 'startViewTransition', () => {
      throw new DOMException('Dokument ist verborgen', 'InvalidStateError')
    })
    installPageTransitions(router)
    await router.push('/')

    await router.push('/list')

    expect(router.currentRoute.value.path).toBe('/list')
    expect(document.documentElement.dataset.pageTransition).toBeUndefined()
  })

  it('hält die Navigation nicht auf, wenn der Rückruf nie kommt', async () => {
    const router = createTestRouter()
    Reflect.set(document, 'startViewTransition', () => ({
      ready: Promise.reject(new DOMException('übersprungen', 'AbortError')),
      updateCallbackDone: new Promise(() => undefined),
      finished: new Promise(() => undefined),
    }))
    installPageTransitions(router)
    await router.push('/')
    vi.useFakeTimers()

    const navigation = router.push('/list')
    await vi.advanceTimersByTimeAsync(PAGE_UPDATE_TIMEOUT_MS)
    await navigation

    expect(router.currentRoute.value.path).toBe('/list')
  })

  it('startet keinen Übergang in einem verborgenen Tab', async () => {
    const router = createTestRouter()
    const { start } = fakeViewTransitions(router)
    installPageTransitions(router)
    await router.push('/')
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')

    await router.push('/list')

    expect(start).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/list')
    visibility.mockRestore()
  })
})
