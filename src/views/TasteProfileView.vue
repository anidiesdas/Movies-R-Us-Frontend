<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import type { TasteProfile } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import EmptyState from '@/components/EmptyState.vue'
import TasteBalance from '@/components/TasteBalance.vue'
import TasteCloud from '@/components/TasteCloud.vue'
import TasteCredits from '@/components/TasteCredits.vue'
import TastePosterStack, { type StackMovie } from '@/components/TastePosterStack.vue'
import TasteSpotlight from '@/components/TasteSpotlight.vue'
import TasteTimeline from '@/components/TasteTimeline.vue'
import {
  favourite,
  isTasteChapter,
  TASTE_CHAPTERS,
  type TasteChapter,
} from '@/composables/useTaste'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { useHeadingLevels } from '@/composables/useNestedPage'
import { t } from '@/i18n'
import { useEntriesStore } from '@/stores/entries'
import { useTasteStore } from '@/stores/taste'

/**
 * „Dein Geschmack“: das Geschmacksprofil in fünf Kapiteln zum Durchklicken. Das Kapitel steht in
 * der Adresse (`?chapter=genres`), damit Zurück im Browser und geteilte Links es behalten.
 */
const taste = useTasteStore()
const heading = useHeadingLevels()
const entries = useEntriesStore()
const route = useRoute()
const router = useRouter()
const id = useId()
/** Ab dieser Breite stehen die Kapitel links untereinander, wie im Stil unten */
const stacked = useMediaQuery('(width >= 64rem)')

const loading = ref(true)
const error = ref(false)
/** Richtung des Wechsels, damit das neue Kapitel von der passenden Seite hereinschiebt */
const direction = ref<'forward' | 'back'>('forward')
const selectedGenre = ref<string | null>(null)
const tabs = ref<HTMLButtonElement[]>([])

const chapter = computed<TasteChapter>(() =>
  isTasteChapter(route.query.chapter) ? route.query.chapter : 'overview',
)
const index = computed(() => TASTE_CHAPTERS.indexOf(chapter.value))
const previous = computed(() => TASTE_CHAPTERS[index.value - 1] ?? null)
const next = computed(() => TASTE_CHAPTERS[index.value + 1] ?? null)

const profile = computed(() => taste.profile)

const isEmpty = computed(() => {
  const value = profile.value
  if (!value) {
    return false
  }
  return countedMovies(value) === 0 || value.genres.length === 0
})

/** Wie viele Einträge in das Profil eingeflossen sind */
function countedMovies(value: TasteProfile): number {
  const { rated, unrated, watchlist } = value.basedOn
  return rated + unrated + watchlist
}

/**
 * Leer trotz Einträgen heißt: alle Bewertungen liegen bei 5 Punkten und heben sich auf. Dann soll
 * die Seite nicht zum ersten Eintragen einladen, sondern zu deutlicheren Bewertungen.
 */
const emptyText = computed(() =>
  profile.value && countedMovies(profile.value) > 0 ? t.taste.neutral : t.taste.empty,
)

const basis = computed(() => {
  const value = profile.value?.basedOn
  if (!value) {
    return []
  }
  return (['rated', 'unrated', 'watchlist'] as const)
    .filter((key) => value[key] > 0)
    .map((key) => ({ key, text: t.taste.basis[key](value[key]) }))
})

/** Satzteile für „Du stehst auf Science-Fiction, am liebsten aus den 2010ern, und Nolan …“ */
const sentence = computed(() => {
  const value = profile.value
  if (!value) {
    return null
  }
  const genre = favourite(value.genres)
  if (!genre) {
    return null
  }
  const decade = favourite(value.decades)
  const person = favourite(value.directors) ?? favourite(value.actors)
  return {
    genre: genre.name,
    decade: decade ? t.taste.decadeDative(Number(decade.key)) : null,
    person: person?.name ?? null,
  }
})

/** Höchstens so viele eigene Poster im Stapel neben der Überschrift */
const STACK_SIZE = 3

/** Ab dieser Bewertung hebt ein Film den Geschmack; darunter zieht er ihn nach unten (`(P − 5) / 5`) */
const NEUTRAL_RATING = 5

/**
 * Die Filme, die den Geschmack am meisten prägen: gesehene mit einer Bewertung über 5 Punkten,
 * die höchste zuerst, dann gesehene ohne Bewertung, dann die Watchlist. Schlecht bewertete Filme
 * stehen nicht im Stapel, auch wenn es sonst wenige Filme gibt.
 */
const stack = computed<StackMovie[]>(() =>
  [
    ...entries.watched
      .filter((entry) => entry.rating !== null && entry.rating > NEUTRAL_RATING)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)),
    ...entries.watched.filter((entry) => entry.rating === null),
    ...entries.watchlist,
  ]
    .flatMap((entry) =>
      entry.movie
        ? [{ tmdbId: entry.tmdbId, title: entry.movie.title, posterUrl: entry.movie.posterUrl }]
        : [],
    )
    .slice(0, STACK_SIZE),
)

async function load(): Promise<void> {
  loading.value = true
  error.value = false
  try {
    const value: TasteProfile = await taste.load()
    selectedGenre.value = favourite(value.genres)?.key ?? null
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void load()
  if (!entries.loaded && !entries.loading) {
    void entries.loadAll()
  }
})

watch(index, (current, before) => {
  direction.value = current >= before ? 'forward' : 'back'
})

function chapterLink(target: TasteChapter) {
  return { query: target === 'overview' ? {} : { chapter: target } }
}

function go(target: TasteChapter): void {
  void router.replace(chapterLink(target))
}

async function focusTab(position: number): Promise<void> {
  const count = TASTE_CHAPTERS.length
  const target = TASTE_CHAPTERS[(position + count) % count]
  if (!target) {
    return
  }
  go(target)
  await nextTick()
  tabs.value.find((tab) => tab.id === tabId(target))?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  const targets: Record<string, number> = {
    ArrowRight: index.value + 1,
    ArrowLeft: index.value - 1,
    Home: 0,
    End: TASTE_CHAPTERS.length - 1,
    // Nur untereinander: am Handy sollen Pfeil hoch und runter weiter die Seite scrollen
    ...(stacked.value ? { ArrowDown: index.value + 1, ArrowUp: index.value - 1 } : {}),
  }
  const target = targets[event.key]
  if (target !== undefined) {
    event.preventDefault()
    void focusTab(target)
  }
}

function tabId(target: TasteChapter): string {
  return `${id}-tab-${target}`
}

const panelId = computed(() => `${id}-panel`)

function selectGenre(key: string): void {
  selectedGenre.value = selectedGenre.value === key ? null : key
}
</script>

<template>
  <div class="taste-profile">
    <header class="taste-profile__head">
      <component :is="heading.title" class="taste-profile__title">{{ t.taste.title }}</component>
      <div class="taste-profile__heading">
        <p class="taste-profile__intro">{{ t.taste.intro }}</p>
        <p class="taste-profile__private">
          <AppIcon name="lock" :size="14" />
          {{ t.taste.private }}
        </p>
      </div>
      <TastePosterStack v-if="profile && !isEmpty" :movies="stack" class="taste-profile__posters" />
    </header>

    <p v-if="loading && !profile" class="taste-profile__status" role="status">
      {{ t.taste.loading }}
    </p>

    <div v-else-if="error" class="taste-profile__error card" role="alert">
      <p>{{ t.taste.error }}</p>
      <button type="button" class="button" @click="load">
        <AppIcon name="reset" :size="16" />
        {{ t.taste.retry }}
      </button>
    </div>

    <EmptyState v-else-if="profile && isEmpty" :text="emptyText">
      <div class="taste-profile__empty-actions">
        <RouterLink :to="{ name: 'home' }" class="button button--primary">
          <AppIcon name="search" :size="16" />
          {{ t.taste.emptySearch }}
        </RouterLink>
        <RouterLink :to="{ name: 'list' }" class="button">
          <AppIcon name="film" :size="16" />
          {{ t.taste.emptyList }}
        </RouterLink>
      </div>
    </EmptyState>

    <div v-else-if="profile" class="taste-profile__body">
      <div
        class="taste-profile__chapters"
        role="tablist"
        :aria-label="t.taste.chaptersLabel"
        :aria-orientation="stacked ? 'vertical' : 'horizontal'"
      >
        <button
          v-for="(item, position) in TASTE_CHAPTERS"
          :id="tabId(item)"
          :key="item"
          ref="tabs"
          type="button"
          role="tab"
          class="taste-profile__chapter"
          :class="{
            'taste-profile__chapter--active': item === chapter,
            'taste-profile__chapter--done': position < index,
          }"
          :aria-selected="item === chapter"
          :aria-controls="panelId"
          :tabindex="item === chapter ? 0 : -1"
          @click="go(item)"
          @keydown="onKeydown"
        >
          <span class="taste-profile__chapter-number" aria-hidden="true">{{ position + 1 }}</span>
          <span class="taste-profile__chapter-name">{{ t.taste.chapters[item] }}</span>
        </button>
      </div>

      <div
        :id="panelId"
        class="taste-profile__stage card"
        role="tabpanel"
        :aria-labelledby="tabId(chapter)"
        tabindex="0"
      >
        <Transition :name="`taste-profile-${direction}`" mode="out-in">
          <section v-if="chapter === 'overview'" key="overview" class="taste-profile__panel">
            <p v-if="sentence" class="taste-profile__sentence">
              {{ t.taste.sentence.start
              }}<mark class="taste-profile__mark">{{ sentence.genre }}</mark
              ><template v-if="sentence.decade"
                >{{ t.taste.sentence.decade
                }}<mark class="taste-profile__mark">{{ sentence.decade }}</mark></template
              ><template v-if="sentence.person"
                >{{ t.taste.sentence.person
                }}<mark class="taste-profile__mark">{{ sentence.person }}</mark
                >{{ t.taste.sentence.end }}</template
              ><template v-else>{{ t.taste.sentence.stop }}</template>
            </p>
            <p v-else class="taste-profile__sentence taste-profile__sentence--blank">
              {{ t.taste.sentence.blank }}
            </p>
            <div class="taste-profile__basis">
              <span class="taste-profile__basis-label">{{ t.taste.basisLabel }}</span>
              <ul class="taste-profile__basis-list">
                <li v-for="item in basis" :key="item.key" class="chip">{{ item.text }}</li>
              </ul>
            </div>
            <component :is="heading.section" class="section-title">{{
              t.taste.spotlight.title
            }}</component>
            <p class="taste-profile__hint">{{ t.taste.spotlight.hint }}</p>
            <TasteSpotlight
              :genres="profile.genres"
              :selected="selectedGenre"
              @select="selectGenre"
            />
          </section>

          <section v-else-if="chapter === 'genres'" key="genres" class="taste-profile__panel">
            <component :is="heading.section" class="section-title">{{
              t.taste.genres.title
            }}</component>
            <p class="taste-profile__hint">{{ t.taste.genres.hint }}</p>
            <TasteBalance
              :genres="profile.genres"
              :selected="selectedGenre"
              @select="selectGenre"
            />
          </section>

          <section v-else-if="chapter === 'decades'" key="decades" class="taste-profile__panel">
            <component :is="heading.section" class="section-title">{{
              t.taste.decades.title
            }}</component>
            <p class="taste-profile__hint">{{ t.taste.decades.hint }}</p>
            <TasteTimeline :decades="profile.decades" />
          </section>

          <section v-else-if="chapter === 'keywords'" key="keywords" class="taste-profile__panel">
            <component :is="heading.section" class="section-title">{{
              t.taste.keywords.title
            }}</component>
            <p class="taste-profile__hint">{{ t.taste.keywords.hint }}</p>
            <TasteCloud :keywords="profile.keywords" />
          </section>

          <section v-else key="people" class="taste-profile__panel">
            <component :is="heading.section" class="section-title">{{
              t.taste.people.title
            }}</component>
            <p class="taste-profile__hint">{{ t.taste.people.hint }}</p>
            <TasteCredits :directors="profile.directors" :actors="profile.actors" />
          </section>
        </Transition>
      </div>

      <nav class="taste-profile__pager" :aria-label="t.taste.chaptersLabel">
        <RouterLink
          v-if="previous"
          :to="chapterLink(previous)"
          replace
          class="button taste-profile__previous"
          :aria-label="t.taste.previous(t.taste.chapters[previous])"
        >
          <AppIcon name="back" :size="16" />
          {{ t.taste.chapters[previous] }}
        </RouterLink>
        <ol class="taste-profile__dots" aria-hidden="true">
          <li
            v-for="(item, position) in TASTE_CHAPTERS"
            :key="item"
            class="taste-profile__dot"
            :class="{ 'taste-profile__dot--active': position === index }"
          />
        </ol>
        <RouterLink
          v-if="next"
          :to="chapterLink(next)"
          replace
          class="button button--primary taste-profile__next"
          :aria-label="t.taste.next(t.taste.chapters[next])"
        >
          {{ t.taste.chapters[next] }}
          <AppIcon name="back" :size="16" class="taste-profile__forward" />
        </RouterLink>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.taste-profile {
  display: grid;
  gap: 1.25rem;
}

.taste-profile__body {
  display: grid;
  gap: 1.25rem;
}

.taste-profile__head {
  position: relative;
  display: grid;
  grid-template-areas:
    'title title'
    'text posters';
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.75rem 1rem;
  align-items: center;
  padding-block: 0.5rem 0.75rem;
}

.taste-profile__posters {
  grid-area: posters;
  margin-inline: 1.25rem;
}

/* Ab Tablet-Breite steht der Stapel neben Überschrift und Text */
@media (width >= 40rem) {
  .taste-profile__head {
    grid-template-areas:
      'title posters'
      'text posters';
    align-items: end;
  }

  /* Die gedrehten Poster ragen seitlich heraus und sollen trotzdem im Seitenrand bleiben */
  .taste-profile__posters {
    margin-inline-end: 2.5rem;
  }
}

/* Weicher Lichtschein hinter dem Posterstapel, gibt dem Kopf Tiefe */
.taste-profile__head::before {
  position: absolute;
  inset: -2rem -1rem auto 35%;
  z-index: -1;
  block-size: 14rem;
  pointer-events: none;
  content: '';
  background: radial-gradient(
    closest-side,
    color-mix(in sRGB, var(--color-accent) 45%, transparent),
    transparent
  );
  opacity: 60%;
  filter: blur(1.5rem);
}

.taste-profile__heading {
  display: grid;
  grid-area: text;
  gap: 0.375rem;
  align-self: start;
}

.taste-profile__title {
  grid-area: title;
  font-size: 2rem;
}

.taste-profile__intro {
  color: var(--color-text-muted);
}

.taste-profile__private {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.taste-profile__status {
  color: var(--color-text-muted);
}

.taste-profile__error {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.taste-profile__empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: center;
}

/* Kapitel als Stufen: erledigte füllen sich, das aktive leuchtet */
.taste-profile__chapters {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.375rem;
}

.taste-profile__chapter {
  display: grid;
  gap: 0.25rem;
  justify-items: center;
  min-block-size: 3.5rem;
  padding: 0.5rem 0.25rem;
  font: inherit;
  color: var(--color-text-muted);
  cursor: pointer;
  background-color: var(--color-surface-raised);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-field);
  transition:
    background-color var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-out);
}

.taste-profile__chapter:hover {
  border-color: var(--color-primary);
  transform: translateY(-1px);
}

.taste-profile__chapter:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.taste-profile__chapter--done {
  color: var(--color-text);
  border-color: var(--color-primary-300);
}

.taste-profile__chapter--active {
  color: var(--color-on-primary);
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.taste-profile__chapter-number {
  display: grid;
  place-items: center;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  font-size: 0.8125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  border: 2px solid currentColor;
  border-radius: 50%;
}

.taste-profile__chapter--active .taste-profile__chapter-number {
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-color: var(--color-accent);
}

.taste-profile__chapter-name {
  max-inline-size: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.8125rem;
  font-weight: 700;
  white-space: nowrap;
}

@media (width < 36rem) {
  /* Am Handy nennen nur die Nummern das Kapitel; der Name bleibt für Screenreader im Reiter */
  .taste-profile__chapter-name {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .taste-profile__chapter--active .taste-profile__chapter-name {
    position: static;
    inline-size: auto;
    block-size: auto;
    clip-path: none;
  }

  .taste-profile__chapters {
    grid-template-columns: repeat(5, auto);
    justify-content: space-between;
  }

  .taste-profile__chapter {
    position: relative;
    min-inline-size: 2.75rem;
    padding-inline: 0.5rem;
  }
}

/* Am breiten Bildschirm stehen die Kapitel links untereinander, der Inhalt füllt den Rest */
@media (width >= 64rem) {
  .taste-profile__body {
    grid-template-areas:
      'chapters stage'
      '. pager';
    grid-template-columns: 15rem minmax(0, 1fr);
  }

  .taste-profile__chapters {
    grid-area: chapters;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
    align-self: start;
  }

  .taste-profile__chapter {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.75rem;
    place-items: center start;
    padding: 0.5rem 1rem;
  }

  .taste-profile__chapter-name {
    font-size: 1rem;
  }

  .taste-profile__stage {
    grid-area: stage;
  }

  .taste-profile__pager {
    grid-area: pager;
  }
}

.taste-profile__stage {
  overflow: hidden;
}

.taste-profile__stage:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

.taste-profile__panel {
  display: grid;
  gap: 0.75rem;
}

.taste-profile__panel > .section-title {
  margin-block: 0.5rem 0;
}

.taste-profile__sentence {
  font-family: var(--font-display);
  font-size: clamp(1.375rem, 4.5vw, 2rem);
  line-height: 1.3;
  text-wrap: pretty;
}

.taste-profile__sentence--blank {
  font-family: var(--font-sans);
  font-size: 1.125rem;
  color: var(--color-text-muted);
}

.taste-profile__mark {
  padding-inline: 0.25em;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: 0.3em;
  box-decoration-break: clone;
}

.taste-profile__basis {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.taste-profile__basis-label {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.taste-profile__basis-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  padding: 0;
  font-variant-numeric: tabular-nums;
  list-style: none;
}

.taste-profile__hint {
  color: var(--color-text-muted);
}

.taste-profile__pager {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 0.75rem;
  align-items: center;
}

.taste-profile__previous {
  justify-self: start;
}

.taste-profile__next {
  grid-column: 3;
  justify-self: end;
}

.taste-profile__forward {
  transform: scaleX(-1);
}

.taste-profile__dots {
  display: flex;
  grid-column: 2;
  gap: 0.375rem;
  padding: 0;
  list-style: none;
}

/* Der aktive Punkt wird per `transform` breiter, die Breite im Layout bleibt gleich */
.taste-profile__dot {
  inline-size: 1rem;
  block-size: 0.5rem;
  background-color: var(--color-border-field);
  border-radius: var(--radius-button);
  transform: scaleX(0.5);
  transition:
    transform var(--duration-base) var(--ease-out),
    background-color var(--duration-base) ease;
}

.taste-profile__dot--active {
  background-color: var(--color-primary);
  transform: scaleX(1.5);
}

@media (width < 36rem) {
  .taste-profile__pager {
    grid-template-columns: 1fr 1fr;
  }

  .taste-profile__dots {
    display: none;
  }

  .taste-profile__next {
    grid-column: 2;
  }
}

/* Kapitelwechsel: vorwärts schiebt das neue Kapitel von rechts herein, zurück von links */
.taste-profile-forward-enter-active,
.taste-profile-forward-leave-active,
.taste-profile-back-enter-active,
.taste-profile-back-leave-active {
  transition:
    opacity var(--duration-base) var(--ease-out),
    transform var(--duration-base) var(--ease-out);
}

.taste-profile-forward-enter-from,
.taste-profile-back-leave-to {
  opacity: 0%;
  transform: translateX(2rem);
}

.taste-profile-forward-leave-to,
.taste-profile-back-enter-from {
  opacity: 0%;
  transform: translateX(-2rem);
}

/* Weniger Bewegung: Kapitel wechseln ohne Schieben, Knöpfe heben sich nicht */
@media (prefers-reduced-motion: reduce) {
  .taste-profile__chapter,
  .taste-profile__dot,
  .taste-profile-forward-enter-active,
  .taste-profile-forward-leave-active,
  .taste-profile-back-enter-active,
  .taste-profile-back-leave-active {
    transition: none;
  }

  .taste-profile__chapter:hover {
    transform: none;
  }
}
</style>
