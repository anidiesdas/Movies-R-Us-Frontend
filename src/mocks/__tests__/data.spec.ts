import { describe, expect, it } from 'vitest'
import { db, resetMockDb } from '../data'

describe('Mock-Daten', () => {
  it('legt jedes Cosmetic nur einmal an', () => {
    resetMockDb()
    const keys = db.cosmetics.map((cosmetic) => cosmetic.key)

    expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toEqual([])
  })
})
