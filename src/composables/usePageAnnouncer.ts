import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'

import { t } from '@/i18n'

/** So lange wartet die Ansage auf den Seitentitel, der oft erst mit den Daten kommt */
export const TITLE_WAIT_MS = 2000

function pageTitle(root: Document): string | null {
  const heading = root.querySelector('main h1') ?? root.querySelector('h1')
  const text = heading?.textContent.replace(/\s+/g, ' ').trim() ?? ''
  return text === '' ? null : text
}

/**
 * Ansage und Fokus beim Seitenwechsel: Eine Single-Page-App lädt keine neue Seite, deshalb sagt
 * eine Live-Region den Titel (`h1`) der neuen Seite an. Lag der Fokus auf einem Element der alten
 * Seite, das es nicht mehr gibt, landet er auf `main` der neuen Seite; Kopfzeile und Tab-Leiste
 * behalten ihn. Beim ersten Laden passiert nichts davon.
 */
export function usePageAnnouncer(root: Document = document): { message: Ref<string> } {
  const route = useRoute()
  const message = ref('')
  let stopWaiting: (() => void) | null = null

  function announce(text: string): void {
    // Erst leeren, damit auch derselbe Titel zweimal hintereinander angesagt wird
    message.value = ''
    requestAnimationFrame(() => {
      message.value = text
    })
  }

  function keepFocus(): void {
    const active = root.activeElement
    const lost = active === null || active === root.body || !active.isConnected
    const main = root.getElementById('main')
    if (lost && main !== null) {
      main.focus({ preventScroll: true })
    }
  }

  function waitForTitle(): void {
    stopWaiting?.()
    const found = pageTitle(root)
    if (found !== null) {
      announce(t.app.pageAnnouncement(found))
      return
    }
    const observer = new MutationObserver(() => {
      const title = pageTitle(root)
      if (title !== null) {
        finish()
        announce(t.app.pageAnnouncement(title))
      }
    })
    const timer = setTimeout(() => {
      finish()
      const title = pageTitle(root)
      announce(title === null ? t.app.pageLoaded : t.app.pageAnnouncement(title))
    }, TITLE_WAIT_MS)
    function finish(): void {
      observer.disconnect()
      clearTimeout(timer)
      stopWaiting = null
    }
    stopWaiting = finish
    observer.observe(root.body, { childList: true, subtree: true, characterData: true })
  }

  // Vor der ersten Navigation steht der Router auf START_LOCATION (ohne Treffer); das zählt nicht
  watch(
    () => (route.matched.length > 0 ? route.path : null),
    (path, previous) => {
      if (previous === null || path === null || path === previous) {
        return
      }
      keepFocus()
      waitForTitle()
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => stopWaiting?.())

  return { message }
}
