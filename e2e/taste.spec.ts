import { expect, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

test('Geschmacksprofil im Reiter „Geschmack“ von „Mein Profil“ öffnen und durchklicken', async ({
  page,
}) => {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Mein Profil' }).filter({ visible: true }).first().click()
  await page
    .getByRole('navigation', { name: 'Bereiche deines Profils' })
    .getByRole('link', { name: 'Geschmack' })
    .click()

  await expect(page.getByRole('heading', { level: 2, name: 'Dein Geschmack' })).toBeVisible()
  await expect(page.locator('main mark').first()).toHaveText('Familie')

  // Am breiten Bildschirm stehen die Kapitel links neben dem Inhalt, am Handy darüber
  const wide = (page.viewportSize()?.width ?? 0) >= 1024
  const chapters = page.getByRole('tablist', { name: 'Bereiche deines Geschmacksprofils' })
  await expect(chapters).toHaveAttribute('aria-orientation', wide ? 'vertical' : 'horizontal')
  const chaptersBox = await chapters.boundingBox()
  const stageBox = await page.getByRole('tabpanel').boundingBox()
  const axis = wide ? 'x' : 'y'
  const size = wide ? 'width' : 'height'
  expect(stageBox?.[axis]).toBeGreaterThan((chaptersBox?.[axis] ?? 0) + (chaptersBox?.[size] ?? 0))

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

test('Viele Jahrzehnte: der Filmstreifen scrollt für sich, die Seite bleibt so breit wie das Gerät', async ({
  page,
}) => {
  await page.goto('/login')
  await page.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Hallo, @ani!', { exact: true })).toBeVisible()

  // Metropolis (1927) streckt den Streifen von den 1920ern bis in die 2010er: zehn Bilder.
  // Die Mocks vergessen beim Neuladen alles, deshalb nur Links in der App
  await page
    .getByRole('searchbox', { name: 'Filme, Personen und Nutzer suchen' })
    .fill('Metropolis')
  await page
    .getByRole('link', { name: /Metropolis/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'Auf die Watchlist' }).click()
  await expect(page.getByText('Auf deiner Watchlist')).toBeVisible()

  await page.getByRole('link', { name: 'Mein Profil' }).filter({ visible: true }).first().click()
  await page
    .getByRole('navigation', { name: 'Bereiche deines Profils' })
    .getByRole('link', { name: 'Geschmack' })
    .click()
  await page.getByRole('tab', { name: /Jahrzehnte/ }).click()
  await expect(page.getByRole('button', { name: /1920er/ })).toBeAttached()
  // Erst wenn der Streifen breiter als das Gerät ist, zeigt der Vergleich etwas. Verglichen wird mit
  // dem Fenster des Tests, weil ein Handy bei zu breiter Seite herauszoomt und innerWidth mitwächst
  const viewport = page.viewportSize()?.width ?? 0
  const strip = page.getByRole('button', { name: /1920er/ }).locator('xpath=ancestor::ol')
  await expect.poll(() => strip.evaluate((list) => list.scrollWidth)).toBeGreaterThan(viewport)
  // Während das Kapitel hereingleitet, hält sein `transform` die versteckten Texte noch fest
  await page.waitForFunction(
    () => !document.getAnimations().some((animation) => animation instanceof CSSTransition),
  )
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(pageWidth).toBeLessThanOrEqual(viewport)
})
