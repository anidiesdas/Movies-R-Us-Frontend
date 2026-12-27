// @vitest-environment node
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import { describe, expect, it } from 'vitest'

/** Liest eine Datei aus dem Wurzelverzeichnis des Repositorys (Vitest startet dort) */
function read(file: string): string {
  return readFileSync(resolve(process.cwd(), file), 'utf8')
}

const SNIPPET_PATH = '/etc/nginx/snippets/security-headers.conf'
const nginx = read('nginx.conf')
const headers = read('nginx-security-headers.conf')

/** Wert eines Headers aus `add_header Name "Wert" always;` */
function header(name: string): string | undefined {
  const match = new RegExp(`^add_header ${name} "([^"]+)" always;$`, 'm').exec(headers)
  return match?.[1]
}

/** Richtlinien der Content-Security-Policy als Map, z. B. `img-src` → Quellen */
function cspDirectives(): Map<string, string[]> {
  const policy = header('Content-Security-Policy') ?? ''
  return new Map(
    policy.split(';').map((part) => {
      const [directive = '', ...sources] = part.trim().split(/\s+/)
      return [directive, sources]
    }),
  )
}

describe('nginx-Auslieferung', () => {
  it('setzt die Sicherheits-Header für alle Antworten, auch bei Fehlern', () => {
    expect(header('X-Content-Type-Options')).toBe('nosniff')
    expect(header('X-Frame-Options')).toBe('DENY')
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(header('Permissions-Policy')).toContain('camera=(self)')
    expect(header('Permissions-Policy')).toContain('microphone=()')
    expect(header('Content-Security-Policy')).toBeDefined()
    expect(header('Strict-Transport-Security')).toBe('max-age=31536000; includeSubDomains')
  })

  it('verrät die nginx-Version nicht', () => {
    expect(nginx).toMatch(/^ {2}server_tokens off;$/m)
  })

  it('erlaubt nur eigene Quellen, TMDB-Bilder und youtube-nocookie.com', () => {
    const csp = cspDirectives()

    expect(csp.get('default-src')).toEqual(["'self'"])
    expect(csp.get('connect-src')).toEqual(["'self'"])
    expect(csp.get('style-src')).toEqual(["'self'"])
    expect(csp.get('img-src')).toEqual(["'self'", 'data:', 'blob:', 'https://image.tmdb.org'])
    expect(csp.get('frame-src')).toEqual(['https://www.youtube-nocookie.com'])
    expect(csp.get('frame-ancestors')).toEqual(["'none'"])
    expect(csp.get('object-src')).toEqual(["'none'"])
    expect(csp.get('base-uri')).toEqual(["'self'"])
    expect([...csp.values()].flat()).not.toContain("'unsafe-inline'")
    expect([...csp.values()].flat()).not.toContain("'unsafe-eval'")
  })

  it('erlaubt das Theme-Skript aus index.html genau über seinen Hash', () => {
    const inlineScripts = [...read('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)]
    const hashes = inlineScripts.map(
      ([, content = '']) => `'sha256-${createHash('sha256').update(content).digest('base64')}'`,
    )
    const allowed = (cspDirectives().get('script-src') ?? []).filter((source) =>
      source.startsWith("'sha256-"),
    )

    expect(inlineScripts).toHaveLength(1)
    expect(allowed).toEqual(hashes)
  })

  it('bindet die Header in jedem location-Block mit eigenem add_header erneut ein', () => {
    // Ein add_header in einem location-Block ersetzt alle Header des server-Blocks
    const blocks = nginx.split(/\n\s*location /).slice(1)
    const withOwnHeaders = blocks.filter((block) => block.includes('add_header'))

    expect(nginx).toMatch(new RegExp(`^ {2}include ${SNIPPET_PATH};$`, 'm'))
    expect(withOwnHeaders.length).toBeGreaterThan(0)
    for (const block of withOwnHeaders) {
      expect(block).toContain(`include ${SNIPPET_PATH};`)
    }
  })

  it('kopiert die Header-Datei ins Image an die eingebundene Stelle', () => {
    expect(read('Dockerfile')).toContain(`COPY nginx-security-headers.conf ${SNIPPET_PATH}`)
  })
})
