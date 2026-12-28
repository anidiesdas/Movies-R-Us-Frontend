import { nextTick } from 'vue'
import { START_LOCATION, type Router } from 'vue-router'

/** Wie man auf die neue Seite kommt: per Link (`push`) oder mit Zurück und Vor im Verlauf */
export type PageTransitionDirection = 'push' | 'back' | 'forward'

/** Der Teil der View Transitions API, den die App nutzt */
interface PageViewTransition {
  ready: Promise<unknown>
  updateCallbackDone: Promise<unknown>
  finished: Promise<unknown>
}

type StartViewTransition = (update: () => Promise<void>) => PageViewTransition

/**
 * Längstens so lange wartet ein Übergang auf die neue Seite. Danach steht sie ohne Animation da,
 * damit ein hängender Seitenwechsel die Bedienung nie aufhält.
 */
export const PAGE_UPDATE_TIMEOUT_MS = 1000

/** Attribut an <html>, solange ein Übergang läuft; `main.css` vergibt damit die Namen */
const DIRECTION_ATTRIBUTE = 'pageTransition'

function startFunction(root: Document): StartViewTransition | null {
  const candidate: unknown = Reflect.get(root, 'startViewTransition')
  if (typeof candidate !== 'function') {
    return null
  }
  return (update) => Reflect.apply(candidate, root, [update]) as PageViewTransition
}

/**
 * Seitenwechsel mit der View Transitions API: `beforeResolve` startet den Übergang, der Router
 * wechselt die Seite in dessen Rückruf, und `afterEach` meldet nach dem Neuzeichnen, dass die neue
 * Seite steht. Ohne die API, beim ersten Laden und bei Wechseln nur der Query bleibt alles wie
 * bisher. Wie es aussieht, steht in `src/styles/main.css`.
 */
export function installPageTransitions(router: Router, root: Document = document): void {
  let direction: PageTransitionDirection = 'push'
  let finishUpdate: (() => void) | null = null
  let latest = 0

  // Zurück und Vor kommen als `popstate`; der Router meldet die Richtung vor den Guards
  router.options.history.listen((_to, _from, info) => {
    // `NavigationDirection` exportiert vue-router nicht; seine Werte sind 'back', 'forward' und ''
    const value: string = info.direction
    direction = value === 'back' || value === 'forward' ? value : 'push'
  })

  router.beforeResolve((to, from) => {
    const current = direction
    direction = 'push'
    const start = startFunction(root)
    if (
      start === null ||
      from === START_LOCATION ||
      to.path === from.path ||
      root.visibilityState === 'hidden'
    ) {
      return true
    }

    const id = ++latest
    const element = root.documentElement
    element.dataset[DIRECTION_ATTRIBUTE] = current

    return new Promise<boolean>((resolveNavigation) => {
      // Ruft der Browser den Rückruf nicht auf, geht die Navigation trotzdem weiter
      const fallback = setTimeout(() => {
        resolveNavigation(true)
      }, PAGE_UPDATE_TIMEOUT_MS)

      const update = () =>
        new Promise<void>((done) => {
          const timer = setTimeout(finish, PAGE_UPDATE_TIMEOUT_MS)
          function finish(): void {
            clearTimeout(timer)
            if (finishUpdate === finish) {
              finishUpdate = null
            }
            done()
          }
          finishUpdate = finish
          clearTimeout(fallback)
          resolveNavigation(true)
        })

      const cleanUp = () => {
        if (id === latest) {
          // Ein neuerer Übergang behält seine Richtung
          Reflect.deleteProperty(element.dataset, DIRECTION_ATTRIBUTE)
        }
      }

      try {
        const transition = start(update)
        // Übersprungene Übergänge lehnen `ready` ab; das ist kein Fehler der App
        transition.ready.catch(() => undefined)
        transition.updateCallbackDone.catch(() => undefined)
        transition.finished.then(cleanUp, cleanUp)
      } catch {
        clearTimeout(fallback)
        cleanUp()
        resolveNavigation(true)
      }
    })
  })

  router.afterEach(async () => {
    direction = 'push'
    const finish = finishUpdate
    if (finish === null) {
      return
    }
    // Erst wenn Vue die neue Seite gezeichnet hat, nimmt der Browser das neue Bild auf
    await nextTick()
    finish()
  })
}
