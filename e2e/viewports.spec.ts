import { expect, type Page, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

/** Formate von der Smartwatch-Breite bis zum 4K-Fernseher, quer und hochkant */
const VIEWPORTS = [
  { name: 'schmales Handy', width: 280, height: 653 },
  { name: 'Handy quer', width: 844, height: 390 },
  { name: 'Tablet hochkant', width: 768, height: 1024 },
  { name: 'Laptop', width: 1366, height: 768 },
  { name: 'Ultrawide', width: 3440, height: 1440 },
  { name: '4K-Fernseher', width: 3840, height: 2160 },
  { name: 'Smartboard hochkant', width: 2160, height: 3840 },
]

const PAGES = [
  '/',
  '/list',
  '/users/ani',
  '/movie/129',
  '/groups',
  '/avatar',
  '/progress',
  '/profile',
]

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()
}

test.describe('Jedes Format', () => {
  test('keine Seite ist breiter als das Fenster, große Bildschirme vergrößern alles', async ({
    page,
  }) => {
    test.setTimeout(240_000)
    await signIn(page)

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      for (const path of PAGES) {
        await page.goto(path)
        await expect(page.locator('main h1').first()).toBeVisible({ timeout: 20_000 })
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow, `${viewport.name} ${path}`).toBe(0)
      }
    }

    // Bis 1600 × 900 bleibt die Grundgröße 16 px, am 4K-Fernseher ist sie doppelt so groß
    const rootSize = () =>
      page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
    await page.setViewportSize({ width: 1366, height: 768 })
    expect(await rootSize()).toBe(16)
    await page.setViewportSize({ width: 3840, height: 2160 })
    expect(await rootSize()).toBeCloseTo(32, 0)
  })
})
