import type { FilesMessage } from './protocol'

/** Gleichzeitige Anfragen, damit der Browser nicht alle Bilder auf einmal anfordert */
const PARALLEL = 24

async function load(file: string): Promise<Response> {
  const response = await fetch(`./${file}`)
  if (!response.ok) {
    throw new Error(`${file}: ${String(response.status)}`)
  }
  return response
}

/**
 * Lädt Skript, Styles und Bilder der Vorschau. Auf claude.ai darf der `<iframe>` ohne eigene
 * Herkunft keine Dateien der Seite laden (`Cross-Origin-Resource-Policy`), die Hülle schon.
 */
export async function loadPreview(): Promise<FilesMessage> {
  const [script, styles, names] = await Promise.all([
    load('assets/app.js').then((response) => response.text()),
    load('assets/app.css').then((response) => response.text()),
    load('assets/images.json').then((response) => response.json() as Promise<string[]>),
  ])
  const images: Record<string, Blob> = {}
  const queue = [...names]
  async function work(): Promise<void> {
    for (let name = queue.pop(); name !== undefined; name = queue.pop()) {
      images[name] = await (await load(name)).blob()
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, work))
  return { type: 'files', script, styles, images }
}
