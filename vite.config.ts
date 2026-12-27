import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    plugins: [
      vue(),
      // Die Devtools-Leiste liegt unten mittig über der Tab-Leiste und fängt in E2E-Tests Klicks ab
      ...(mode === 'e2e' ? [] : [vueDevTools()]),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.png'],
        manifest: {
          name: 'Movies "R" Us',
          short_name: 'Movies R Us',
          description: 'Der soziale Film-Tracker für dich und deine Gruppen',
          lang: 'de',
          theme_color: 'rgb(15 80 194)',
          background_color: 'rgb(255 255 255)',
          display: 'standalone',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'http://localhost:8080',
          // Über den Proxy ist alles dieselbe Herkunft. Ohne Origin-Header greift die CORS-Prüfung
          // des Backends nicht, auch nicht für `--host` im WLAN, `vite preview` oder andere Ports.
          configure: (proxy) => {
            proxy.on('proxyReq', (request) => {
              request.removeHeader('origin')
            })
          },
        },
      },
    },
  }
})
