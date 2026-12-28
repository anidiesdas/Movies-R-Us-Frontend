import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
  type RouteRecordRaw,
  type Router,
  type RouterHistory,
} from 'vue-router'

import { lastMonth } from '@/router/sitemap'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import HomeView from '@/views/HomeView.vue'

import { installPageTransitions } from './pageTransition'

declare module 'vue-router' {
  interface RouteMeta {
    /** Ohne Anmeldung erreichbar */
    public?: boolean
    /** Ohne Kopfzeile und Navigation (Anmeldeseiten) */
    bare?: boolean
    /** Verwaltung: ohne Kopfzeile der App, mit eigenem Zugang statt eines Kontos */
    admin?: boolean
  }
}

function toNumberParam(name: string) {
  return (route: RouteLocationNormalized) => ({ [name]: Number(route.params[name]) })
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    props: { mode: 'login' },
    meta: { public: true, bare: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/LoginView.vue'),
    props: { mode: 'register' },
    meta: { public: true, bare: true },
  },
  { path: '/', name: 'home', component: HomeView, meta: { public: true } },
  {
    path: '/movie/:tmdbId(\\d+)',
    name: 'movie',
    component: () => import('@/views/MovieDetailView.vue'),
    props: toNumberParam('tmdbId'),
    meta: { public: true },
  },
  {
    // Profil bearbeiten: Stammdaten, Privatsphäre und App-Einstellungen als Reiter
    path: '/profile/edit',
    component: () => import('@/views/ProfileEditView.vue'),
    children: [
      {
        path: '',
        name: 'profile-edit',
        component: () => import('@/views/ProfileDetailsView.vue'),
      },
      { path: 'privacy', name: 'privacy', component: () => import('@/views/PrivacyView.vue') },
      { path: 'app', name: 'settings', component: () => import('@/views/SettingsView.vue') },
    ],
  },
  {
    // Mein Profil: fester Kopf mit Avatar, darunter die Reiter; „Filme“ ist die frühere Filmliste
    path: '/profile',
    component: () => import('@/views/MyProfileView.vue'),
    children: [
      { path: '', name: 'list', component: () => import('@/views/TrackerView.vue') },
      { path: 'stats', name: 'stats', component: () => import('@/views/StatsView.vue') },
      { path: 'taste', name: 'taste', component: () => import('@/views/TasteProfileView.vue') },
      {
        path: 'progress',
        name: 'progress',
        component: () => import('@/views/ProgressView.vue'),
      },
      {
        // Monat „2026-11“ oder Jahr „2026“; ohne Angabe der Vormonat
        path: 'recap/:period(\\d{4}|\\d{4}-\\d{2})?',
        name: 'recap',
        component: () => import('@/views/RecapView.vue'),
        props: (route: RouteLocationNormalized) => ({
          period:
            typeof route.params.period === 'string' && route.params.period !== ''
              ? route.params.period
              : lastMonth(),
        }),
      },
      { path: 'import', name: 'import', component: () => import('@/views/ImportView.vue') },
      {
        path: 'this-or-that',
        name: 'this-or-that',
        component: () => import('@/views/ThisOrThatView.vue'),
      },
      {
        path: 'tier-list',
        name: 'tier-list',
        component: () => import('@/views/TierListView.vue'),
      },
    ],
  },
  // Frühere Pfade; Abfrage und Anker (`/progress#badges`) bleiben erhalten
  { path: '/list', redirect: '/profile' },
  { path: '/settings', redirect: '/profile/edit/app' },
  { path: '/settings/privacy', redirect: '/profile/edit/privacy' },
  { path: '/stats', redirect: '/profile/stats' },
  { path: '/taste', redirect: '/profile/taste' },
  { path: '/progress', redirect: '/profile/progress' },
  { path: '/import', redirect: '/profile/import' },
  { path: '/this-or-that', redirect: '/profile/this-or-that' },
  { path: '/tier-list', redirect: '/profile/tier-list' },
  {
    path: '/recap/:period(\\d{4}|\\d{4}-\\d{2})',
    redirect: (to) => ({ name: 'recap', params: to.params }),
  },
  { path: '/groups', name: 'groups', component: () => import('@/views/GroupsView.vue') },
  {
    path: '/groups/:id(\\d+)',
    name: 'group',
    component: () => import('@/views/GroupDetailView.vue'),
    props: toNumberParam('id'),
  },
  {
    path: '/onboarding',
    name: 'onboarding',
    component: () => import('@/views/OnboardingView.vue'),
  },
  {
    path: '/onboarding/swipe',
    name: 'onboarding-swipe',
    component: () => import('@/views/OnboardingSwipeView.vue'),
  },
  { path: '/discover', name: 'discover', component: () => import('@/views/DiscoverView.vue') },
  { path: '/trailers', name: 'trailers', component: () => import('@/views/TrailerFeedView.vue') },
  { path: '/scan', name: 'scan', component: () => import('@/views/ScanView.vue') },
  { path: '/avatars', name: 'avatars', component: () => import('@/views/AvatarsView.vue') },
  { path: '/avatar', name: 'avatar', component: () => import('@/views/AvatarView.vue') },
  {
    path: '/screen/:code',
    name: 'screen',
    component: () => import('@/views/ScreenView.vue'),
    props: true,
  },
  {
    path: '/join/:code',
    name: 'join',
    component: () => import('@/views/RemoteView.vue'),
    props: true,
    meta: { public: true },
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/views/AdminLoginView.vue'),
    meta: { public: true, admin: true },
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/AdminView.vue'),
    meta: { public: true, admin: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { public: true },
  },
]

/** Erstellt den Router der App; Tests geben eine Memory-History mit */
export function createAppRouter(
  history: RouterHistory = createWebHistory(import.meta.env.BASE_URL),
): Router {
  const router = createRouter({ history, routes })

  /**
   * Startseite und Filmdetails sind wie bei TMDB oder IMDb öffentlich; eigene Daten und Gruppen
   * brauchen eine Anmeldung. Angemeldete sehen kein Login.
   */
  router.beforeEach(async (to) => {
    // Die Verwaltung hat ihren eigenen Zugang; ein Konto der App spielt dort keine Rolle
    if (to.meta.admin) {
      const admin = useAdminStore()
      if (to.name === 'admin' && !admin.isAuthenticated) {
        return { name: 'admin-login' }
      }
      return to.name === 'admin-login' && admin.isAuthenticated ? { name: 'admin' } : true
    }
    const auth = useAuthStore()
    const signedIn = await auth.restore()
    if (!signedIn && !to.meta.public) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (signedIn && to.meta.bare) {
      return { name: 'home' }
    }
    return true
  })

  /** Neue Seiten beginnen oben (scrollBehavior ist in vue-router 5 veraltet) */
  router.afterEach((to, from) => {
    if (to.path !== from.path && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0 })
    }
  })

  // Seitenwechsel mit View Transitions; nach dem Scroll-Hook, damit die neue Seite oben beginnt
  installPageTransitions(router)

  return router
}

export default createAppRouter()
