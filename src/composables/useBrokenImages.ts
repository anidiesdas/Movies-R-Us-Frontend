import { reactive } from 'vue'

/** Merkt sich Bilder, die nicht geladen werden konnten */
export interface BrokenImages {
  /** `true`, wenn das Bild einmal fehlgeschlagen ist; `null` und leere Adressen zählen als kaputt */
  isBroken: (url: string | null | undefined) => boolean
  /** Für `@error` am `<img>`: merkt sich die Adresse */
  markBroken: (url: string | null | undefined) => void
}

/**
 * Bilder von TMDB oder Anbietern können fehlen oder gesperrt sein. Statt des kaputten Bildsymbols
 * des Browsers blendet die Ansicht sie mit diesem Helfer aus oder zeigt einen Platzhalter.
 */
export function useBrokenImages(): BrokenImages {
  const broken = reactive(new Set<string>())
  return {
    isBroken: (url) => !url || broken.has(url),
    markBroken: (url) => {
      if (url) {
        broken.add(url)
      }
    },
  }
}
