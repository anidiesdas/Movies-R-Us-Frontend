import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'

import { useMediaQuery } from '../useMediaQuery'

describe('useMediaQuery', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('folgt der Media Query und hört am Ende nicht mehr zu', () => {
    const listeners = new Set<() => void>()
    const list = {
      matches: true,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    }
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => list),
    )
    const scope = effectScope()
    const wide = scope.run(() => useMediaQuery('(width >= 64rem)'))
    expect(wide?.value).toBe(true)

    list.matches = false
    listeners.forEach((listener) => {
      listener()
    })
    expect(wide?.value).toBe(false)

    scope.stop()
    expect(listeners.size).toBe(0)
  })

  it('trifft ohne matchMedia nie zu', () => {
    vi.stubGlobal('matchMedia', undefined)
    expect(useMediaQuery('(width >= 64rem)').value).toBe(false)
  })
})
