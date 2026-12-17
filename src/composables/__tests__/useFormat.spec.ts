import { describe, expect, it } from 'vitest'

import { countryName, formatDate, formatRuntime, initials } from '../useFormat'

describe('useFormat', () => {
  it('nennt Länder auf Deutsch', () => {
    expect(countryName('DE')).toBe('Deutschland')
    expect(countryName('AT')).toBe('Österreich')
  })

  it('schreibt Datumsangaben lang aus', () => {
    expect(formatDate('2026-12-17T10:00:00Z')).toBe('17. Dezember 2026')
  })

  it('zeigt Laufzeiten in Stunden und Minuten', () => {
    expect(formatRuntime(45)).toBe('45 Min.')
    expect(formatRuntime(120)).toBe('2 Std.')
    expect(formatRuntime(169)).toBe('2 Std. 49 Min.')
  })

  it('bildet höchstens zwei Initialen', () => {
    expect(initials('Ani')).toBe('A')
    expect(initials('  ani kira  ')).toBe('AK')
    expect(initials('Anna Maria Muster')).toBe('AM')
  })
})
