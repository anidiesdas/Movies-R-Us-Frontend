import type { IconName } from '@/components/AppIcon.vue'
import { de } from '@/i18n/de'

/** Ein Hauptbereich der App, in der Kopfzeile (Desktop) und in der Tab-Leiste (Handy) */
export interface MainArea {
  to: string
  label: string
  icon: IconName
  /** Nur bei genau diesem Pfad aktiv (die Startseite wäre sonst überall aktiv) */
  exact: boolean
}

/** Drei getrennte Bereiche: Entdecken, eigene Filme und Gruppen; Profil liegt im Profilmenü */
export const MAIN_AREAS: readonly MainArea[] = [
  { to: '/', label: de.nav.home, icon: 'compass', exact: true },
  { to: '/list', label: de.nav.myMovies, icon: 'film', exact: false },
  { to: '/groups', label: de.nav.groups, icon: 'groups', exact: false },
]
