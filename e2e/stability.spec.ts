import { expect, type Page, test } from '@playwright/test'

/**
 * Stabilität (docs/teststrategie.md): Fehlerantworten, Netzwerkabbrüche, Doppelklicks, gleichzeitige
 * Änderungen, Neuladen mitten im Ablauf und abgelaufene Sitzungen. Die Fehler legt
 * `e2e/support/msw-control.js` vor die Mocks, die App bleibt sonst unverändert.
 */

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

const SEARCH = 'Filme, Personen und Nutzer suchen'

interface FailRule {
  method: 'get' | 'post' | 'put' | 'delete'
  /** MSW-Pfad, z. B. `*\/api/me/entries` */
  path: string
  status: number | 'network'
  message?: string
  times?: number
}

interface MockControl {
  fail: (rule: FailRule) => void
  heal: () => void
}

/** Lädt die Steuerung der Mocks über den Vite-Server in die Seite */
const CONTROL_URL = '/e2e/support/msw-control.js'

async function fail(page: Page, rule: FailRule): Promise<void> {
  await page.evaluate(
    async ([url, value]) => {
      const control = (await import(/* @vite-ignore */ url)) as MockControl
      control.fail(value)
    },
    [CONTROL_URL, rule] as const,
  )
}

async function heal(page: Page): Promise<void> {
  await page.evaluate(async (url) => {
    const control = (await import(/* @vite-ignore */ url)) as MockControl
    control.heal()
  }, CONTROL_URL)
}

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()
}

/** Öffnet einen Film über die Suche; die Mocks halten ihre Daten nur bis zum Neuladen */
async function openMovie(page: Page, query: string, title: RegExp): Promise<void> {
  await page.getByRole('searchbox', { name: SEARCH }).fill(query)
  await page.getByRole('link', { name: title }).first().click()
}

const myMovies = (page: Page) =>
  page.getByRole('link', { name: 'Meine Filme' }).filter({ visible: true })

test('Meine Filme: bei 503 eine Meldung mit „Nochmal versuchen“, danach die Liste', async ({
  page,
}) => {
  await signIn(page)
  await fail(page, {
    method: 'get',
    path: '*/api/me/entries',
    status: 503,
    message: 'Der Dienst ist kurz nicht erreichbar.',
  })

  await myMovies(page).click()
  await expect(page.getByRole('alert')).toContainText('Der Dienst ist kurz nicht erreichbar.')

  await heal(page)
  await page.getByRole('button', { name: 'Nochmal versuchen' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Chihiros Reise ins Zauberland' })).toBeVisible()
})

test('Startseite: Listen ohne Netz zeigen „Nochmal versuchen“ statt einer leeren Seite', async ({
  page,
}) => {
  // Die Startseite lädt ihre Listen erst nach der Anmeldung; der Fehler steht schon davor
  await page.goto('/login')
  await fail(page, { method: 'get', path: '*/api/movies/lists/:list', status: 'network' })
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()

  await expect(page.getByText('Hallo, @ani!')).toBeVisible()
  const retry = page.getByRole('button', { name: 'Nochmal versuchen' }).first()
  await expect(retry).toBeVisible()

  await heal(page)
  await retry.click()
  await expect(page.getByRole('link', { name: /Interstellar/ }).first()).toBeVisible()
})

test('Profilseite: Netzwerkfehler mit „Nochmal versuchen“', async ({ page }) => {
  await signIn(page)
  await fail(page, { method: 'get', path: '*/api/users/nora.films/profile', status: 'network' })
  await page.getByRole('searchbox', { name: SEARCH }).fill('nora')
  await page.getByRole('link', { name: /@nora\.films/ }).click()

  await expect(page.getByText('Der Server ist gerade nicht erreichbar.')).toBeVisible()
  await heal(page)
  await page.getByRole('button', { name: 'Nochmal versuchen' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '@nora.films' })).toBeVisible()
})

// Fehler: Die Filmdetails zeigen bei 500 nur die Meldung ohne „Nochmal versuchen“; nur Neuladen
// hilft (gleicher Befund im Unit-Test MovieDetailView.spec.ts). `test.fail` erwartet das Scheitern;
// sobald der Fehler behoben ist, wird der Test rot und `.fail` kann weg.
test.fail('Filmdetails: bei 500 eine Meldung mit „Nochmal versuchen“', async ({ page }) => {
  await signIn(page)
  await fail(page, { method: 'get', path: '*/api/movies/157336', status: 500, message: 'Kaputt.' })
  await openMovie(page, 'inter', /Interstellar/)
  await expect(page.getByRole('alert')).toContainText('Kaputt.')

  await heal(page)
  await page.getByRole('button', { name: 'Nochmal versuchen' }).click({ timeout: 3000 })
  await expect(page.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeVisible()
})

test('Doppelklick auf „Auf die Watchlist“ speichert nur einmal', async ({ page }) => {
  await signIn(page)
  await openMovie(page, 'inter', /Interstellar/)
  await expect(page.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeVisible()

  await page.getByRole('button', { name: 'Auf die Watchlist' }).dblclick()

  await expect(page.getByText('Auf deiner Watchlist')).toBeVisible()
  await expect(page.getByText('Schon in deiner Liste.')).toHaveCount(0)
  await myMovies(page).click()
  await page.getByRole('tab', { name: /Watchlist/ }).click()
  await expect(page.getByRole('link', { name: 'Interstellar' })).toHaveCount(1)
})

test('Gleichzeitige Änderung auf einem anderen Gerät (409): Hinweis und neu geladen', async ({
  page,
}) => {
  await signIn(page)
  await openMovie(page, 'chihiro', /Chihiros Reise/)
  await page.getByRole('button', { name: 'Bearbeiten' }).click()
  await fail(page, {
    method: 'put',
    path: '*/api/me/entries/:id',
    status: 409,
    message: 'Der Eintrag wurde inzwischen geändert.',
    times: 1,
  })

  await page.getByRole('textbox', { name: 'Tags', exact: true }).fill('dieses-geraet')
  await page.getByRole('button', { name: 'Änderungen speichern' }).click()

  await expect(page.getByText(/inzwischen geändert\. Wir haben ihn neu geladen/)).toBeVisible()
})

test('Neuladen mitten im Ablauf behält Anmeldung, Seite und Reiter', async ({ page }) => {
  await signIn(page)
  await page.goto('/list?tab=WATCHLIST')
  await expect(page.getByRole('tab', { name: /Watchlist/, selected: true })).toBeVisible()

  await page.reload()

  await expect(page).toHaveURL(/\/list\?tab=WATCHLIST/)
  await expect(page.getByRole('tab', { name: /Watchlist/, selected: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Profilmenü öffnen' }).first()).toBeAttached()

  // Halb ausgefülltes Formular: nach dem Neuladen ist die Seite wieder bedienbar
  await page.goto('/movie/157336')
  await page.getByRole('button', { name: 'Gesehen', exact: true }).click()
  await page.getByLabel('Wann hast du ihn gesehen?').fill('01.12.')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Auf die Watchlist' })).toBeEnabled()
})

test('Abgelaufene Sitzung führt mit Hinweis zur Anmeldung und danach zurück', async ({ page }) => {
  await signIn(page)
  await fail(page, { method: 'get', path: '*/api/me/entries', status: 401, message: 'Abgelaufen.' })
  await fail(page, { method: 'post', path: '*/api/auth/refresh', status: 401, message: 'Nein.' })

  await myMovies(page).click()

  await expect(page).toHaveURL(/\/login\?.*expired=1/)
  await expect(
    page.getByText('Deine Sitzung ist abgelaufen. Bitte melde dich neu an.'),
  ).toBeVisible()

  await heal(page)
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Meine Filme' })).toBeVisible()
})

test('Sehr lange Eingaben sprengen das Layout nicht', async ({ page }) => {
  await signIn(page)
  await page.getByRole('searchbox', { name: SEARCH }).fill('x'.repeat(300))
  await expect(page.getByRole('searchbox', { name: SEARCH })).toHaveValue('x'.repeat(300))

  await page.goto('/groups')
  await page
    .getByLabel('Name der Gruppe')
    .fill('Sehr-langer-Gruppenname-ohne-Leerzeichen-'.repeat(2))
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})
