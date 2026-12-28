import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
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

/** Letzter Commit aus `main`, der in diesem Stand steckt; ohne `origin/main` der aktuelle */
function mainCommit(): { commit: string; date: string } {
  const git = (...args: string[]) =>
    execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  let base = 'HEAD'
  try {
    base = git('merge-base', 'HEAD', 'origin/main')
  } catch {
    // z. B. in der CI, die nur einen Commit holt
  }
  const [commit = '', date = ''] = git('log', '-1', '--format=%h %cI', base).split(' ')
  return { commit, date }
}

// Vite übernimmt VITE_-Variablen aus der Umgebung in import.meta.env
process.env.VITE_USE_MOCKS = 'true'
// Eigene Adresse, weil die Vorschau je nach Umgebung keine eigene Herkunft hat
process.env.VITE_API_BASE_URL = 'https://mock.invalid/api'

/** Module bräuchten ohne eigene Herkunft eine Freigabe des Servers (CORS), klassische Skripte nicht */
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
 * Die Vorschau läuft in einem `<iframe>` ohne eigene Herkunft und darf auf claude.ai keine Dateien
 * laden. Statt Skript und Styles steht in `app.html` nur `receiver.js`; die Hülle lädt die Dateien
 * (`loader.ts`) und reicht sie hinein. `images.json` nennt ihr die Bilder.
 */
function filesFromShell(): Plugin {
  return {
    name: 'feedback-files-from-shell',
    enforce: 'post',
    transformIndexHtml: (html) =>
      html
        .replace(/\s*<link rel="stylesheet"[^>]*>/, '')
        .replace(
          /<script defer[^>]*><\/script>/,
          () => `<script>\n${readFileSync(path('./feedback/receiver.js'), 'utf8')}</script>`,
        ),
    generateBundle(_options, bundle) {
      const images = Object.keys(bundle).filter((name) => name.endsWith('.webp'))
      this.emitFile({
        type: 'asset',
        fileName: 'assets/images.json',
        source: JSON.stringify(images),
      })
    },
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
    define: { __FEEDBACK_BUILD__: JSON.stringify(mainCommit()) },
    plugins: [
      previewApp(),
      // Namen und Dateien der Komponenten bleiben im Build, damit Kommentare sie nennen können
      vue({ features: { prodDevtools: true } }),
      tailwindcss(),
      classicScript(),
      ...(shell ? [] : [filesFromShell()]),
    ],
    // Adressen der Bilder kennt erst `receiver.js`
    experimental: shell
      ? {}
      : {
          renderBuiltUrl: (name, { hostType }) =>
            hostType === 'js'
              ? { runtime: `window.feedbackImage(${JSON.stringify(name)})` }
              : { relative: true },
        },
    // Dieselbe Sperre wie auf claude.ai, damit sie im Test auffällt
    preview: { headers: { 'Cross-Origin-Resource-Policy': 'same-origin' } },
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
