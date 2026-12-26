import { expect, type Page, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()
}

test('Eigenes Profil über das Profilmenü öffnen', async ({ page }) => {
  await signIn(page)

  await page.getByRole('button', { name: 'Profilmenü öffnen' }).click()
  await page.getByRole('menuitem', { name: 'Mein Profil ansehen' }).click()

  await expect(page.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()
  await expect(page.getByText('Studio Ghibli, Popcorn und Sonntagskino.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Letzte Aktivität' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Profil bearbeiten' })).toBeVisible()
})

test('Freundin über die Suche finden und auf ihrem Profil kommentieren', async ({ page }) => {
  await signIn(page)

  await page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' }).fill('@nora')
  await page.getByRole('link', { name: '@nora.films' }).click()

  await expect(page.getByRole('heading', { level: 1, name: '@nora.films' })).toBeVisible()
  await expect(page.getByText('Befreundet')).toBeVisible()
  await page.getByLabel('Kommentar schreiben').fill('Samstag Interstellar im IMAX?')
  await page.getByRole('button', { name: 'Kommentieren' }).click()

  await expect(page.getByText('Samstag Interstellar im IMAX?')).toBeVisible()
})
