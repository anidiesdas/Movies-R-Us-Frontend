import axios from 'axios'
import { getResponse } from 'msw'

import { loadDemoData } from '@/mocks/demo'
import { handlers } from '@/mocks/handlers'

const IMAGE_HOST = 'https://image.tmdb.org/'

/** Farbton aus der Adresse, damit jeder Film immer dieselbe Farbe hat */
function hue(url: string): number {
  return Array.from(url).reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 7)
}

/** Gezeichneter Ersatz für Poster und Fotos; fremde Bilder lädt die Vorschau nicht */
export function placeholderImage(url: string): string {
  const [width, height] = url.includes('/w1280') ? [1280, 720] : [500, 750]
  const tone = hue(url)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${String(tone)} 55% 42%)"/>` +
    `<stop offset="1" stop-color="hsl(${String((tone + 50) % 360)} 60% 16%)"/></linearGradient></defs>` +
    `<rect width="100%" height="100%" fill="url(#g)"/>` +
    `<circle cx="72%" cy="28%" r="${String(width / 6)}" fill="hsl(${String((tone + 30) % 360)} 80% 72%)"/>` +
    `<path d="M0 ${String(height * 0.72)} L${String(width * 0.35)} ${String(height * 0.5)} L${String(width * 0.6)} ${String(height * 0.68)} L${String(width)} ${String(height * 0.42)} V${String(height)} H0Z" fill="hsl(${String(tone)} 60% 10%)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/** Ersetzt alle Bildadressen von TMDB in einer Antwort */
export function withLocalImages(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.startsWith(IMAGE_HOST) ? placeholderImage(value) : value
  }
  if (Array.isArray(value)) {
    return value.map(withLocalImages)
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, withLocalImages(inner)]),
    )
  }
  return value
}

async function answer(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await getResponse(handlers, new Request(input, init))
  if (!response) {
    return new Response(null, { status: 404 })
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    return response
  }
  return new Response(JSON.stringify(withLocalImages(await response.json())), {
    status: response.status,
    headers: { 'content-type': 'application/json' },
  })
}

/**
 * Ersetzt `src/mocks/browser.ts` in der Vorschau. Dort sind Service Worker und Netzwerk gesperrt,
 * deshalb beantworten die Mock-Handler die Anfragen direkt in der Seite.
 */
export const worker = {
  start(): Promise<void> {
    loadDemoData()
    window.fetch = answer
    axios.defaults.adapter = 'fetch'
    return Promise.resolve()
  },
}
