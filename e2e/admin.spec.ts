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

test('Verwaltung: Icon und Bild hochladen, Teil verschieben, Bild erscheint im Avatar-Editor', async ({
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
  await expect(page.locator('[data-key="FIRST_MOVIE"]')).toContainText(
    'Den ersten Film als gesehen eintragen',
  )

  // Das Icon eines Meilensteins austauschen; die Abzeichen-Seite zeigt es danach
  const popcorn = page.locator('[data-key="MOVIES_10"]')
  await expect(popcorn.locator('img')).toHaveAttribute('src', /movies-10/)
  await popcorn.getByLabel('Icon für Kleine Tüte Popcorn austauschen').setInputFiles({
    name: 'popcorn.png',
    mimeType: 'image/png',
    buffer: PNG,
  })
  await expect(popcorn.locator('img')).toHaveAttribute('src', /^data:image\/png;base64,/)

  // Eine neue Kategorie anlegen und den Meilenstein hineinverschieben
  await page.getByRole('tab', { name: 'Kategorien' }).click()
  await page.getByRole('button', { name: 'Neue Kategorie' }).click()
  await page.getByLabel('Name auf Deutsch').fill('Popcorn-Ecke')
  await page.getByLabel('Name auf Englisch').fill('Popcorn corner')
  await page.getByRole('button', { name: 'Anlegen' }).click()
  await expect(page.locator('[data-key="POPCORN_CORNER"]')).toContainText('0 Meilensteine')
  await page.getByRole('tab', { name: 'Meilensteine' }).click()
  await popcorn.getByRole('button', { name: 'Bearbeiten' }).click()
  await popcorn.getByLabel('Kategorie').selectOption('Popcorn-Ecke')
  await popcorn.getByRole('button', { name: 'Speichern' }).click()
  await expect(popcorn).toContainText('Abzeichen · Popcorn-Ecke')

  await page.getByRole('tab', { name: 'Cosmetics' }).click()
  await page.getByLabel('Ebene').selectOption('HAIR_FRONT')
  // Ein hochgeladenes Bild ersetzt das Bild der App
  const curls = page.locator('[data-key="hair_curls_tight"]')
  await curls.getByLabel('Bild für Krause Locken hochladen').setInputFiles({
    name: 'locken.png',
    mimeType: 'image/png',
    buffer: PNG,
  })
  await expect(curls.getByRole('img', { name: 'Vorschau: Krause Locken' })).toBeVisible()
  await curls.getByRole('button', { name: 'Krause Locken nach oben' }).click()
  await expect(page.locator('.admin-list__item').first()).toHaveAttribute(
    'data-key',
    'hair_curls_tight',
  )

  // Die Katze als Belohnung mit dem Meilenstein verbinden; Kopfbedeckungen sind seit V35 frei
  await page.getByLabel('Ebene').selectOption('PET')
  const cat = page.locator('[data-key="pet_cat"]')
  await cat.getByRole('button', { name: 'Bearbeiten' }).click()
  await cat.locator('select[id$="-milestone"]').selectOption('MOVIES_10')
  await cat.getByRole('button', { name: 'Speichern' }).click()
  await expect(cat.locator('form')).toHaveCount(0)

  // Ohne Neuladen weiter, damit die Mocks den Stand behalten
  await page.getByRole('link', { name: 'Zur App' }).click()
  await page.getByRole('link', { name: 'Anmelden' }).first().click()
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()

  await page.getByRole('button', { name: 'Profilmenü öffnen' }).click()
  await page.getByRole('menuitem', { name: 'Fortschritt und Abzeichen' }).click()
  const corner = page.getByRole('region', { name: 'Popcorn-Ecke' })
  await expect(corner.getByText('0 von 1 freigeschaltet')).toBeVisible()
  const card = page.locator('.badge-tile', { hasText: 'Kleine Tüte Popcorn' })
  await expect(card.locator('img')).toHaveAttribute('src', /^data:image\/png;base64,/)

  // Der Tooltip zeigt das Teil grau, solange das Abzeichen fehlt
  await card.getByRole('button').click()
  const tooltip = card.getByRole('tooltip')
  await expect(tooltip).toContainText('Schaltet frei')
  await expect(tooltip).toContainText('Katze')
  await expect(tooltip.locator('.badge-tile__part')).toHaveCSS('filter', 'grayscale(1)')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Profilmenü öffnen' }).click()
  await page.getByRole('menuitem', { name: 'Avatar ändern' }).click()
  await page.getByRole('link', { name: 'Neuen Avatar erstellen' }).click()
  await page.locator('label[for="avatar-category-HAIR_FRONT"]').click()
  await page.locator('label[for="avatar-part-hair_curls_tight"]').click()
  const hair = page.locator('.avatar-view__figure [data-layer="HAIR_FRONT"]')
  await expect(hair).toHaveAttribute('href', /^data:image\/png;base64,/)
  // Hochgeladene Frisuren färbt die App wie ihre eigenen
  await expect(hair).toHaveAttribute('filter', /^url\(#avatar-hair-/)
})
