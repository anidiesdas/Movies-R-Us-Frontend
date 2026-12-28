import { describe, expect, it } from 'vitest'

import { withLocalImages } from '../mock-server'

describe('withLocalImages', () => {
  it('ersetzt nur Bilder von TMDB, auch tief verschachtelt', () => {
    const url = 'https://image.tmdb.org/t/p/w500/a.jpg'
    const result = withLocalImages({ items: [{ posterUrl: url, title: 'A', year: null }] })
    expect(result).toEqual({
      items: [
        { posterUrl: expect.stringMatching(/^data:image\/svg\+xml,/), title: 'A', year: null },
      ],
    })
    expect(withLocalImages(url)).toBe(withLocalImages(url))
    expect(withLocalImages('https://example.org/a.jpg')).toBe('https://example.org/a.jpg')
  })
})
