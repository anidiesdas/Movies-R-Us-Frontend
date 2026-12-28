import { expect, type Page, test } from '@playwright/test'

/** Was eine Animation des Seitenwechsels tut, aufgenommen im Browser */
interface RecordedAnimation {
  pseudo: string
  name: string
  duration: number
  moves: boolean
}

interface RecordedTransition {
  direction: string | undefined
  animations: RecordedAnimation[]
}

/**
 * Nimmt jeden View Transition auf, sobald seine Animationen laufen. `pageTransition.ts` holt
 * `startViewTransition` erst beim Seitenwechsel, deshalb greift der Ersatz am Prototyp.
 */
async function recordTransitions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const log: unknown[] = []
    Reflect.set(window, '__pageTransitions', log)
    const original = Reflect.get(Document.prototype, 'startViewTransition') as unknown
    if (typeof original !== 'function') {
      return
    }
    Reflect.set(Document.prototype, 'startViewTransition', function (this: Document, update) {
      const transition = Reflect.apply(original, this, [update]) as { ready: Promise<void> }
      transition.ready
        .then(() => {
          log.push({
            direction: document.documentElement.dataset.pageTransition,
            animations: document
              .getAnimations()
              .map((animation) => {
                // Ohne DOM-Typen im E2E-Projekt: nur die Felder, die der Test braucht
                const effect = animation.effect as unknown as {
                  pseudoElement: string | null
                  getTiming: () => { duration: unknown }
                  getKeyframes: () => object[]
                } | null
                return {
                  pseudo: effect?.pseudoElement ?? '',
                  name: String(Reflect.get(animation, 'animationName')),
                  duration: Number(effect?.getTiming().duration),
                  moves: effect?.getKeyframes().some((frame) => 'transform' in frame) === true,
                }
              })
              .filter((entry) => entry.pseudo.startsWith('::view-transition')),
          })
        })
        .catch(() => undefined)
      return transition
    })
  })
}

async function transitions(page: Page): Promise<RecordedTransition[]> {
  return page.evaluate(() => Reflect.get(window, '__pageTransitions') as RecordedTransition[])
}

function animation(transition: RecordedTransition | undefined, pseudo: string) {
  return transition?.animations.find((entry) => entry.pseudo === pseudo)
}

/** Von der Startseite über die Suche in die Filmdetails */
async function openInterstellar(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByText('Gerade angesagt')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Filme und Personen suchen' }).fill('inter')
  await page
    .getByRole('link', { name: /Interstellar/ })
    .first()
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeVisible()
}

test.describe('Seitenwechsel mit Bewegung', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('blendet die Seite über, schiebt sie 12 px hoch und lässt nichts unsichtbar', async ({
    page,
  }) => {
    await recordTransitions(page)
    await openInterstellar(page)

    await expect.poll(async () => (await transitions(page)).length).toBe(1)
    const [push] = await transitions(page)
    expect(push.direction).toBe('push')
    expect(animation(push, '::view-transition-old(app-main)')).toMatchObject({
      name: 'page-out',
      duration: 180,
      moves: false,
    })
    expect(animation(push, '::view-transition-new(app-main)')).toMatchObject({
      name: 'page-in-up',
      duration: 260,
      moves: true,
    })

    // Nach dem Übergang ist alles sichtbar, und `main` hat keinen Namen mehr
    await expect(page.locator('html')).not.toHaveAttribute('data-page-transition')
    await expect(page.locator('main')).toHaveCSS('opacity', '1')
    await expect(page.getByText('Anbieterdaten von JustWatch')).toBeVisible()
  })

  test('kommt beim Zurück im Verlauf von links', async ({ page }) => {
    await recordTransitions(page)
    await openInterstellar(page)

    await page.goBack()
    await expect(
      page.getByRole('heading', { level: 1, name: /Willkommen im Kinosaal/ }),
    ).toBeVisible()

    await expect.poll(async () => (await transitions(page)).length).toBe(2)
    const back = (await transitions(page))[1]
    expect(back.direction).toBe('back')
    expect(animation(back, '::view-transition-new(app-main)')).toMatchObject({
      name: 'page-in-from-start',
      duration: 260,
      moves: true,
    })
  })

  test('setzt den Fokus auf die neue Seite und sagt ihren Titel an', async ({ page }) => {
    await openInterstellar(page)

    await expect(page.locator('main')).toBeFocused()
    await expect(page.locator('[aria-live="polite"][aria-atomic="true"]')).toHaveText(
      'Interstellar – Seite geöffnet',
    )
  })

  test('blendet Poster-Reihen gestaffelt ein, bis sie ganz sichtbar sind', async ({ page }) => {
    await page.goto('/')
    const first = page
      .getByRole('region', { name: 'Gerade angesagt' })
      .getByRole('listitem')
      .filter({ has: page.getByRole('link') })
      .first()
    // Am Desktop steht die Reihe unter dem Blickfang; sie erscheint erst beim Scrollen
    await first.scrollIntoViewIfNeeded()

    await expect(first).toHaveClass(/reveal--shown/)
    await expect(first).toHaveCSS('opacity', '1')
  })
})

test.describe('Seitenwechsel bei weniger Bewegung', () => {
  test.use({ reducedMotion: 'reduce' })

  test('blendet nur kurz über, ohne die Seite zu verschieben', async ({ page }) => {
    await recordTransitions(page)
    await openInterstellar(page)

    await expect.poll(async () => (await transitions(page)).length).toBe(1)
    const [push] = await transitions(page)
    expect(animation(push, '::view-transition-new(app-main)')).toMatchObject({
      name: 'page-fade-in',
      duration: 120,
      moves: false,
    })
    expect(animation(push, '::view-transition-old(app-main)')).toMatchObject({
      duration: 120,
      moves: false,
    })
    await expect(page.locator('main')).toHaveCSS('opacity', '1')
  })

  test('zeigt Listen sofort, ohne sie erst zu verstecken', async ({ page }) => {
    await page.goto('/')
    const first = page
      .getByRole('region', { name: 'Gerade angesagt' })
      .getByRole('listitem')
      .filter({ has: page.getByRole('link') })
      .first()

    await expect(first).toBeVisible()
    await expect(first).not.toHaveClass(/reveal/)
    await expect(first).toHaveCSS('opacity', '1')
  })
})
