import { onBeforeUnmount, type Directive } from 'vue'

/** Ab diesem Anteil im Bild erscheint ein Element */
export const REVEAL_THRESHOLD = 0.15

/** Höchstens so viele Schritte zu je `--stagger` (40 ms), also höchstens 320 ms Verzögerung */
export const MAX_STAGGER_STEPS = 8

const PENDING = 'reveal--pending'
const SHOWN = 'reveal--shown'

/** Ohne Bewegung (Einstellung des Systems) oder ohne IntersectionObserver bleibt alles sichtbar */
function canReveal(): boolean {
  if (typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') {
    return false
  }
  const query =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
  return query?.matches !== true
}

/**
 * Gestaffeltes Einblenden von Listen: Jedes Element mit `v-reveal` erscheint einmal, sobald 15 %
 * davon im Bild sind, mit `opacity` und `translateY` (Stil in `main.css`). Was gleichzeitig ins
 * Bild kommt, erscheint nacheinander im Abstand von `--stagger`, höchstens 8 Schritte.
 *
 * Versteckt wird nur, was das Skript selbst markiert; ohne Skript, ohne IntersectionObserver und
 * bei weniger Bewegung bleibt alles sofort sichtbar. Nur für echte Listen gedacht (Poster-Reihen,
 * Abzeichen, Gruppen), nicht für jeden Abschnitt.
 */
export function useReveal(): { vReveal: Directive<HTMLElement> } {
  let observer: IntersectionObserver | null = null

  function show(entries: IntersectionObserverEntry[]): void {
    let step = 0
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        continue
      }
      const element = entry.target as HTMLElement
      observer?.unobserve(element)
      element.style.setProperty('--reveal-step', String(Math.min(step, MAX_STAGGER_STEPS)))
      element.classList.replace(PENDING, SHOWN)
      step += 1
    }
  }

  function ensureObserver(): IntersectionObserver {
    observer ??= new IntersectionObserver(show, { threshold: REVEAL_THRESHOLD })
    return observer
  }

  const vReveal: Directive<HTMLElement> = {
    mounted(element) {
      if (!canReveal()) {
        return
      }
      element.classList.add('reveal', PENDING)
      ensureObserver().observe(element)
    },
    beforeUnmount(element) {
      observer?.unobserve(element)
    },
  }

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })

  return { vReveal }
}
