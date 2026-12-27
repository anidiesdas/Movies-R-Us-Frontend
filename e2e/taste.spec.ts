import { expect, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

test('Geschmacksprofil über das Profilmenü öffnen und durchklicken', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()

  await page.getByRole('button', { name: 'Profilmenü öffnen' }).click()
  await page.getByRole('menuitem', { name: 'Dein Geschmack' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Dein Geschmack' })).toBeVisible()
  await expect(page.locator('main mark').first()).toHaveText('Familie')

  await page.getByRole('link', { name: 'Weiter: Genres' }).click()
  await expect(page).toHaveURL(/chapter=genres/)
  // Erst wenn das Kapitel hereingeschoben ist, steht die Waage still
  await expect(page.getByRole('heading', { name: 'Deine Genre-Waage' })).toBeVisible()
  await page.getByRole('button', { name: /^Drama/ }).click()
  await expect(page.locator('main [aria-live="polite"]', { hasText: 'Drama' })).toBeVisible()

  await page.getByRole('tab', { name: /Jahrzehnte/ }).click()
  await expect(
    page.getByRole('slider', { name: 'Zeitreise durch die Jahrzehnte' }),
  ).toHaveAttribute('aria-valuetext', '2000er')
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/chapter=keywords/)
  await expect(page.getByRole('button', { name: /^witch/ })).toBeVisible()

  await page.getByRole('tab', { name: /Menschen/ }).click()
  await page.getByRole('button', { name: /Nach Hayao Miyazaki suchen/ }).click()
  await expect(page).toHaveURL(/\/$/)
  // Die Startseite sucht die Person gleich im Reiter „Personen“
  await expect(page.getByRole('searchbox').first()).toHaveValue('Hayao Miyazaki')
  await expect(page.getByRole('tab', { name: /Personen/ })).toHaveAttribute('aria-selected', 'true')
})
