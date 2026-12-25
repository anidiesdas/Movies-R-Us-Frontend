import { describe, expect, it } from 'vitest'

import { de } from '@/i18n/de'

import { atName, normalizeUsername, usernameProblem } from '../useUsername'

describe('useUsername', () => {
  it('speichert wie das Backend: getrimmt und klein', () => {
    expect(normalizeUsername('  Ani.K_1 ')).toBe('ani.k_1')
  })

  it.each(['ani', 'ani.k', 'film_fan_2026', 'a_b', 'x'.repeat(30), 'ANI'])(
    'erlaubt „%s“',
    (name) => {
      expect(usernameProblem(name)).toBeNull()
    },
  )

  it.each([
    ['ab', de.username.length],
    ['x'.repeat(31), de.username.length],
    ['@ani', de.username.noAt],
    ['jürgen', de.username.characters],
    ['josé', de.username.characters],
    ['ani k', de.username.characters],
    ['ani!', de.username.characters],
    ['ani-k', de.username.characters],
    ['.ani', de.username.dots],
    ['ani.', de.username.dots],
    ['an..i', de.username.dots],
  ])('lehnt „%s“ ab', (name, message) => {
    expect(usernameProblem(name)).toBe(message)
  })

  it('zeigt Namen mit @', () => {
    expect(atName('ani')).toBe('@ani')
  })
})
