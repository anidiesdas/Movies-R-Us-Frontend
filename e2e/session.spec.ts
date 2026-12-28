import { expect, test } from '@playwright/test'

/** Beispielkonto aus src/mocks/data.ts */
const EMAIL = 'ani@example.org'
const PASSWORD = 'geheim-genug-123'

/**
 * Zwei Tabs teilen sich ein Refresh-Token. Die Mocks ersetzen es wie das Backend bei jeder
 * Erneuerung und beenden alle Sitzungen, wenn ein ersetztes Token nach 30 Sekunden wiederkommt.
 */
test('Erneuert ein zweiter Tab die Sitzung, bleibt der erste angemeldet', async ({ context }) => {
  const pageA = await context.newPage()
  // Uhr nur in Tab A, damit sein Zugriffstoken später abläuft (60 Minuten wie im Backend)
  await pageA.clock.install()
  await pageA.goto('/login')
  await pageA.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await pageA.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await pageA.getByRole('button', { name: 'Anmelden' }).click()
  await expect(pageA.getByText('Hallo, @ani!', { exact: true }).first()).toBeVisible()

  // Tab B öffnet sich, stellt die Sitzung wieder her und ersetzt dabei das Refresh-Token
  const pageB = await context.newPage()
  await pageB.goto('/profile')
  await expect(pageB.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()

  // In Tab A ist eine Stunde vergangen: Das Zugriffstoken ist abgelaufen, der Tab erneuert
  await pageA.clock.fastForward('01:01:00')
  await pageA.getByRole('link', { name: 'Mein Profil' }).filter({ visible: true }).first().click()

  await expect(pageA.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()
  await expect(
    pageA.getByRole('link', { name: 'Chihiros Reise ins Zauberland' }).first(),
  ).toBeVisible()
  await expect(pageA).toHaveURL(/\/profile$/)

  // Auch Tab B ist nach dem Neuladen noch angemeldet: Keine Sitzung wurde beendet
  await pageB.reload()
  await expect(pageB.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()
  await expect(pageB).toHaveURL(/\/profile$/)
})

test('Meldet ein Tab ab, meldet sich der andere sofort mit ab', async ({ context }) => {
  const pageA = await context.newPage()
  await pageA.goto('/login')
  await pageA.getByLabel('E-Mail-Adresse').fill(EMAIL)
  await pageA.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
  await pageA.getByRole('button', { name: 'Anmelden' }).click()
  await expect(pageA.getByText('Hallo, @ani!', { exact: true }).first()).toBeVisible()

  const pageB = await context.newPage()
  await pageB.goto('/profile')
  await expect(pageB.getByRole('heading', { level: 1, name: '@ani' })).toBeVisible()

  await pageA.goto('/settings/privacy')
  await pageA.getByRole('button', { name: 'Abmelden', exact: true }).click()
  await expect(pageA).toHaveURL(/\/login/)

  // Tab B zeigt keine privaten Daten mehr, ohne auf den Ablauf des Zugriffstokens zu warten
  await expect(pageB).toHaveURL(/\/login/)
  await expect(
    pageB.getByRole('link', { name: 'Chihiros Reise ins Zauberland' }).first(),
  ).toHaveCount(0)
})
