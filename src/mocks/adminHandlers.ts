import { http, HttpResponse } from 'msw'

import type {
  AdminBadgeCategory,
  AdminCosmetic,
  AdminMilestone,
  AdminToken,
  BadgeCategoryRequest,
  CosmeticCategory,
  CosmeticCreateRequest,
  CosmeticPlacement,
  CosmeticUpdateRequest,
  LoginRequest,
  MilestoneCreateRequest,
  MilestoneUpdateRequest,
} from '@/api/types'
import { AS_DRAWN, PLACEABLE, WITH_SPACING } from '@/composables/useAvatarImages'

import {
  db,
  MOCK_ADMIN_EMAIL,
  MOCK_ADMIN_PASSWORD,
  type MockCategory,
  type MockCosmetic,
  type MockMilestone,
  rewardsOf,
  sortedCategories,
  sortedCosmetics,
  sortedMilestones,
} from './data'
import { body, problem } from './http'

/** Token der Verwaltung in den Mocks; Nutzer-Tokens beginnen mit `mock-access-` */
const ADMIN_TOKEN = 'mock-admin'
const STEP = 10
const MILESTONE_KEY = /^[A-Z][A-Z0-9_]{1,39}$/
const COSMETIC_KEY = /^(?=.{3,60}$)[a-z][a-z0-9]*_[a-z0-9_]+$/
const TARGET_MIN = 1
const TARGET_MAX = 100_000
const NAME_MAX = 60
const PLACEMENT_SHIFT_MAX = 60
const PLACEMENT_SIZE_MIN = 40
const PLACEMENT_SIZE_MAX = 200
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const UNAVAILABLE = new Set(['ONBOARDING_FINISHED', 'MOVIE_NIGHTS_JOINED', 'QUIZZES_WON'])
const INVALID = 'Bitte prüfe deine Eingaben.'

/** Nur mit dem Token der Verwaltung; ohne Token `401`, mit Nutzer-Token `403` wie im Backend */
function admin<P>(
  resolver: (info: { request: Request; params: P }) => Response | Promise<Response>,
) {
  return ({ request, params }: { request: Request; params: P }) => {
    const header = request.headers.get('Authorization') ?? ''
    if (header === `Bearer ${ADMIN_TOKEN}`) {
      return resolver({ request, params })
    }
    return header.startsWith('Bearer ')
      ? problem(403, 'Dafür fehlt dir die Berechtigung.')
      : problem(401, 'Bitte melde dich an.')
  }
}

function milestoneResponse(milestone: MockMilestone): AdminMilestone {
  const reachedBy = [...db.badges.values()].filter((earned) => earned.has(milestone.key)).length
  return {
    ...milestone,
    available: !UNAVAILABLE.has(milestone.type),
    reachedBy,
    rewards: rewardsOf(milestone.key, false),
  }
}

function cosmeticResponse(cosmetic: MockCosmetic): AdminCosmetic {
  return { ...cosmetic }
}

function categoryResponse(category: MockCategory): AdminBadgeCategory {
  const milestones = db.milestones.filter(({ badgeCategory }) => badgeCategory === category.key)
  return { ...category, milestones: milestones.length }
}

const categoryList = () => sortedCategories().map(categoryResponse)
const milestoneList = () => sortedMilestones().map(milestoneResponse)
const cosmeticList = () => sortedCosmetics().map(cosmeticResponse)

/** Prüft Zielwert und Namen wie die Bean Validation im Backend */
function milestoneProblem(sent: Partial<MilestoneCreateRequest>, fromSheet = false) {
  const fields: { field: string; message: string }[] = []
  const target = sent.target ?? TARGET_MIN
  if (target < TARGET_MIN || target > TARGET_MAX) {
    fields.push({ field: 'target', message: 'Bitte einen Zielwert von 1 bis 100000 angeben.' })
  }
  for (const field of ['nameDe', 'nameEn'] as const) {
    if ((sent[field] ?? '').length > NAME_MAX) {
      fields.push({ field, message: 'Ein Name darf höchstens 60 Zeichen lang sein.' })
    }
  }
  if (sent.type === 'SPECIAL' && !fromSheet) {
    return problem(400, 'Eigene Regeln gibt es nur für Meilensteine aus dem Google Sheet.')
  }
  if (!sent.type) {
    fields.push({ field: 'type', message: 'Bitte eine Regel wählen.' })
  }
  if (fields.length > 0) {
    return problem(400, INVALID, fields)
  }
  if (sent.badgeCategory && (!sent.nameDe?.trim() || !sent.nameEn?.trim())) {
    return problem(400, 'Ein Abzeichen braucht einen deutschen und einen englischen Namen.')
  }
  if (sent.badgeCategory && !db.categories.some(({ key }) => key === sent.badgeCategory)) {
    return problem(400, 'Diese Kategorie gibt es nicht.')
  }
  if (fromSheet && !sent.badgeCategory) {
    return problem(400, 'Meilensteine aus dem Google Sheet brauchen eine Kategorie.')
  }
  if (fromSheet && (!sent.descriptionDe?.trim() || !sent.descriptionEn?.trim())) {
    return problem(400, 'Dieser Meilenstein braucht eine Voraussetzung auf Deutsch und Englisch.')
  }
  return null
}

/** Prüft die Namen einer Kategorie wie `BadgeCategoryService` */
function categoryProblem(sent: Partial<BadgeCategoryRequest>, ownKey?: string) {
  const fields: { field: string; message: string }[] = []
  if (!sent.nameDe?.trim()) {
    fields.push({ field: 'nameDe', message: 'Bitte einen deutschen Namen angeben.' })
  }
  if (!sent.nameEn?.trim()) {
    fields.push({ field: 'nameEn', message: 'Bitte einen englischen Namen angeben.' })
  }
  if (fields.length > 0) {
    return problem(400, INVALID, fields)
  }
  const name = sent.nameDe?.trim().toLowerCase()
  if (name === 'versteckt') {
    return problem(400, 'Versteckte Abzeichen bilden von selbst eine eigene Kategorie.')
  }
  return db.categories.some(({ key, nameDe }) => key !== ownKey && nameDe.toLowerCase() === name)
    ? problem(409, 'Diese Kategorie gibt es schon.')
    : null
}

/** Schlüssel aus dem englischen Namen, bei Bedarf mit Zahl dahinter */
function categoryKey(nameEn: string): string {
  const ascii = nameEn.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
  const base = ascii.replace(/[^A-Z0-9]+/g, '_').replace(/^[^A-Z]+|_+$/g, '') || 'CATEGORY'
  let key = base
  for (let number = 2; db.categories.some((category) => category.key === key); number++) {
    key = `${base}_${String(number)}`
  }
  return key
}

function applyMilestone(milestone: MockMilestone, sent: Partial<MilestoneUpdateRequest>): void {
  const badge = sent.badgeCategory ?? null
  Object.assign(milestone, {
    type: sent.type ?? milestone.type,
    target: sent.target ?? TARGET_MIN,
    badgeCategory: badge,
    nameDe: badge ? (sent.nameDe?.trim() ?? null) : null,
    nameEn: badge ? (sent.nameEn?.trim() ?? null) : null,
    descriptionDe: sent.descriptionDe?.trim() || null,
    descriptionEn: sent.descriptionEn?.trim() || null,
    enabled: sent.enabled ?? false,
  })
}

/** Prüft Namen und Meilenstein eines Cosmetics wie `CosmeticAdminService` */
function cosmeticProblem(sent: Partial<CosmeticUpdateRequest>) {
  const fields: { field: string; message: string }[] = []
  for (const field of ['nameDe', 'nameEn'] as const) {
    const name = sent[field]?.trim() ?? ''
    if (name.length === 0 || name.length > NAME_MAX) {
      fields.push({ field, message: 'Bitte einen Namen mit höchstens 60 Zeichen angeben.' })
    }
  }
  if (fields.length > 0) {
    return problem(400, INVALID, fields)
  }
  const placement = placementProblem(sent.placement)
  if (placement) {
    return placement
  }
  // Ohne Meilenstein ist das Teil gesperrt, bis es verbunden wird
  if (
    sent.unlockType === 'MILESTONE' &&
    sent.milestoneKey &&
    !db.milestones.some((milestone) => milestone.key === sent.milestoneKey)
  ) {
    return problem(400, 'Diesen Meilenstein gibt es nicht.')
  }
  return null
}

function applyCosmetic(cosmetic: MockCosmetic, sent: Partial<CosmeticUpdateRequest>): void {
  const unlockType = sent.unlockType ?? cosmetic.unlockType
  Object.assign(cosmetic, {
    rarity: sent.rarity ?? cosmetic.rarity,
    unlockType,
    milestoneKey: unlockType === 'MILESTONE' ? sent.milestoneKey || null : null,
    nameDe: sent.nameDe?.trim() ?? cosmetic.nameDe,
    nameEn: sent.nameEn?.trim() ?? cosmetic.nameEn,
    enabled: sent.enabled ?? false,
    blocksHairBack: cosmetic.category === 'HAIR_FRONT' && (sent.blocksHairBack ?? false),
    // Wie im Backend: Merkmale nur bei Frisuren, ohne Angabe entfernt
    hair:
      cosmetic.category === 'HAIR_FRONT' && sent.hair
        ? { length: sent.hair.length, texture: sent.hair.texture ?? null, shape: sent.hair.shape }
        : null,
  })
  // Wie im Backend: nur Ebenen mit Reglern, Abstand nur bei zwei Hälften, ohne Angabe bleibt alles
  if (sent.placement && PLACEABLE.includes(cosmetic.category)) {
    cosmetic.placement = {
      ...sent.placement,
      spacing: WITH_SPACING.includes(cosmetic.category) ? sent.placement.spacing : 0,
    }
  }
}

/** Prüft die Feinjustierung wie die Bean Validation im Backend */
function placementProblem(placement: CosmeticPlacement | null | undefined) {
  if (!placement) {
    return null
  }
  const fields: { field: string; message: string }[] = []
  if (Math.abs(placement.height) > PLACEMENT_SHIFT_MAX) {
    fields.push({ field: 'placement.height', message: 'Die Höhe muss zwischen -60 und 60 liegen.' })
  }
  if (placement.size < PLACEMENT_SIZE_MIN || placement.size > PLACEMENT_SIZE_MAX) {
    fields.push({
      field: 'placement.size',
      message: 'Die Größe muss zwischen 40 und 200 Prozent liegen.',
    })
  }
  if (Math.abs(placement.spacing) > PLACEMENT_SHIFT_MAX) {
    fields.push({
      field: 'placement.spacing',
      message: 'Der Abstand muss zwischen -60 und 60 liegen.',
    })
  }
  return fields.length > 0 ? problem(400, INVALID, fields) : null
}

/** Setzt die Reihenfolge, wenn jeder Schlüssel genau einmal vorkommt; sonst `false` */
function reorder(items: { key: string; sortOrder: number }[], keys: string[]): boolean {
  const known = new Set(items.map((item) => item.key))
  if (keys.length !== items.length || new Set(keys).size !== keys.length) {
    return false
  }
  if (!keys.every((key) => known.has(key))) {
    return false
  }
  keys.forEach((key, index) => {
    const item = items.find((candidate) => candidate.key === key)
    if (item) {
      item.sortOrder = (index + 1) * STEP
    }
  })
  return true
}

/** Erkennt PNG und WebP an den ersten Bytes wie das Backend */
function imageType(bytes: Uint8Array): string | null {
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (png.every((value, index) => bytes[index] === value)) {
    return 'image/png'
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP' ? 'image/webp' : null
}

/** Bild als `data:`-Adresse, damit `<img>` und SVG-`<image>` es ohne Server laden */
function dataUrl(type: string, bytes: Uint8Array): string {
  let binary = ''
  for (const value of bytes) {
    binary += String.fromCharCode(value)
  }
  return `data:${type};base64,${btoa(binary)}`
}

/** Prüft ein hochgeladenes Bild wie `ImageFiles` im Backend und merkt es sich */
async function storeImage(
  item: { imageUrl: string | null },
  request: Request,
  response: () => AdminCosmetic | AdminMilestone,
): Promise<Response> {
  const bytes = new Uint8Array(await request.arrayBuffer())
  if (bytes.length > MAX_IMAGE_BYTES) {
    return problem(400, 'Das Bild darf höchstens 2 MB groß sein.')
  }
  const type = imageType(bytes)
  if (!type) {
    return problem(400, 'Bitte ein Bild als WebP oder PNG hochladen.')
  }
  item.imageUrl = dataUrl(type, bytes)
  return HttpResponse.json(response())
}

export const adminHandlers = [
  http.post('*/api/admin/auth/login', async ({ request }): Promise<Response> => {
    const sent = await body<LoginRequest>(request)
    if (
      sent.email?.trim().toLowerCase() !== MOCK_ADMIN_EMAIL ||
      sent.password !== MOCK_ADMIN_PASSWORD
    ) {
      return problem(401, 'E-Mail oder Passwort falsch.')
    }
    return HttpResponse.json<AdminToken>({
      accessToken: ADMIN_TOKEN,
      accessTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    })
  }),

  http.get(
    '*/api/admin/milestones',
    admin(() => HttpResponse.json(milestoneList())),
  ),
  http.post(
    '*/api/admin/milestones',
    admin(async ({ request }) => {
      const sent = await body<MilestoneCreateRequest>(request)
      if (!sent.key || !MILESTONE_KEY.test(sent.key)) {
        return problem(400, INVALID, [
          {
            field: 'key',
            message:
              'Bitte einen Schlüssel aus Großbuchstaben, Ziffern und Unterstrichen angeben, z. B. MOVIES_250.',
          },
        ])
      }
      const invalid = milestoneProblem(sent)
      if (invalid) {
        return invalid
      }
      if (db.milestones.some((milestone) => milestone.key === sent.key)) {
        return problem(409, 'Diesen Schlüssel gibt es schon.')
      }
      const milestone: MockMilestone = {
        key: sent.key,
        type: 'MOVIES_WATCHED',
        target: TARGET_MIN,
        badgeCategory: null,
        nameDe: null,
        nameEn: null,
        descriptionDe: null,
        descriptionEn: null,
        imageUrl: null,
        hidden: false,
        enabled: false,
        sortOrder: Math.max(0, ...db.milestones.map((item) => item.sortOrder)) + STEP,
        fromSheet: false,
      }
      applyMilestone(milestone, sent)
      db.milestones.push(milestone)
      return HttpResponse.json(milestoneResponse(milestone), {
        status: 201,
        headers: { Location: `/api/admin/milestones/${milestone.key}` },
      })
    }),
  ),
  http.put(
    '*/api/admin/milestones/order',
    admin(async ({ request }) => {
      const sent = await body<{ keys: string[] }>(request)
      return reorder(db.milestones, sent.keys ?? [])
        ? HttpResponse.json(milestoneList())
        : problem(400, 'Bitte jeden Meilenstein genau einmal angeben.')
    }),
  ),
  http.put<{ key: string }>(
    '*/api/admin/milestones/:key/image',
    admin<{ key: string }>(({ request, params }) => {
      const milestone = db.milestones.find((candidate) => candidate.key === params.key)
      return milestone
        ? storeImage(milestone, request, () => milestoneResponse(milestone))
        : problem(404, 'Diesen Meilenstein gibt es nicht.')
    }),
  ),
  http.delete<{ key: string }>(
    '*/api/admin/milestones/:key/image',
    admin<{ key: string }>(({ params }) => {
      const milestone = db.milestones.find((candidate) => candidate.key === params.key)
      if (!milestone?.imageUrl) {
        return problem(404, 'Für diesen Meilenstein wurde kein Icon hochgeladen.')
      }
      milestone.imageUrl = null
      return new HttpResponse(null, { status: 204 })
    }),
  ),
  http.put<{ key: string }>(
    '*/api/admin/milestones/:key',
    admin<{ key: string }>(async ({ request, params }) => {
      const milestone = db.milestones.find((candidate) => candidate.key === params.key)
      if (!milestone) {
        return problem(404, 'Diesen Meilenstein gibt es nicht.')
      }
      const sent = await body<MilestoneUpdateRequest>(request)
      const { fromSheet } = milestone
      if (fromSheet && (sent.type !== milestone.type || sent.target !== milestone.target)) {
        return problem(400, 'Regel und Zielwert dieses Meilensteins kommen aus dem Google Sheet.')
      }
      const invalid = milestoneProblem(sent, fromSheet)
      if (invalid) {
        return invalid
      }
      applyMilestone(milestone, sent)
      return HttpResponse.json(milestoneResponse(milestone))
    }),
  ),
  http.delete<{ key: string }>(
    '*/api/admin/milestones/:key',
    admin<{ key: string }>(({ params }) => {
      const milestone = db.milestones.find((candidate) => candidate.key === params.key)
      if (!milestone) {
        return problem(404, 'Diesen Meilenstein gibt es nicht.')
      }
      const response = milestoneResponse(milestone)
      if (response.reachedBy > 0 || response.rewards.length > 0) {
        return problem(
          409,
          'Dieser Meilenstein ist schon erreicht oder schaltet Teile frei. Schalte ihn stattdessen aus.',
        )
      }
      db.milestones = db.milestones.filter((candidate) => candidate !== milestone)
      return new HttpResponse(null, { status: 204 })
    }),
  ),

  http.get(
    '*/api/admin/badge-categories',
    admin(() => HttpResponse.json(categoryList())),
  ),
  http.post(
    '*/api/admin/badge-categories',
    admin(async ({ request }) => {
      const sent = await body<BadgeCategoryRequest>(request)
      const invalid = categoryProblem(sent)
      if (invalid) {
        return invalid
      }
      const nameEn = sent.nameEn?.trim() ?? ''
      const category: MockCategory = {
        key: categoryKey(nameEn),
        nameDe: sent.nameDe?.trim() ?? '',
        nameEn,
        sortOrder: Math.max(0, ...db.categories.map((item) => item.sortOrder)) + STEP,
      }
      db.categories.push(category)
      return HttpResponse.json(categoryResponse(category), { status: 201 })
    }),
  ),
  http.put(
    '*/api/admin/badge-categories/order',
    admin(async ({ request }) => {
      const sent = await body<{ keys: string[] }>(request)
      return reorder(db.categories, sent.keys ?? [])
        ? HttpResponse.json(categoryList())
        : problem(400, 'Bitte jede Kategorie genau einmal angeben.')
    }),
  ),
  http.put<{ key: string }>(
    '*/api/admin/badge-categories/:key',
    admin<{ key: string }>(async ({ request, params }) => {
      const category = db.categories.find((candidate) => candidate.key === params.key)
      if (!category) {
        return problem(404, 'Diese Kategorie gibt es nicht.')
      }
      const sent = await body<BadgeCategoryRequest>(request)
      const invalid = categoryProblem(sent, category.key)
      if (invalid) {
        return invalid
      }
      category.nameDe = sent.nameDe?.trim() ?? ''
      category.nameEn = sent.nameEn?.trim() ?? ''
      return HttpResponse.json(categoryResponse(category))
    }),
  ),
  http.delete<{ key: string }>(
    '*/api/admin/badge-categories/:key',
    admin<{ key: string }>(({ params }) => {
      const category = db.categories.find((candidate) => candidate.key === params.key)
      if (!category) {
        return problem(404, 'Diese Kategorie gibt es nicht.')
      }
      if (categoryResponse(category).milestones > 0) {
        return problem(409, 'In dieser Kategorie sind noch Meilensteine. Verschiebe sie zuerst.')
      }
      db.categories = db.categories.filter((candidate) => candidate !== category)
      return new HttpResponse(null, { status: 204 })
    }),
  ),

  http.get(
    '*/api/admin/cosmetics',
    admin(() => HttpResponse.json(cosmeticList())),
  ),
  http.post(
    '*/api/admin/cosmetics',
    admin(async ({ request }) => {
      const sent = await body<CosmeticCreateRequest>(request)
      if (!sent.key || !COSMETIC_KEY.test(sent.key)) {
        return problem(400, INVALID, [
          {
            field: 'key',
            message:
              'Bitte einen Schlüssel aus Kleinbuchstaben, Ziffern und Unterstrichen angeben, z. B. hair_popcorn_bun.',
          },
        ])
      }
      if (!sent.category) {
        return problem(400, INVALID, [{ field: 'category', message: 'Bitte eine Ebene wählen.' }])
      }
      const invalid = cosmeticProblem(sent)
      if (invalid) {
        return invalid
      }
      if (db.cosmetics.some((cosmetic) => cosmetic.key === sent.key)) {
        return problem(409, 'Diesen Schlüssel gibt es schon.')
      }
      const category: CosmeticCategory = sent.category
      const siblings = db.cosmetics.filter((cosmetic) => cosmetic.category === category)
      const cosmetic: MockCosmetic = {
        key: sent.key,
        category,
        rarity: 'COMMON',
        unlockType: 'STARTER',
        milestoneKey: null,
        nameDe: '',
        nameEn: '',
        enabled: false,
        sortOrder: Math.max(0, ...siblings.map((item) => item.sortOrder)) + STEP,
        imageUrl: null,
        blocksHairBack: false,
        hair: null,
        placement: { ...AS_DRAWN },
      }
      applyCosmetic(cosmetic, sent)
      db.cosmetics.push(cosmetic)
      return HttpResponse.json(cosmeticResponse(cosmetic), {
        status: 201,
        headers: { Location: `/api/admin/cosmetics/${cosmetic.key}` },
      })
    }),
  ),
  http.put(
    '*/api/admin/cosmetics/order',
    admin(async ({ request }) => {
      const sent = await body<{ category: CosmeticCategory; keys: string[] }>(request)
      const siblings = db.cosmetics.filter((cosmetic) => cosmetic.category === sent.category)
      return reorder(siblings, sent.keys ?? [])
        ? HttpResponse.json(cosmeticList())
        : problem(400, 'Bitte jedes Teil dieser Ebene genau einmal angeben.')
    }),
  ),
  http.put<{ key: string }>(
    '*/api/admin/cosmetics/:key/image',
    admin<{ key: string }>(async ({ request, params }) => {
      const cosmetic = db.cosmetics.find((candidate) => candidate.key === params.key)
      if (!cosmetic) {
        return problem(404, 'Dieses Teil gibt es nicht.')
      }
      return storeImage(cosmetic, request, () => cosmeticResponse(cosmetic))
    }),
  ),
  http.delete<{ key: string }>(
    '*/api/admin/cosmetics/:key/image',
    admin<{ key: string }>(({ params }) => {
      const cosmetic = db.cosmetics.find((candidate) => candidate.key === params.key)
      if (!cosmetic?.imageUrl) {
        return problem(404, 'Für dieses Teil wurde kein Bild hochgeladen.')
      }
      cosmetic.imageUrl = null
      return new HttpResponse(null, { status: 204 })
    }),
  ),
  http.put<{ key: string }>(
    '*/api/admin/cosmetics/:key',
    admin<{ key: string }>(async ({ request, params }) => {
      const cosmetic = db.cosmetics.find((candidate) => candidate.key === params.key)
      if (!cosmetic) {
        return problem(404, 'Dieses Teil gibt es nicht.')
      }
      const sent = await body<CosmeticUpdateRequest>(request)
      const invalid = cosmeticProblem(sent)
      if (invalid) {
        return invalid
      }
      applyCosmetic(cosmetic, sent)
      return HttpResponse.json(cosmeticResponse(cosmetic))
    }),
  ),
]
