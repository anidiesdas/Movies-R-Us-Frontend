import { effectScope } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useDebouncedRef } from '../useDebouncedRef'

afterEach(() => {
  vi.useRealTimers()
})

describe('useDebouncedRef', () => {
  it('übernimmt erst den letzten Wert nach der Pause', () => {
    vi.useFakeTimers()
    const scope = effectScope()
    const value = scope.run(() => useDebouncedRef('', 300))

    if (!value) {
      throw new Error('Scope lieferte keinen Wert')
    }
    value.value = 'in'
    value.value = 'inter'
    expect(value.value).toBe('')

    vi.advanceTimersByTime(300)
    expect(value.value).toBe('inter')
    scope.stop()
  })
})
