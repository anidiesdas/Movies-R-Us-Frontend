import { describe, expect, it } from 'vitest'

import {
  countryName,
  daysSince,
  formatDate,
  formatDateTime,
  formatRuntime,
  initials,
  formatDay,
  toDay,
} from '../useFormat'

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

  it('schreibt Datum mit Uhrzeit aus', () => {
    expect(formatDateTime('2026-12-17T10:05:00')).toBe('17. Dezember 2026 um 10:05 Uhr')
  })

  it('zählt ganze Tage seit einem Zeitpunkt, nie negativ', () => {
    const now = new Date('2026-12-18T12:00:00Z')

    expect(daysSince('2026-10-01T10:00:00Z', now)).toBe(78)
    expect(daysSince('2026-12-18T11:00:00Z', now)).toBe(0)
    expect(daysSince('2026-12-19T11:00:00Z', now)).toBe(0)
  })

  it('erzeugt Kalendertage in der Zeitzone des Geräts', () => {
    expect(toDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })

  it('liest Kalendertage ohne Zeitzonen-Verschiebung', () => {
    expect(formatDay('2026-01-01')).toBe('1. Januar 2026')
    expect(formatDay('2026-12-31')).toBe('31. Dezember 2026')
  })
})
