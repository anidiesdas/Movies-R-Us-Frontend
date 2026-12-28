import type { FeedbackTarget } from './protocol'

/**
 * Feste Formate der Vorschau in CSS-Pixeln, wie Browser sie dort üblicherweise haben: der
 * 28-Zoll-Monitor mit 4K bei 150 % Skalierung, der Fernseher wie ein Browser im TV.
 */
export const DEVICES = {
  monitor24: { name: 'Monitor 24″', width: 1920, height: 1080 },
  monitor28: { name: 'Monitor 28″', width: 2560, height: 1440 },
  tv: { name: 'Fernseher', width: 1920, height: 1080 },
  iphone: { name: 'iPhone', width: 402, height: 874 },
} as const

export type Device = keyof typeof DEVICES

/** Schmaler gilt eine Ansicht als Handy */
const PHONE_MAX_WIDTH = 768

export function isDevice(value: unknown): value is Device {
  return typeof value === 'string' && value in DEVICES
}

/** Gerät, an dem kommentiert wurde; ältere Kommentare nennen nur die Breite */
export function deviceOf(target: FeedbackTarget): Device {
  if (isDevice(target.device)) {
    return target.device
  }
  return target.viewport.width < PHONE_MAX_WIDTH ? 'iphone' : 'monitor24'
}
