import { expect, test } from '@playwright/test'

/** Zugang der Verwaltung und Beispielkonto aus src/mocks/data.ts; keine echten Passwörter */
const ADMIN_EMAIL = 'admin@example.org'
const ADMIN_PASSWORD = 'admin-nur-fuer-tests-123'
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

/** Kleinstes gültiges PNG (1 × 1 Pixel, durchsichtig) */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==',
  'base64',
)

test('Verwaltung: Bild hochladen, Teil verschieben, Bild erscheint im Avatar-Editor', async ({
  page,
}) => {
  await page.goto('/admin')
  // Ohne Anmeldung der Verwaltung geht es zu ihrem Login
  await expect(page).toHaveURL(/\/admin\/login$/)
  await page.getByLabel('E-Mail').fill(ADMIN_EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()

  await expect(page.getByRole('tab', { name: 'Meilensteine' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.locator('[data-key="FIRST_MOVIE"]')).toContainText('1 Film gesehen')

  await page.getByRole('tab', { name: 'Cosmetics' }).click()
  await page.getByLabel('Ebene').selectOption('HAIR_FRONT')
  // Ein hochgeladenes Bild ersetzt das Bild der App
  const shaggy = page.locator('[data-key="hair_shaggy_brown"]')
  await shaggy.getByLabel('Bild für Strubbelig braun hochladen').setInputFiles({
    name: 'strubbelig.png',
    mimeType: 'image/png',
    buffer: PNG,
  })
  await expect(shaggy.getByRole('img', { name: 'Vorschau: Strubbelig braun' })).toBeVisible()
  await shaggy.getByRole('button', { name: 'Strubbelig braun nach oben' }).click()
  await expect(page.locator('.admin-list__item').first()).toHaveAttribute(
    'data-key',
    'hair_shaggy_brown',
  )

  // Ohne Neuladen weiter, damit die Mocks den Stand behalten
  await page.getByRole('link', { name: 'Zur App' }).click()
  await page.getByRole('link', { name: 'Anmelden' }).first().click()
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()

  await page.getByRole('button', { name: 'Profilmenü öffnen' }).click()
  await page.getByRole('menuitem', { name: 'Avatar ändern' }).click()
  await page.locator('label[for="avatar-category-HAIR_FRONT"]').click()
  await page.locator('label[for="avatar-part-hair_shaggy_brown"]').click()
  await expect(page.locator('.avatar-view__figure [data-layer="HAIR_FRONT"]')).toHaveAttribute(
    'href',
    /^data:image\/png;base64,/,
  )
})
