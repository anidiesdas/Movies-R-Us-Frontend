/// <reference lib="dom" />
import { expect, type Locator, type Page, test } from '@playwright/test'

// Mit simulierter Pixeldichte rechnet Chromium die Breite in Rahmen ohne eigene Herkunft falsch um (÷ 2,625
// beim Pixel 7); auf echten Bildschirmen mit hoher Pixeldichte stimmt sie
test.use({ deviceScaleFactor: 1 })

/** Klickt mit echten Mauskoordinaten; Playwright verrechnet sich in verkleinerten Rahmen */
async function clickInPreview(page: Page, element: Locator): Promise<void> {
  const frame = await page.locator('iframe').evaluate((node: HTMLIFrameElement) => {
    const { x, y, width } = node.getBoundingClientRect()
    return { x, y, scale: width / node.offsetWidth }
  })
  const point = await element.evaluate((node: HTMLElement) => {
    const { x, y, width, height } = node.getBoundingClientRect()
    return { x: x + width / 2, y: y + height / 2 }
  })
  await page.mouse.click(frame.x + point.x * frame.scale, frame.y + point.y * frame.scale)
}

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
  await clickInPreview(page, heading)
  await page.getByLabel('Dein Kommentar').fill('Überschrift kleiner')
  await page.getByRole('button', { name: 'Speichern' }).click()

  const entry = page.getByRole('listitem').filter({ hasText: 'Überschrift kleiner' })
  await expect(entry).toBeVisible()
  await expect(app.locator('.feedback-overlay__pin')).toHaveText('1')

  // Von einer anderen Seite führt der Kommentar zurück zu seinem Element
  await page.locator('#feedback-page').selectOption({ label: 'Gruppen' })
  await expect(heading).toHaveText('Meine Gruppen')
  const width = () => heading.evaluate(() => document.documentElement.clientWidth)
  const before = await width()
  await page.locator('#feedback-device').selectOption('monitor28')
  await expect.poll(width).toBe(2560)
  await entry.getByRole('button', { name: /HomeView/ }).click()
  await expect(app.locator('.feedback-overlay__box--locked')).toBeVisible()
  await expect(page.locator('#feedback-page')).toHaveValue('/')
  // … und zurück in dem Format, in dem er geschrieben wurde
  expect(await width()).toBe(before)

  // Das Format hängt nicht an der Größe des Fensters
  await page.setViewportSize({ width: 1000, height: 600 })
  expect(await width()).toBe(before)
})
