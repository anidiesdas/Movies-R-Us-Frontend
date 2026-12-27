import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

/**
 * Passt die App an die Vorschau an, ohne ihren Code zu ändern: Die Mock-Handler antworten ohne
 * Service Worker, und der Router merkt sich die Seite im Speicher statt in der Adresszeile.
 * Tailwind sucht nur im Ordner `feedback/` nach Klassen und Farben, deshalb nennt `@source` die App.
 */
function previewApp(): Plugin {
  const history = 'createWebHistory(import.meta.env.BASE_URL)'
  return {
    name: 'feedback-preview-app',
    enforce: 'pre',
    resolveId(source, importer) {
      return source === './mocks/browser' && importer?.endsWith('/src/main.ts')
        ? path('./feedback/mock-server.ts')
        : null
    },
    transform(code, id) {
      if (id.endsWith('/src/styles/main.css')) {
        return `${code}\n@source '..';\n`
      }
      if (!id.endsWith('/src/router/index.ts')) {
        return null
      }
      if (!code.includes(history)) {
        this.error('Feedback-Modus: createWebHistory im Router nicht gefunden')
      }
      return code
        .replace(history, 'createMemoryHistory()')
        .replace('createWebHistory,', 'createMemoryHistory,')
    },
  }
}

// Vite übernimmt VITE_-Variablen aus der Umgebung in import.meta.env
process.env.VITE_USE_MOCKS = 'true'
// Eigene Adresse, weil die Vorschau je nach Umgebung keine eigene Herkunft hat
process.env.VITE_API_BASE_URL = 'https://mock.invalid/api'

/**
 * Die Vorschau läuft in einem `<iframe>` ohne eigene Herkunft. Module und Schriften bräuchten dort
 * eine Freigabe des Servers (CORS), ein klassisches Skript nicht.
 */
function classicScript(): Plugin {
  return {
    name: 'feedback-classic-script',
    enforce: 'post',
    transformIndexHtml: (html) =>
      html
        .replaceAll('<script type="module" crossorigin', '<script defer')
        .replaceAll('<link rel="stylesheet" crossorigin', '<link rel="stylesheet"'),
  }
}

/**
 * Baut den Feedback-Modus (`feedback/`). `--mode shell` baut die Hülle mit den Kommentaren
 * (`index.html`), `--mode app` die Vorschau der App mit Beispieldaten (`app.html`).
 */
export default defineConfig(({ mode }) => {
  const shell = mode === 'shell'
  return {
    root: path('./feedback'),
    base: './',
    publicDir: false,
    plugins: [
      previewApp(),
      // Namen und Dateien der Komponenten bleiben im Build, damit Kommentare sie nennen können
      vue({ features: { prodDevtools: true } }),
      tailwindcss(),
      classicScript(),
    ],
    resolve: { alias: { '@': path('./src') } },
    build: {
      outDir: path('./dist-feedback'),
      emptyOutDir: shell,
      assetsInlineLimit: (file) => /\.woff2?$/.test(file),
      cssCodeSplit: false,
      modulePreload: false,
      chunkSizeWarningLimit: 4000,
      rolldownOptions: {
        // Vite ersetzt `import.meta` für klassische Skripte selbst; die Warnung hilft hier nicht
        checks: { emptyImportMeta: false },
        input: path(shell ? './feedback/index.html' : './feedback/app.html'),
        output: {
          format: 'iife',
          codeSplitting: false,
          // Feste Namen: Beim erneuten Veröffentlichen ersetzt jede Datei ihre alte Fassung
          entryFileNames: `assets/${mode}.js`,
          assetFileNames: (file) =>
            file.names.some((name) => name.endsWith('.css'))
              ? `assets/${mode}.css`
              : 'assets/[name][extname]',
        },
      },
    },
  }
})
