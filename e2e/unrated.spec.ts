import { expect, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

test('Gesehenen Film ohne Punkte später unter „Unbewertet“ bewerten', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!', { exact: true })).toBeVisible()

  // Die Mocks halten ihre Daten nur bis zum Neuladen, deshalb ab hier nur Links in der App
  await page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' }).fill('Inter')
  await page
    .getByRole('link', { name: /Interstellar/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'Gesehen', exact: true }).click()
  await page.getByRole('button', { name: 'Als gesehen speichern' }).click()
  await expect(page.getByText('Gesehen am')).toBeVisible()

  await page.getByRole('link', { name: 'Mein Profil' }).filter({ visible: true }).first().click()
  await page.getByRole('tab', { name: /Unbewertet/ }).click()
  await expect(page.getByRole('group', { name: 'Interstellar bewerten' })).toBeVisible()
  // Pfeiltasten zeigen nur eine Vorschau, Enter bewertet
  const bar = page.getByRole('group', { name: 'Interstellar bewerten' })
  await bar.getByRole('button', { name: '5 von 10 Punkten' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(bar.getByRole('button', { name: '8 von 10 Punkten' })).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(page.locator('.xp-toast')).toContainText('+4 XP')
  await expect(page.getByText('Alles bewertet!')).toBeVisible()
  await page.getByRole('tab', { name: /Gesehen/ }).click()
  await expect(page.getByText('8 von 10 Punkten', { exact: true })).toBeVisible()
})
