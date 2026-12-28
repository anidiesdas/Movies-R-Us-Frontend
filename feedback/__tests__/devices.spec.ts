import { describe, expect, it } from 'vitest'

import { deviceOf } from '../devices'
import type { FeedbackTarget } from '../protocol'

const target = (width: number, device?: string) =>
  ({ viewport: { width, height: 800 }, device }) as FeedbackTarget

describe('deviceOf', () => {
  it('nimmt das gespeicherte Gerät, auch wenn zwei gleich breit sind', () => {
    expect(deviceOf(target(1920, 'tv'))).toBe('tv')
    expect(deviceOf(target(1920, 'monitor24'))).toBe('monitor24')
  })

  it('ordnet ältere Kommentare nach der Breite zu', () => {
    expect(deviceOf(target(390))).toBe('iphone')
    expect(deviceOf(target(1280, 'unbekannt'))).toBe('monitor24')
  })
})
