import { expect, test } from '@playwright/test'

test('Feedback-Modus: Element markieren, kommentieren und wiederfinden', async ({ page }) => {
  await page.goto('http://localhost:5175/')
  const app = page.frameLocator('iframe')
  const heading = app.getByRole('heading', { level: 1 })
  await expect(heading).toBeVisible()
  // Skript, Styles und Bilder kommen von der Hülle, weil claude.ai sie im Rahmen sperrt
  const logo = app.getByRole('banner').getByRole('img').first()
  await expect
    .poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Kommentieren' }).click()
  await heading.click()
  await page.getByLabel('Dein Kommentar').fill('Überschrift kleiner')
  await page.getByRole('button', { name: 'Speichern' }).click()

  const entry = page.getByRole('listitem').filter({ hasText: 'Überschrift kleiner' })
  await expect(entry).toBeVisible()
  await expect(app.locator('.feedback-overlay__pin')).toHaveText('1')

  // Von einer anderen Seite führt der Kommentar zurück zu seinem Element
  await page.getByRole('combobox').selectOption({ label: 'Gruppen' })
  await expect(heading).toHaveText('Meine Gruppen')
  await entry.getByRole('button').first().click()
  await expect(app.locator('.feedback-overlay__box--locked')).toBeVisible()
  await expect(page.getByRole('combobox')).toHaveValue('/')
})
