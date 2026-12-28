import { inject, type InjectionKey, provide } from 'vue'

/**
 * Seiten unter „Mein Profil“ und „Profil bearbeiten“ stehen unter einem Kopf mit eigener
 * Überschrift `h1`. Diese Seiten setzen deshalb ihren Titel eine Stufe tiefer.
 */
const NESTED: InjectionKey<boolean> = Symbol('nested-page')

/** Im Layout aufrufen, dessen Kopf die `h1` hat */
export function provideNestedPage(): void {
  provide(NESTED, true)
}

/** Überschriften für Titel und Abschnitte, je nachdem, ob die Seite eingebettet ist */
export function useHeadingLevels(): { title: 'h1' | 'h2'; section: 'h2' | 'h3' } {
  const nested = inject(NESTED, false)
  return nested ? { title: 'h2', section: 'h3' } : { title: 'h1', section: 'h2' }
}
