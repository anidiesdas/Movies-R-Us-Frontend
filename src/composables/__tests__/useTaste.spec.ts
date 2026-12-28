import { describe, expect, it } from 'vitest'

import type { TasteItem } from '@/api/types'

import {
  decadeFrames,
  favourite,
  isTasteChapter,
  polar,
  radarScale,
  shuffled,
  strengthStep,
  strongest,
  tierOf,
} from '../useTaste'

function item(key: string, affinity: number): TasteItem {
  return { key, name: key, weight: affinity, affinity }
}

describe('useTaste', () => {
  it('erkennt nur bekannte Kapitel', () => {
    expect(isTasteChapter('genres')).toBe(true)
    expect(isTasteChapter('people')).toBe(true)
    expect(isTasteChapter('budget')).toBe(false)
    expect(isTasteChapter(undefined)).toBe(false)
  })

  it('stuft den Anteil von „liebst du“ bis „gar nicht dein Ding“ ein', () => {
    expect(tierOf(1)).toBe('love')
    expect(tierOf(0.66)).toBe('love')
    expect(tierOf(0.4)).toBe('like')
    expect(tierOf(0)).toBe('neutral')
    expect(tierOf(-0.19)).toBe('neutral')
    expect(tierOf(-0.4)).toBe('dislike')
    expect(tierOf(-0.9)).toBe('hate')
  })

  it('nimmt als Liebling nur ein Merkmal, das man mag', () => {
    expect(favourite([item('a', 1), item('b', -1)])?.key).toBe('a')
    expect(favourite([item('b', -1)])).toBeNull()
    expect(favourite([])).toBeNull()
  })

  it('füllt Lücken zwischen den Jahrzehnten mit leeren Bildern', () => {
    const frames = decadeFrames([item('2010', 1), item('1980', -0.5)])

    expect(frames.map((frame) => frame.decade)).toEqual([1980, 1990, 2000, 2010])
    expect(frames[1]?.item).toBeNull()
    expect(frames[0]?.affinity).toBe(-0.5)
    expect(decadeFrames([])).toEqual([])
  })

  it('legt Punkte im Uhrzeigersinn um den Kreis, den ersten oben', () => {
    expect(polar(0, 4, 10)).toEqual({ x: 0, y: -10 })
    expect(polar(1, 4, 10)).toEqual({ x: 10, y: 0 })
    expect(polar(2, 4, 10).y).toBe(10)
  })

  it('bildet den Anteil im Netz auf 0 bis 1 ab, neutral liegt in der Mitte', () => {
    expect(radarScale(-1)).toBe(0)
    expect(radarScale(0)).toBe(0.5)
    expect(radarScale(1)).toBe(1)
    expect(radarScale(3)).toBe(1)
  })

  it('teilt den Betrag des Anteils in Stufen', () => {
    expect(strengthStep(0)).toBe(1)
    expect(strengthStep(0.5)).toBe(3)
    expect(strengthStep(-1)).toBe(5)
    expect(strengthStep(0.9, 3)).toBe(3)
  })

  it('behält die stärksten Merkmale in der Reihenfolge des Backends', () => {
    const items = [item('a', 1), item('b', 0.1), item('c', -0.2), item('d', -0.9)]

    expect(strongest(items, 2).map((entry) => entry.key)).toEqual(['a', 'd'])
  })

  it('mischt ohne etwas zu verlieren', () => {
    const list = [1, 2, 3, 4]
    const result = shuffled(list, () => 0)

    expect(result).toEqual([2, 3, 4, 1])
    expect([...result].sort()).toEqual(list)
    expect(list).toEqual([1, 2, 3, 4])
  })
})
