import type { IconName } from '@/components/AppIcon.vue'

/** Ein Hauptbereich der App, in der Kopfzeile (Desktop) und in der Tab-Leiste (Handy) */
export interface MainArea {
  to: string
  /** Schlüssel in `t.nav`; der Text wird erst beim Zeichnen gelesen, damit die Sprache wechseln kann */
  label: 'home' | 'myProfile' | 'groups'
  icon: IconName
  /** Nur bei genau diesem Pfad aktiv (die Startseite wäre sonst überall aktiv) */
  exact: boolean
}

/** Drei getrennte Bereiche: Entdecken, Mein Profil (mit den eigenen Filmen) und Gruppen */
export const MAIN_AREAS: readonly MainArea[] = [
  { to: '/', label: 'home', icon: 'compass', exact: true },
  { to: '/profile', label: 'myProfile', icon: 'user', exact: false },
  { to: '/groups', label: 'groups', icon: 'groups', exact: false },
]
