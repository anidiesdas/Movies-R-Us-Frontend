import { expect, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

test('Gesehenen Film ohne Sterne später unter „Unbewertet“ bewerten', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()

  // Die Mocks halten ihre Daten nur bis zum Neuladen, deshalb ab hier nur Links in der App
  await page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' }).fill('Inter')
  await page
    .getByRole('link', { name: /Interstellar/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'Gesehen', exact: true }).click()
  await page.getByRole('button', { name: 'Als gesehen speichern' }).click()
  await expect(page.getByText('Gesehen am')).toBeVisible()

  await page.getByRole('link', { name: 'Meine Filme' }).first().click()
  await page.getByRole('tab', { name: /Unbewertet/ }).click()
  await expect(page.getByRole('group', { name: 'Interstellar bewerten' })).toBeVisible()
  await page.getByRole('button', { name: '4,0 von 5 Sternen' }).click()

  await expect(page.getByText('Alles bewertet!')).toBeVisible()
})
