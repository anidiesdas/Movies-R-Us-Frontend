import type { MascotPose } from '@/assets/brand/mascot'
import type { IconName } from '@/components/AppIcon.vue'

/**
 * Seitenplan der App: welche Seite es gibt, zu welchem Bereich sie gehört und von wo man sie
 * erreicht. Die Platzhalter-Seiten lesen hier ihre Links, `docs/seitenplan.md` zeigt denselben
 * Plan als Diagramm, und ein Test prüft, dass jede Route von der Startseite aus erreichbar ist.
 */

/** Bereich, zu dem eine Seite gehört (wie in Kopfzeile, Tab-Leiste und Profilmenü) */
export type Area = 'start' | 'discover' | 'myMovies' | 'groups' | 'profile' | 'room'

/** Seiten, die bisher nur als Platzhalter mit Plan und Links bestehen */
export type PlannedPage =
  | 'onboarding'
  | 'onboardingSwipe'
  | 'discover'
  | 'trailers'
  | 'thisOrThat'
  | 'tierList'
  | 'scan'
  | 'stats'
  | 'recap'
  | 'import'
  | 'screen'
  | 'remote'

/** Ziel eines Links, als benannte Route; Parameter sind Beispielwerte für den Platzhalter */
export interface PageTarget {
  name: string
  params?: Record<string, string>
  icon: IconName
}

/** Code eines Beispielraums, solange Räume noch nicht angelegt werden können */
export const DEMO_ROOM_CODE = 'KINO42'

/** Monat für den Beispiel-Rückblick: der Vormonat, z. B. „2026-11“ */
export function lastMonth(now: Date = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  return `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export interface PagePlan {
  area: Area
  /** Meilenstein aus der CLAUDE.md, in dem die Seite fertig wird */
  milestone: number
  /** Pose der Fledermaus im Kopf der Seite */
  pose: MascotPose
  /** Weiter zu: Seiten, die man von hier aus erreicht */
  links: PageTarget[]
}

const target = (name: string, icon: IconName, params?: Record<string, string>): PageTarget =>
  params ? { name, icon, params } : { name, icon }

const TO_AVATAR = target('avatar', 'user')
const TO_IMPORT = target('import', 'upload')
const TO_LIST = target('list', 'film')
const TO_STATS = target('stats', 'chart')
const TO_PROGRESS = target('progress', 'trophy')
const TO_HOME = target('home', 'compass')

export const PAGE_PLANS: Record<PlannedPage, PagePlan> = {
  onboarding: {
    area: 'start',
    milestone: 6,
    pose: 'hello',
    links: [TO_AVATAR, TO_IMPORT, target('onboarding-swipe', 'swap'), TO_HOME],
  },
  onboardingSwipe: {
    area: 'start',
    milestone: 6,
    pose: 'in-love',
    links: [target('onboarding', 'check')],
  },
  discover: {
    area: 'discover',
    milestone: 6,
    pose: 'amazed',
    links: [target('trailers', 'play'), target('this-or-that', 'star'), target('scan', 'camera')],
  },
  trailers: {
    area: 'discover',
    milestone: 7,
    pose: 'popcorn',
    links: [target('discover', 'swap')],
  },
  thisOrThat: {
    area: 'myMovies',
    milestone: 6,
    pose: 'action',
    links: [target('tier-list', 'chart'), TO_LIST],
  },
  tierList: {
    area: 'myMovies',
    milestone: 6,
    pose: 'thinking',
    links: [target('this-or-that', 'star'), TO_LIST],
  },
  scan: { area: 'discover', milestone: 6, pose: 'sci-fi', links: [TO_LIST] },
  stats: {
    area: 'myMovies',
    milestone: 5,
    pose: 'thinking',
    links: [TO_LIST, target('recap', 'sparkle', { period: lastMonth() }), TO_PROGRESS],
  },
  recap: { area: 'myMovies', milestone: 9, pose: 'red-carpet', links: [TO_STATS] },
  import: { area: 'myMovies', milestone: 4, pose: 'snacks', links: [TO_LIST] },
  screen: {
    area: 'room',
    milestone: 7,
    pose: 'clapperboard',
    links: [target('join', 'qr', { code: DEMO_ROOM_CODE }), target('groups', 'groups')],
  },
  remote: { area: 'room', milestone: 7, pose: 'cheering', links: [TO_HOME] },
}

/**
 * Alle Wege durch die App, auch die aus fertigen Seiten (Kopfzeile, Profilmenü, Knöpfe).
 * Schlüssel ist der Name der Route, Werte sind die Namen der Routen, die man dort erreicht.
 */
export const NAVIGATION: Record<string, string[]> = {
  home: [
    'home',
    'list',
    'groups',
    'movie',
    'discover',
    'trailers',
    'this-or-that',
    'scan',
    'login',
    'register',
  ],
  login: ['register', 'home'],
  register: ['login', 'home', 'onboarding'],
  menu: ['profile-edit'],
  // Mein Profil: Kopf (Avatar, Level, Profil bearbeiten) und Reiter
  list: [
    'movie',
    'avatars',
    'profile-edit',
    'progress',
    'taste',
    'stats',
    'import',
    'this-or-that',
    'tier-list',
    'recap',
  ],
  groups: ['group'],
  group: ['movie', 'screen'],
  movie: ['list', 'home'],
  'profile-edit': ['list', 'privacy', 'settings'],
  progress: ['avatars', 'list'],
  avatars: ['avatar'],
  avatar: ['avatars', 'onboarding'],
  taste: ['home', 'list'],
}

/** Kopfzeile und Profilmenü sind auf allen Seiten erreichbar */
export const EVERYWHERE = ['home', 'list', 'groups', 'menu']

/** Route-Name zu jeder Platzhalter-Seite */
export const PLANNED_ROUTES: Record<PlannedPage, string> = {
  onboarding: 'onboarding',
  onboardingSwipe: 'onboarding-swipe',
  discover: 'discover',
  trailers: 'trailers',
  thisOrThat: 'this-or-that',
  tierList: 'tier-list',
  scan: 'scan',
  stats: 'stats',
  recap: 'recap',
  import: 'import',
  screen: 'screen',
  remote: 'join',
}
