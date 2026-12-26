import { expect, type Page, test } from '@playwright/test'

/**
 * Jede Seite in hell und dunkel, auf Deutsch und Englisch, am Handy (375 × 812), am Desktop
 * (1440 × 900) und am Fernseher (3840 × 2160): Überschrift sichtbar, kein seitlicher Überstand und
 * jedes Bedienelement mit zugänglichem Namen (UI/UX, docs/teststrategie.md).
 */

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

const VIEWPORTS = [
  { name: 'Handy', width: 375, height: 812 },
  { name: 'Desktop', width: 1440, height: 900 },
  { name: 'Fernseher', width: 3840, height: 2160 },
]

const PAGES = [
  '/',
  '/list',
  '/list?tab=WATCHLIST',
  '/movie/157336',
  '/groups',
  '/groups/3',
  '/users/ani',
  '/users/nora.films',
  '/progress',
  '/taste',
  '/avatar',
  '/profile',
  '/settings',
  '/settings/privacy',
]

/** Rollen, die einen Namen brauchen; in `ariaSnapshot()` stehen Namen in Anführungszeichen */
const NAMED_ROLES =
  'button|link|textbox|searchbox|combobox|checkbox|radio|slider|tab|menuitem|menuitemradio|switch|spinbutton|img|dialog|radiogroup|tablist|menu'
const UNNAMED = new RegExp(`^\\s*- (${NAMED_ROLES})(\\s*\\[[^\\]]*\\])*:?\\s*$`)

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()
}

/** Bedienelemente ohne Namen als Zeilen aus dem Barrierefreiheitsbaum */
async function unnamedControls(page: Page): Promise<string[]> {
  const snapshot = await page.locator('body').ariaSnapshot()
  return snapshot
    .split('\n')
    .filter((line) => UNNAMED.test(line))
    .map((line) => line.trim())
}

for (const theme of ['light', 'dark'] as const) {
  for (const language of ['de', 'en'] as const) {
    test(`Alle Seiten: Design ${theme}, Sprache ${language}`, async ({ page }) => {
      test.setTimeout(300_000)
      await signIn(page)
      // Die Wahl gilt nur auf dem Gerät; nach dem Neuladen meldet das Refresh-Token wieder an
      await page.evaluate(
        ([chosenTheme, chosenLanguage]) => {
          localStorage.setItem('moviesrus.theme', chosenTheme)
          localStorage.setItem('moviesrus.locale', chosenLanguage)
        },
        [theme, language] as const,
      )

      const overflows: { where: string; overflow: number }[] = []
      const problems: string[] = []
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        for (const path of PAGES) {
          await page.goto(path)
          await expect(page.locator('main h1').first(), `${viewport.name} ${path}`).toBeVisible({
            timeout: 20_000,
          })
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
          await expect(page.locator('html')).toHaveAttribute('lang', language)

          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          )
          overflows.push({ where: `${viewport.name} ${path}`, overflow })
          const unnamed = await unnamedControls(page)
          problems.push(...unnamed.map((line) => `${viewport.name} ${path}: ${line}`))
        }
      }

      expect(overflows.filter((entry) => entry.overflow !== 0)).toEqual([])
      expect(problems).toEqual([])
    })
  }
}

test('Anmeldung und Registrierung: Namen und kein Überstand in jedem Format', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    for (const path of ['/login', '/register', '/']) {
      await page.goto(path)
      await expect(page.locator('h1').first()).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, `${viewport.name} ${path}`).toBe(0)
      expect(await unnamedControls(page), `${viewport.name} ${path}`).toEqual([])
    }
  }
})

test('Verwaltung: Anmeldung und Reiter haben Namen und passen auf jedes Format', async ({
  page,
}) => {
  await page.goto('/admin/login')
  await expect(page.locator('h1').first()).toBeVisible()
  expect(await unnamedControls(page)).toEqual([])

  await page.getByLabel('E-Mail').fill('admin@example.org')
  await page.getByLabel('Passwort', { exact: true }).fill('admin-nur-fuer-tests-123')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByRole('tab', { name: 'Meilensteine' })).toBeVisible()

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    for (const tab of ['Meilensteine', 'Cosmetics']) {
      await page.getByRole('tab', { name: tab }).click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, `${viewport.name} ${tab}`).toBe(0)
    }
  }
  expect(await unnamedControls(page)).toEqual([])
})
