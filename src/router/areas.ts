import type { IconName } from '@/components/AppIcon.vue'

/** Ein Hauptbereich der App, in der Kopfzeile (Desktop) und in der Tab-Leiste (Handy) */
export interface MainArea {
  to: string
  /** Schlüssel in `t.nav`; der Text wird erst beim Zeichnen gelesen, damit die Sprache wechseln kann */
  label: 'home' | 'myMovies' | 'groups'
  icon: IconName
  /** Nur bei genau diesem Pfad aktiv (die Startseite wäre sonst überall aktiv) */
  exact: boolean
}

/** Drei getrennte Bereiche: Entdecken, eigene Filme und Gruppen; Profil liegt im Profilmenü */
export const MAIN_AREAS: readonly MainArea[] = [
  { to: '/', label: 'home', icon: 'compass', exact: true },
  { to: '/list', label: 'myMovies', icon: 'film', exact: false },
  { to: '/groups', label: 'groups', icon: 'groups', exact: false },
]
