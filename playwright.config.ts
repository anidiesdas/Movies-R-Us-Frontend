import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

/** Eigener Port, damit ein laufender `npm run dev` gegen das echte Backend nicht stört */
const E2E_PORT = 5174

/** Port aus `npm run feedback:preview` */
const FEEDBACK_PORT = 5175

/**
 * End-to-End-Tests am Desktop und am Smartphone (KONVENTIONEN.md, Abschnitt 8).
 * Die App läuft im Modus `e2e` (`.env.e2e`) mit den MSW-Mocks, also ohne Backend.
 * Siehe https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'html',
  use: {
    actionTimeout: 0,
    baseURL: `http://localhost:${String(E2E_PORT)}`,
    trace: 'on-first-retry',
    headless: true,
    // Die App wählt ihre Sprache nach dem Browser; die Tests prüfen die deutschen Texte
    locale: 'de-DE',
    // Optional: vorinstallierter Browser, z. B. in Cloud-Umgebungen
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : {},
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-pixel-7', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: `npx vite --mode e2e --port ${String(E2E_PORT)} --strictPort`,
      port: E2E_PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      // Feedback-Modus: gebaut, weil er nur als klassisches Skript läuft
      command: 'npm run feedback',
      port: FEEDBACK_PORT,
      reuseExistingServer: !process.env.CI,
    },
  ],
})
