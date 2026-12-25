import { afterEach, describe, expect, it } from 'vitest'

import { setLocale } from '@/i18n'

import {
  countryName,
  dayToInput,
  daysSince,
  formatDate,
  formatDateTime,
  formatRuntime,
  initials,
  inputToDay,
  formatDay,
  toDay,
} from '../useFormat'

describe('useFormat', () => {
  it('nennt Länder auf Deutsch', () => {
    expect(countryName('DE')).toBe('Deutschland')
    expect(countryName('AT')).toBe('Österreich')
  })

  it('schreibt Datumsangaben als TT.MM.JJJJ', () => {
    expect(formatDate('2026-12-17T10:00:00Z')).toBe('17.12.2026')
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
    expect(formatDateTime('2026-12-17T10:05:00')).toBe('17.12.2026 um 10:05 Uhr')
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
    expect(formatDay('2026-01-01')).toBe('01.01.2026')
    expect(formatDay('2026-12-31')).toBe('31.12.2026')
  })
})

describe('useFormat auf Englisch', () => {
  afterEach(() => {
    setLocale('de')
  })

  it('schreibt Datum als DD/MM/YYYY und Laufzeit auf Englisch', () => {
    setLocale('en')

    expect(formatDay('2026-12-17')).toBe('17/12/2026')
    expect(formatDateTime('2026-12-17T10:05:00')).toBe('17/12/2026 at 10:05')
    expect(formatRuntime(169)).toBe('2 h 49 min')
    expect(countryName('DE')).toBe('Germany')
    expect(dayToInput('2026-03-04')).toBe('04/03/2026')
  })
})

describe('Datumseingabe', () => {
  it('liest Tage mit Punkt, Schrägstrich oder Bindestrich', () => {
    expect(inputToDay('01.12.2026')).toBe('2026-12-01')
    expect(inputToDay('1/12/2026')).toBe('2026-12-01')
    expect(inputToDay(' 1-12-2026 ')).toBe('2026-12-01')
    expect(dayToInput('2026-12-01')).toBe('01.12.2026')
    expect(dayToInput('')).toBe('')
  })

  it('lehnt unmögliche oder unvollständige Daten ab', () => {
    expect(inputToDay('31.02.2026')).toBeNull()
    expect(inputToDay('12.2026')).toBeNull()
    expect(inputToDay('01.13.2026')).toBeNull()
    expect(inputToDay('abc')).toBeNull()
  })
})
