import { effectScope, nextTick, ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { contrastRatio, readableText, type SwatchReader, usePosterColors } from '../usePosterColors'

describe('usePosterColors', () => {
  it('berechnet den Kontrast nach WCAG', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21)
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1)
  })

  it('wählt hellen Text auf dunklem und dunklen Text auf hellem Grund', () => {
    expect(readableText([20, 20, 40])).toBe('var(--color-on-primary)')
    expect(readableText([250, 230, 130])).toBe('var(--color-on-accent)')
  })

  it('liefert Hintergrund, Akzent und Textfarbe aus dem Poster', async () => {
    const reader = vi.fn<SwatchReader>(() =>
      Promise.resolve({ darkVibrant: [10, 20, 30], vibrant: [200, 100, 50] }),
    )
    const url = ref<string | null>('poster.jpg')
    const scope = effectScope()
    const palette = scope.run(() => usePosterColors(url, reader))
    await flushPromises()

    expect(palette?.value).toEqual({
      background: 'rgb(10 20 30)',
      accent: 'rgb(200 100 50)',
      text: 'var(--color-on-primary)',
    })

    url.value = null
    await nextTick()
    expect(palette?.value).toBeNull()
    scope.stop()
  })

  it('bleibt ohne Farben, wenn das Bild nicht lesbar ist', async () => {
    const reader = vi.fn<SwatchReader>(() => Promise.reject(new Error('CORS')))
    const scope = effectScope()
    const palette = scope.run(() => usePosterColors(ref('poster.jpg'), reader))
    await flushPromises()

    expect(palette?.value).toBeNull()
    scope.stop()
  })
})
