import { expect, test } from '@playwright/test'

test('Startseite zeigt Logo und Begrüßung', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByAltText('Movies "R" Us mit dem Wolf-Maskottchen')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Willkommen bei Movies "R" Us')
})
