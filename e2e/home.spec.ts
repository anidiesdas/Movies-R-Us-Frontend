import { expect, type Page, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!', { exact: true })).toBeVisible()
}

test('Anmelden, Film suchen und Details öffnen', async ({ page }) => {
  await signIn(page)
  await expect(page.getByAltText('Movies "R" Us')).toBeVisible()

  await page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' }).fill('inter')
  await page
    .getByRole('link', { name: /Interstellar/ })
    .first()
    .click()

  await expect(page.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeVisible()
  await expect(page.getByText('Anbieterdaten von JustWatch')).toBeVisible()
})

test('Gruppe gründen und Einladungscode sehen', async ({ page }) => {
  await signIn(page)
  await page.goto('/groups')

  await page.getByLabel('Name der Gruppe').fill('Sonntagskino')
  await page.getByRole('button', { name: 'Gruppe gründen' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Sonntagskino' })).toBeVisible()
  await expect(page.getByText('Einladungscode').first()).toBeVisible()
})

test('Ohne Konto stöbern: Trends, Suche und Filmdetails', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Willkommen im Kinosaal!')).toBeVisible()
  await expect(page.getByText('Gerade angesagt')).toBeVisible()

  await page.getByRole('searchbox', { name: 'Filme und Personen suchen' }).fill('inter')
  await page
    .getByRole('link', { name: /Interstellar/ })
    .first()
    .click()

  await expect(page.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeVisible()
  await expect(page.getByText('Anbieterdaten von JustWatch')).toBeVisible()
  await expect(page.getByText('Mehr mit Konto')).toBeVisible()
})

test('Eigene Seiten führen ohne Anmeldung zum Login', async ({ page }) => {
  await page.goto('/profile')

  await expect(page).toHaveURL(/\/login\?redirect=\/profile/)
  await expect(page.getByRole('heading', { name: 'Willkommen zurück' })).toBeVisible()
})

test('Film mit Datum als gesehen speichern und in „Meine Filme“ finden', async ({ page }) => {
  await signIn(page)
  await page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' }).fill('inter')
  await page
    .getByRole('link', { name: /Interstellar/ })
    .first()
    .click()

  await page.getByRole('button', { name: 'Gesehen', exact: true }).click()
  await page.getByLabel('Wann hast du ihn gesehen?').fill('01.12.2026')
  await page.getByRole('button', { name: 'Als gesehen speichern' }).click()
  await expect(page.getByText('Gesehen am 01.12.2026')).toBeVisible()

  await page.getByRole('link', { name: 'Mein Profil' }).filter({ visible: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Interstellar' })).toBeVisible()
})

test('Profilmenü: dunkles Design wählen und Privatsphäre öffnen', async ({ page }) => {
  await signIn(page)

  await page.getByRole('button', { name: 'Profilmenü öffnen' }).click()
  const menu = page.getByRole('menu')
  // Kompakt: nur „Profil bearbeiten“, Teilen, Design, Sprache und Abmelden, keine E-Mail
  await expect(menu.getByRole('menuitem')).toHaveText([
    'Profil bearbeiten',
    'Movies "R" Us teilen',
    'Abmelden',
  ])
  await expect(menu).not.toContainText('ani@example.org')
  await page.getByRole('menuitemradio', { name: 'Dunkel' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.getByRole('menuitem', { name: 'Profil bearbeiten' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Profil bearbeiten' })).toBeVisible()
  await expect(page.getByText('ani@example.org')).toBeVisible()
  await page.getByRole('link', { name: 'Privatsphäre' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Privatsphäre' })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('App-Einstellungen: Englisch wählen, Datum als DD/MM/YYYY', async ({ page }) => {
  await signIn(page)

  await page.goto('/settings')
  await page.locator('label', { hasText: 'English' }).click()
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked()
  await expect(page.getByRole('heading', { level: 2, name: 'App settings' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  await page.getByRole('link', { name: 'My profile' }).filter({ visible: true }).first().click()
  await expect(page.getByText(/Watched on \d{2}\/\d{2}\/\d{4}/).first()).toBeVisible()

  await page.reload()
  await expect(page.getByText(/Watched on \d{2}\/\d{2}\/\d{4}/).first()).toBeVisible()
})

test('Avatar erstellen: Hautfarbe wählen, speichern, +25 XP und Avatar im Menü', async ({
  page,
}) => {
  await signIn(page)

  await page.getByRole('link', { name: 'Mein Profil' }).filter({ visible: true }).first().click()
  await page.getByRole('link', { name: 'Avatar ändern' }).click()
  // Zuerst die Übersicht; ohne Avatar steht dort nur „+“
  await expect(page.getByRole('heading', { level: 1, name: 'Meine Avatare' })).toBeVisible()
  await page.getByRole('link', { name: 'Neuen Avatar erstellen' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Dein Avatar' })).toBeVisible()
  // Die scrollbare Kategorie-Leiste darf die Seite am Handy nicht breiter machen
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)

  // Eine Figur, die App färbt sie in der gewählten Hautfarbe
  const figure = page.locator('.avatar-view__figure')
  await expect(figure.locator('[data-layer="BODY"]')).toHaveAttribute('href', /body-base/)
  await page.locator('label[for="avatar-skin-SKIN_5"]').click()
  await expect(figure.locator('feFlood').first()).toHaveAttribute('style', /--color-avatar-skin-5/)
  // Farbvarianten der Kleidung wählt man über die Farbkreise über der Kachel „Pulli & Jeans“
  await page.locator('label[for="avatar-category-OUTFIT"]').click()
  await page.locator('label[for="avatar-part-outfit_sweater_blue_jeans"]').click()
  await page.locator('label[for="avatar-color-outfit_sweater_black_jeans"]').click()
  await expect(page.locator('#avatar-part-outfit_sweater_black_jeans')).toBeChecked()

  // Frisuren gibt es nur einmal, die Haarfarbe färbt sie
  await page.locator('label[for="avatar-category-HAIR_FRONT"]').click()
  await page.locator('label[for="avatar-hair-color-GINGER"]').click()
  await page.locator('label[for="avatar-part-hair_quiff"]').click()
  await expect(page.locator('#avatar-part-hair_quiff')).toBeChecked()
  // Kopfbedeckungen in Farben, die Krone legendär: Auswahl mit Ring und Häkchen trotz Seltenheit
  await page.locator('label[for="avatar-category-HEADWEAR"]').click()
  await page.locator('label[for="avatar-part-headwear_crown"]').click()
  await expect(page.locator('#avatar-part-headwear_crown')).toBeChecked()
  await expect(
    page.locator('label[for="avatar-part-headwear_crown"] .avatar-view__picked'),
  ).toBeVisible()
  await page.locator('label[for="avatar-color-headwear_crown_sapphire"]').click()
  await expect(page.locator('#avatar-part-headwear_crown_sapphire')).toBeChecked()

  // Augen, Nase und Mund stehen im Reiter „Gesicht“ und lassen sich wie bei einer Spielfigur
  // verschieben, auch per Tastatur
  await page.locator('label[for="avatar-category-FACE"]').click()
  const eyeHeight = page.getByRole('slider', { name: 'Augenhöhe' })
  await eyeHeight.focus()
  await page.keyboard.press('ArrowRight')
  await expect(eyeHeight).toHaveValue('3')
  await expect(eyeHeight).toHaveAttribute('aria-valuetext', 'Höher')
  await page.locator('label[for="avatar-part-mouth_laugh"]').click()
  await expect(page.locator('#avatar-part-mouth_laugh')).toBeChecked()
  await page.getByRole('slider', { name: 'Mundgröße' }).fill('3')
  await page.getByRole('button', { name: 'Avatar speichern' }).click()

  await expect(page.getByText('Avatar gespeichert.')).toBeVisible()
  await expect(page.getByText('+25 XP')).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Profilmenü öffnen' }).locator('svg.avatar-figure').first(),
  ).toBeAttached()
})

test('Mein Profil: Reiter wechseln den Inhalt, der Kopf bleibt', async ({ page }) => {
  await signIn(page)

  await page.goto('/list')
  await expect(page).toHaveURL(/\/profile$/)
  await page.getByRole('link', { name: 'Avatar ändern' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Meine Avatare' })).toBeVisible()
  await page.getByRole('link', { name: 'Neuen Avatar erstellen' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Dein Avatar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Avatar speichern' })).toBeVisible()

  // Kopfzeile am Desktop, Tab-Leiste am Handy: jeweils der sichtbare Link
  await page.getByRole('link', { name: 'Mein Profil' }).filter({ visible: true }).first().click()
  const tabs = page.getByRole('navigation', { name: 'Bereiche deines Profils' })
  await tabs.getByRole('link', { name: 'Statistik' }).click()
  await expect(page).toHaveURL(/\/profile\/stats$/)
  await expect(tabs.getByRole('link', { name: 'Statistik' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(page.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()
  await expect(page.getByText('Dabei seit 01.10.2026')).toBeVisible()
  await page.getByRole('radio', { name: '4 Wochen' }).check()
  await expect(page.getByRole('radio', { name: '4 Wochen' })).toBeChecked()

  // Die Reiterleiste scrollt am Handy in sich, die Seite bleibt so breit wie der Bildschirm
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  await tabs.getByRole('link', { name: 'Tierlist' }).click()
  await expect(page).toHaveURL(/\/profile\/tier-list$/)
  await expect(page.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()
})

test('Suche: Filme, Personen und Nutzer über Reiter', async ({ page }) => {
  await signIn(page)
  const search = page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' })

  await search.fill('nolan')
  await page.getByRole('tab', { name: /^Personen/ }).click()
  const people = page.getByRole('tabpanel')
  await expect(people.getByRole('heading', { name: 'Christopher Nolan' })).toBeVisible()
  await expect(people.getByText('Regie')).toBeVisible()

  // Auch ohne @ landet die Suche bei den Nutzern, wenn nur dort etwas gefunden wird
  await search.fill('nora')
  await expect(page.getByRole('tab', { name: /^Nutzer/ })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel').getByText('@nora.films')).toBeVisible()

  // Mit @ springt die Suche sofort zu den Nutzern
  await search.fill('@ani')
  await expect(page.getByRole('tab', { name: /^Nutzer/ })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel').getByText('@anime.ani')).toBeVisible()
  await expect(page.getByRole('tabpanel').getByText('Du', { exact: true })).toBeVisible()

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)

  await search.fill('nolan')
  await page.getByRole('tab', { name: /^Personen/ }).click()
  await page.getByRole('tabpanel').getByRole('link', { name: 'Interstellar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeVisible()
})

test('Einladungslink führt über die Anmeldung zur Gruppe', async ({ page }) => {
  await page.goto('/groups?join=k7mx-2pqa')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()

  // Die Beispielperson ist schon Mitglied; statt des Formulars kommt der Weg zur Gruppe
  await expect(page.getByText('Du bist schon Mitglied von „Filmclub Lichtenberg“.')).toBeVisible()
  await page.getByRole('link', { name: 'Gruppe öffnen' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Filmclub Lichtenberg' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Einladung teilen' })).toBeVisible()
})

test('Profil: Abzeichen anpinnen und wieder lösen', async ({ page }) => {
  await signIn(page)
  await page.goto('/profile/progress')
  const badges = page.getByRole('region', { name: 'Deine Abzeichen im Profil' })
  const pin = badges.getByRole('button', { name: 'Klappe, die Erste! anpinnen' })

  await expect(badges.getByText('0 von 3 angepinnt.')).toBeVisible()
  await pin.click()

  await expect(badges.getByText('1 von 3 angepinnt.')).toBeVisible()
  await expect(pin).toHaveAttribute('aria-pressed', 'true')
  // Angepinnte Abzeichen stehen im Kopf von „Mein Profil“
  await expect(
    page.getByRole('list', { name: 'Angepinnte Abzeichen' }).getByText('Klappe, die Erste!'),
  ).toBeAttached()

  await pin.click()
  await expect(badges.getByText('0 von 3 angepinnt.')).toBeVisible()
})

test('Abzeichen stehen nach Kategorien, der Tooltip bleibt im Bildschirm', async ({ page }) => {
  await signIn(page)
  await page.goto('/progress')

  const movies = page.getByRole('region', { name: 'Filme sammeln' })
  await expect(movies.getByText('1 von 6 freigeschaltet')).toBeVisible()
  await expect(movies.getByText('10 Filme gesehen')).toBeHidden()
  await movies.getByRole('button', { name: 'Kleine Tüte Popcorn' }).hover()
  await expect(movies.getByText('10 Filme gesehen')).toBeVisible()
  await expect(movies.getByText('1 von 10', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(movies.getByText('10 Filme gesehen')).toBeHidden()

  await page.setViewportSize({ width: 360, height: 740 })
  const hidden = page.getByRole('region', { name: 'Versteckt' })
  await expect(hidden.getByText('0 von 2 freigeschaltet')).toBeVisible()
  await hidden.getByRole('button', { name: 'Geheim' }).first().click()
  const tooltip = page.getByRole('tooltip').filter({ visible: true })
  await expect(tooltip).toHaveCount(1)
  const box = await tooltip.boundingBox()
  expect(box?.x).toBeGreaterThanOrEqual(0)
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('Mehrere Avatare: zweiten anlegen, Profilbild wechseln, mehrere löschen', async ({ page }) => {
  await signIn(page)
  const save = page.getByRole('button', { name: 'Avatar speichern' })

  // Drei Avatare anlegen, jeder in einer anderen Hautfarbe
  await page.goto('/avatars')
  for (const tone of ['SKIN_1', 'SKIN_3', 'SKIN_5']) {
    await page.getByRole('link', { name: 'Neuen Avatar erstellen' }).click()
    await page.locator(`label[for="avatar-skin-${tone}"]`).click()
    await save.click()
    await expect(save).toBeDisabled()
    await page.getByRole('link', { name: 'Alle Avatare' }).click()
  }
  await expect(page.getByText('3 von 20')).toBeVisible()
  // Der zuletzt gespeicherte ist das Profilbild
  await expect(
    page.getByRole('link', { name: 'Avatar 3 bearbeiten, aktiv als Profilbild' }),
  ).toBeVisible()

  // Den ersten öffnen und speichern: Er wird wieder das Profilbild
  await page.getByRole('link', { name: 'Avatar 1 bearbeiten', exact: true }).click()
  await expect(page.locator('#avatar-skin-SKIN_1')).toBeChecked()
  await save.click()
  await expect(save).toBeDisabled()
  await page.getByRole('link', { name: 'Alle Avatare' }).click()
  await expect(
    page.getByRole('link', { name: 'Avatar 1 bearbeiten, aktiv als Profilbild' }),
  ).toBeVisible()

  // Auswählen, alle wählen (der aktive ist gesperrt) und nach Rückfrage löschen
  await page.getByRole('button', { name: 'Auswählen' }).click()
  await page.getByRole('button', { name: 'Alle auswählen' }).click()
  await expect(page.getByText('2 Avatare ausgewählt')).toBeVisible()
  await page.getByRole('button', { name: 'Löschen (2)' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen (2)' }).click()
  await expect(page.getByText('2 Avatare gelöscht.')).toBeVisible()
  await expect(page.getByText('1 von 20')).toBeVisible()

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})
