import { expect, type Page, test } from '@playwright/test'

/**
 * Bedienung nur mit der Tastatur (UI/UX, docs/teststrategie.md): Formulare mit Tab und Enter,
 * Reiter mit Pfeiltasten, Pos1 und Ende, das Profilmenü nach dem Muster „Menu Button“ und Dialoge,
 * die Escape schließt.
 */

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

async function signInWithKeyboard(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').focus()
  await page.keyboard.type(EMAIL)
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Passwort', { exact: true })).toBeFocused()
  await page.keyboard.type(PASSWORD)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Hallo, @ani!')).toBeVisible()
}

test('Anmelden nur mit Tab und Enter; „Zum Inhalt springen“ ist das erste Ziel', async ({
  page,
}) => {
  await signInWithKeyboard(page)

  await page.locator('body').focus()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Zum Inhalt springen' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main$/)
})

test('Profilmenü: Enter öffnet, Pfeiltasten wandern, Escape schließt und gibt den Fokus zurück', async ({
  page,
}) => {
  await signInWithKeyboard(page)
  const trigger = page.getByRole('button', { name: 'Profilmenü öffnen' }).filter({ visible: true })

  await trigger.focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('menu').filter({ visible: true })
  await expect(menu).toBeVisible()
  const items = menu.getByRole('menuitem')
  await expect(items.first()).toBeFocused()

  await page.keyboard.press('ArrowDown')
  await expect(items.nth(1)).toBeFocused()
  await page.keyboard.press('End')
  await expect(menu.getByRole('menuitem', { name: 'Abmelden' })).toBeFocused()
  await page.keyboard.press('Home')
  await expect(items.first()).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('Reiter in „Meine Filme“ wechseln mit Pfeiltasten, die Adresse merkt den Reiter', async ({
  page,
}) => {
  await signInWithKeyboard(page)
  await page.getByRole('link', { name: 'Meine Filme' }).filter({ visible: true }).click()
  const watched = page.getByRole('tab', { name: /^Gesehen/ })
  await expect(watched).toHaveAttribute('aria-selected', 'true')

  await watched.focus()
  await page.keyboard.press('ArrowRight')

  const second = page.getByRole('tab', { selected: true })
  await expect(second).toBeFocused()
  await expect(second).not.toHaveText(/^Gesehen/)
  await expect(page).toHaveURL(/tab=/)

  await page.keyboard.press('ArrowLeft')
  await expect(watched).toBeFocused()
  await expect(watched).toHaveAttribute('aria-selected', 'true')
})

test('Suche: Reiter Filme, Personen, Nutzer mit Pfeiltasten', async ({ page }) => {
  await signInWithKeyboard(page)
  const search = page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' })
  await search.focus()
  await page.keyboard.type('an')
  const movies = page.getByRole('tab', { name: /Filme/ })
  await expect(movies).toBeVisible()

  await page.getByRole('tab', { selected: true }).focus()
  await page.keyboard.press('End')
  await expect(page.getByRole('tab', { name: /Nutzer/ })).toBeFocused()
  await expect(page.getByRole('tab', { name: /Nutzer/ })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Home')
  await expect(movies).toBeFocused()
})

test('Rückfrage zum Entfernen schließt mit Escape, ohne etwas zu löschen', async ({ page }) => {
  await signInWithKeyboard(page)
  await page.getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' }).fill('chihiro')
  await page
    .getByRole('link', { name: /Chihiros Reise/ })
    .first()
    .click()

  const remove = page.getByRole('button', { name: 'Aus der Liste entfernen' })
  await remove.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Aus der Liste entfernen?' })
  await expect(dialog).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: 'Nochmal gesehen' })).toBeVisible()
})

test('Avatar-Editor: Kategorie und Teil per Pfeiltasten wählen', async ({ page }) => {
  await signInWithKeyboard(page)
  await page.goto('/avatar')
  const category = page.getByRole('radiogroup', { name: 'Kategorie' })
  await expect(category).toBeVisible()

  const checked = category.getByRole('radio', { checked: true })
  await checked.focus()
  const before = (await checked.getAttribute('id')) ?? ''
  await page.keyboard.press('ArrowRight')

  const now = category.getByRole('radio', { checked: true })
  await expect(now).toBeFocused()
  await expect(now).not.toHaveAttribute('id', before)
})
