import { describe, expect, it } from 'vitest'

import { useBrokenImages } from '../useBrokenImages'

describe('useBrokenImages', () => {
  it('merkt sich fehlgeschlagene Bilder', () => {
    const images = useBrokenImages()

    expect(images.isBroken('https://bilder.example/a.jpg')).toBe(false)
    images.markBroken('https://bilder.example/a.jpg')

    expect(images.isBroken('https://bilder.example/a.jpg')).toBe(true)
    expect(images.isBroken('https://bilder.example/b.jpg')).toBe(false)
  })

  it('behandelt fehlende Adressen wie kaputte Bilder', () => {
    const images = useBrokenImages()

    images.markBroken(null)

    expect(images.isBroken(null)).toBe(true)
    expect(images.isBroken('')).toBe(true)
  })
})
