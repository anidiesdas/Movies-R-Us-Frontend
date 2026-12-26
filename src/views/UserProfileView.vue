<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import type { ProfileComment } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'
import MovieCard from '@/components/MovieCard.vue'
import PersonAvatar from '@/components/PersonAvatar.vue'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { formatDate, formatDay } from '@/composables/useFormat'
import { useFormErrors } from '@/composables/useFormErrors'
import { atName } from '@/composables/useUsername'
import { localName, t } from '@/i18n'
import { useSocialStore } from '@/stores/social'

const props = defineProps<{ username: string }>()

const social = useSocialStore()
const posters = useBrokenImages()

/** Wie im Backend: ein Kommentar hat höchstens 500 Zeichen */
const MAX_COMMENT_LENGTH = 500

watch(
  () => props.username,
  (username) => void social.load(username),
  { immediate: true },
)

const profile = computed(() => social.profile)
const name = computed(() => atName(profile.value?.username ?? props.username))
const isSelf = computed(() => profile.value?.friendship === 'SELF')
/** Gesehen, aber noch ohne Sterne; nur auf dem eigenen Profil ein Hinweis mit Link zum Bewerten */
const unratedCount = computed(() => {
  const value = profile.value?.counts
  return isSelf.value && value ? Math.max(0, value.watched - value.rated) : 0
})
const canComment = computed(
  () => profile.value?.friendship === 'SELF' || profile.value?.friendship === 'FRIENDS',
)
const year = new Date().getFullYear()

/** Breite der Genre-Balken im Verhältnis zum meistgesehenen Genre */
const maxGenreCount = computed(() =>
  Math.max(1, ...(profile.value?.topGenres.map((genre) => genre.count) ?? [])),
)

const counts = computed(() => {
  const value = profile.value?.counts
  if (!value) {
    return []
  }
  return [
    { key: 'watched', label: t.userProfile.counts.watched, value: value.watched },
    { key: 'watchlist', label: t.userProfile.counts.watchlist, value: value.watchlist },
    { key: 'rated', label: t.userProfile.counts.rated, value: value.rated },
    { key: 'badges', label: t.userProfile.counts.badges, value: value.badges },
    { key: 'friends', label: t.userProfile.counts.friends, value: value.friends },
    { key: 'comments', label: t.userProfile.counts.comments, value: value.comments },
  ]
})

const stats = computed(() => {
  const value = profile.value?.stats
  if (!value) {
    return []
  }
  return [
    { key: 'year', label: t.userProfile.stats.watchedThisYear(year), value: value.watchedThisYear },
    {
      key: 'rating',
      label: t.userProfile.stats.averageRating,
      value:
        value.averageRating === null ? t.userProfile.noValue : formatRating(value.averageRating),
    },
    {
      key: 'hours',
      label: t.userProfile.stats.hours,
      value: t.userProfile.hours(value.minutesWatched),
    },
    { key: 'rewatches', label: t.userProfile.stats.rewatches, value: value.rewatches },
  ]
})

/** Anteil am Weg zum nächsten Level, für den Balken unter dem Level */
const levelPercent = computed(() => {
  const progress = profile.value?.progress
  if (!progress || progress.nextLevelXp === null) {
    return 100
  }
  const span = progress.nextLevelXp - progress.levelXp
  return Math.round(((progress.xp - progress.levelXp) / span) * 100)
})

function formatRating(value: number): string {
  return value.toFixed(1).replace('.', ',')
}

const confirmUnfriend = ref(false)

async function unfriend(): Promise<void> {
  await social.removeFriend()
  confirmUnfriend.value = false
}

const comment = ref('')
const commentErrors = useFormErrors()
const commentBusy = ref(false)

async function sendComment(): Promise<void> {
  if (commentBusy.value || !comment.value.trim()) {
    return
  }
  commentBusy.value = true
  commentErrors.reset()
  try {
    await social.addComment(comment.value.trim())
    comment.value = ''
  } catch (error) {
    commentErrors.capture(error)
  } finally {
    commentBusy.value = false
  }
}

const toDelete = ref<ProfileComment | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

async function deleteComment(): Promise<void> {
  if (!toDelete.value) {
    return
  }
  deleteBusy.value = true
  deleteError.value = null
  try {
    await social.removeComment(toDelete.value.id)
    toDelete.value = null
  } catch (error) {
    deleteError.value = error instanceof Error ? error.message : t.common.unknownError
    toDelete.value = null
  } finally {
    deleteBusy.value = false
  }
}
</script>

<template>
  <div class="user-profile">
    <p v-if="social.loading && !profile" class="user-profile__loading">{{ t.common.loading }}</p>

    <section v-else-if="social.status === 404" class="user-profile__missing">
      <EmptyState :text="t.userProfile.notFound" />
      <p class="user-profile__muted">{{ t.userProfile.notFoundHint }}</p>
      <RouterLink :to="{ name: 'home' }" class="button button--primary">
        {{ t.notFound.home }}
      </RouterLink>
    </section>

    <div v-else-if="social.error && !profile" class="notice notice--error" role="alert">
      {{ social.error }}
      <button
        type="button"
        class="button button--ghost button--small"
        @click="social.load(username)"
      >
        {{ t.common.retry }}
      </button>
    </div>

    <template v-else-if="profile">
      <header class="user-profile__hero">
        <PersonAvatar :name="profile.username" :avatar="profile.avatar" size="xlarge" />
        <div class="user-profile__identity">
          <h1 class="user-profile__name">{{ name }}</h1>
          <p class="user-profile__bio" :class="{ 'user-profile__bio--empty': !profile.bio }">
            {{ profile.bio || t.userProfile.noBio }}
          </p>
          <p class="user-profile__muted">
            <time :datetime="profile.createdAt">
              {{ t.profile.memberSince(formatDate(profile.createdAt)) }}
            </time>
          </p>
        </div>

        <div class="user-profile__aside">
          <component
            :is="isSelf ? RouterLink : 'div'"
            v-bind="isSelf ? { to: { name: 'progress' } } : {}"
            class="user-profile__level"
          >
            <span class="user-profile__level-ring" aria-hidden="true">
              {{ profile.progress.level }}
            </span>
            <span class="user-profile__level-text">
              <strong>{{ t.userProfile.level(profile.progress.level) }}</strong>
              <span>{{ t.userProfile.xp(profile.progress.xp) }}</span>
              <span class="user-profile__level-bar" aria-hidden="true">
                <span
                  class="user-profile__level-fill"
                  :style="{ inlineSize: `${String(levelPercent)}%` }"
                />
              </span>
              <span class="user-profile__muted">
                {{ t.userProfile.world(profile.progress.worldName) }}
              </span>
            </span>
          </component>

          <div class="user-profile__actions">
            <RouterLink v-if="isSelf" :to="{ name: 'profile' }" class="button button--ghost">
              <AppIcon name="edit" :size="18" />
              {{ t.userProfile.edit }}
            </RouterLink>
            <button
              v-else-if="profile.friendship === 'NONE'"
              type="button"
              class="button button--primary"
              :disabled="social.friendBusy"
              @click="social.addFriend()"
            >
              <AppIcon name="plus" :size="18" />
              {{ t.userProfile.friendship.add }}
            </button>
            <template v-else-if="profile.friendship === 'REQUEST_SENT'">
              <span class="user-profile__state">
                <AppIcon name="clock" :size="18" />
                {{ t.userProfile.friendship.sent }}
              </span>
              <button
                type="button"
                class="button button--ghost button--small"
                :disabled="social.friendBusy"
                @click="social.removeFriend()"
              >
                {{ t.userProfile.friendship.cancel }}
              </button>
            </template>
            <template v-else-if="profile.friendship === 'FRIENDS'">
              <span class="user-profile__state user-profile__state--friends">
                <AppIcon name="check" :size="18" />
                {{ t.userProfile.friendship.friends }}
              </span>
              <button
                type="button"
                class="button button--ghost button--small"
                :disabled="social.friendBusy"
                @click="confirmUnfriend = true"
              >
                {{ t.userProfile.friendship.remove }}
              </button>
            </template>
          </div>
        </div>
      </header>

      <div
        v-if="profile.friendship === 'REQUEST_RECEIVED'"
        class="card user-profile__request"
        role="status"
      >
        <p>{{ t.userProfile.friendship.received(name) }}</p>
        <div class="user-profile__actions">
          <button
            type="button"
            class="button button--primary button--small"
            :disabled="social.friendBusy"
            @click="social.addFriend()"
          >
            {{ t.userProfile.friendship.accept }}
          </button>
          <button
            type="button"
            class="button button--ghost button--small"
            :disabled="social.friendBusy"
            @click="social.removeFriend()"
          >
            {{ t.userProfile.friendship.decline }}
          </button>
        </div>
      </div>
      <p v-if="social.friendError" class="notice notice--error" role="alert">
        {{ social.friendError }}
      </p>

      <dl class="user-profile__counts" :aria-label="t.userProfile.countsLabel">
        <div v-for="item in counts" :key="item.key" class="user-profile__count">
          <dt class="user-profile__count-label">{{ item.label }}</dt>
          <dd class="user-profile__count-value">{{ item.value }}</dd>
        </div>
      </dl>

      <RouterLink
        v-if="unratedCount > 0"
        :to="{ name: 'list', query: { tab: 'UNRATED' } }"
        class="user-profile__unrated"
      >
        <AppIcon name="star" :size="20" />
        <span class="user-profile__unrated-text">{{ t.userProfile.unrated(unratedCount) }}</span>
        <span class="user-profile__unrated-action">{{ t.userProfile.unratedAction }}</span>
      </RouterLink>

      <div class="user-profile__layout">
        <div class="user-profile__main">
          <section class="card user-profile__section">
            <h2 class="section-title">{{ t.userProfile.recentTitle }}</h2>
            <p v-if="profile.recentActivity.length === 0" class="user-profile__muted">
              {{ t.userProfile.recentEmpty }}
            </p>
            <ul v-else class="user-profile__activity">
              <li
                v-for="item in profile.recentActivity"
                :key="item.tmdbId"
                class="user-profile__activity-item"
              >
                <RouterLink
                  :to="{ name: 'movie', params: { tmdbId: item.tmdbId } }"
                  class="user-profile__activity-link"
                >
                  <img
                    v-if="item.movie?.posterUrl && !posters.isBroken(item.movie.posterUrl)"
                    class="user-profile__poster"
                    :src="item.movie.posterUrl"
                    alt=""
                    loading="lazy"
                    @error="posters.markBroken(item.movie?.posterUrl ?? null)"
                  />
                  <span v-else class="user-profile__poster user-profile__poster--missing">
                    <AppIcon name="film" :size="20" />
                  </span>
                  <span class="user-profile__activity-text">
                    <strong class="user-profile__activity-title">
                      {{ item.movie?.title ?? t.tracker.movieUnavailable }}
                    </strong>
                    <span v-if="item.watchedOn" class="user-profile__muted">
                      {{ t.userProfile.watchedOn(formatDay(item.watchedOn)) }}
                    </span>
                    <span v-if="item.rewatchCount > 0" class="user-profile__muted">
                      {{ t.userProfile.rewatched(item.rewatchCount) }}
                    </span>
                  </span>
                  <span
                    v-if="item.rating !== null"
                    class="user-profile__rating"
                    :aria-label="t.tracker.stars(item.rating)"
                  >
                    <AppIcon name="star" :size="16" />
                    <span aria-hidden="true">{{ formatRating(item.rating) }}</span>
                  </span>
                </RouterLink>
              </li>
            </ul>
          </section>

          <section class="card user-profile__section">
            <h2 class="section-title">{{ t.userProfile.watchlistTitle }}</h2>
            <p v-if="profile.watchlist.length === 0" class="user-profile__muted">
              {{ t.userProfile.watchlistEmpty }}
            </p>
            <ul v-else class="user-profile__watchlist">
              <li v-for="movie in profile.watchlist" :key="movie.tmdbId">
                <MovieCard :movie="movie" />
              </li>
            </ul>
          </section>

          <section class="card user-profile__section">
            <h2 class="section-title">{{ t.userProfile.tasteTitle }}</h2>
            <p v-if="profile.topGenres.length === 0" class="user-profile__muted">
              {{ t.userProfile.tasteEmpty }}
            </p>
            <template v-else>
              <p class="user-profile__muted">{{ t.userProfile.tasteIntro }}</p>
              <ul class="user-profile__genres">
                <li
                  v-for="genre in profile.topGenres"
                  :key="genre.tmdbId"
                  class="user-profile__genre"
                >
                  <span class="user-profile__genre-name">{{ genre.name }}</span>
                  <span class="user-profile__genre-bar" aria-hidden="true">
                    <span
                      class="user-profile__genre-fill"
                      :style="{ inlineSize: `${String((genre.count / maxGenreCount) * 100)}%` }"
                    />
                  </span>
                  <span class="user-profile__genre-count">
                    {{ t.userProfile.genreCount(genre.count) }}
                    <template v-if="genre.averageRating !== null">
                      · <AppIcon name="star" :size="14" />
                      <span :aria-label="t.tracker.stars(genre.averageRating)">
                        {{ formatRating(genre.averageRating) }}
                      </span>
                    </template>
                  </span>
                </li>
              </ul>
            </template>
            <RouterLink
              v-if="isSelf"
              :to="{ name: 'taste' }"
              class="button user-profile__taste-link"
            >
              <AppIcon name="heart" :size="16" />
              {{ t.taste.profileLink }}
            </RouterLink>
          </section>

          <section class="card user-profile__section" aria-labelledby="user-profile-comments">
            <h2 id="user-profile-comments" class="section-title">
              {{ t.userProfile.commentsTitle }}
            </h2>
            <form
              v-if="canComment"
              class="user-profile__comment-form"
              @submit.prevent="sendComment"
            >
              <FormField
                v-model="comment"
                :label="t.userProfile.commentLabel"
                :placeholder="t.userProfile.commentPlaceholder"
                multiline
                :maxlength="MAX_COMMENT_LENGTH"
                :hint="t.userProfile.commentLength(comment.trim().length, MAX_COMMENT_LENGTH)"
                :error="commentErrors.field('body') ?? commentErrors.message.value"
              />
              <button
                type="submit"
                class="button button--primary user-profile__comment-submit"
                :disabled="commentBusy || !comment.trim()"
              >
                {{ t.userProfile.commentSubmit }}
              </button>
            </form>
            <p v-else class="user-profile__muted">{{ t.userProfile.commentsOnlyFriends }}</p>
            <p v-if="deleteError" class="notice notice--error" role="alert">{{ deleteError }}</p>

            <p v-if="social.comments.length === 0" class="user-profile__muted">
              {{ t.userProfile.commentsEmpty }}
            </p>
            <ul v-else class="user-profile__comments">
              <li v-for="item in social.comments" :key="item.id" class="user-profile__comment">
                <RouterLink
                  :to="{ name: 'user-profile', params: { username: item.authorUsername } }"
                  class="user-profile__comment-avatar"
                  :aria-label="atName(item.authorUsername)"
                >
                  <PersonAvatar :name="item.authorUsername" :avatar="item.authorAvatar" />
                </RouterLink>
                <div class="user-profile__comment-body">
                  <p class="user-profile__comment-meta">
                    <RouterLink
                      :to="{ name: 'user-profile', params: { username: item.authorUsername } }"
                      class="user-profile__comment-author"
                    >
                      {{ atName(item.authorUsername) }}
                    </RouterLink>
                    <time class="user-profile__muted" :datetime="item.createdAt">
                      {{ formatDate(item.createdAt) }}
                    </time>
                  </p>
                  <p class="user-profile__comment-text">{{ item.body }}</p>
                </div>
                <button
                  v-if="item.deletable"
                  type="button"
                  class="user-profile__comment-delete"
                  :aria-label="t.userProfile.commentDelete"
                  :title="t.userProfile.commentDelete"
                  @click="toDelete = item"
                >
                  <AppIcon name="trash" :size="18" />
                </button>
              </li>
            </ul>
            <button
              v-if="social.comments.length < social.commentsTotal"
              type="button"
              class="button button--ghost button--small"
              :disabled="social.commentsLoading"
              @click="social.loadMoreComments()"
            >
              {{ t.userProfile.loadMoreComments }}
            </button>
          </section>
        </div>

        <aside class="user-profile__side">
          <section class="card user-profile__section">
            <h2 class="section-title">{{ t.userProfile.statsTitle }}</h2>
            <dl class="user-profile__stats">
              <div v-for="item in stats" :key="item.key" class="user-profile__stat">
                <dt class="user-profile__muted">{{ item.label }}</dt>
                <dd class="user-profile__stat-value">{{ item.value }}</dd>
              </div>
            </dl>
          </section>

          <section class="card user-profile__section">
            <h2 class="section-title">{{ t.userProfile.badgesTitle }}</h2>
            <p v-if="profile.badges.length === 0" class="user-profile__muted">
              {{ t.userProfile.badgesEmpty }}
            </p>
            <ul v-else class="user-profile__badges">
              <li v-for="badge in profile.badges" :key="badge.key" class="user-profile__badge">
                <span class="user-profile__badge-icon" aria-hidden="true">
                  <AppIcon name="trophy" :size="18" />
                </span>
                <span class="user-profile__badge-text">
                  <strong>{{ localName(badge) }}</strong>
                  <time class="user-profile__muted" :datetime="badge.earnedAt">
                    {{ formatDate(badge.earnedAt) }}
                  </time>
                </span>
              </li>
            </ul>
            <RouterLink v-if="isSelf" :to="{ name: 'progress' }" class="user-profile__more">
              {{ t.userProfile.allBadges }}
            </RouterLink>
          </section>

          <section class="card user-profile__section">
            <h2 class="section-title">{{ t.userProfile.friendsTitle }}</h2>
            <p v-if="profile.friends.length === 0" class="user-profile__muted">
              {{ t.userProfile.friendsEmpty }}
            </p>
            <ul v-else class="user-profile__friends">
              <li v-for="friend in profile.friends" :key="friend.id">
                <RouterLink
                  :to="{ name: 'user-profile', params: { username: friend.username } }"
                  class="user-profile__friend"
                >
                  <PersonAvatar :name="friend.username" :avatar="friend.avatar" size="small" />
                  <span class="user-profile__friend-name">{{ atName(friend.username) }}</span>
                </RouterLink>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        :open="confirmUnfriend"
        :title="t.userProfile.friendship.removeTitle"
        :text="t.userProfile.friendship.removeText(name)"
        :confirm-label="t.userProfile.friendship.remove"
        danger
        :busy="social.friendBusy"
        @confirm="unfriend"
        @cancel="confirmUnfriend = false"
      />
      <ConfirmDialog
        :open="toDelete !== null"
        :title="t.userProfile.commentDeleteTitle"
        :text="t.userProfile.commentDeleteText"
        :confirm-label="t.userProfile.commentDelete"
        danger
        :busy="deleteBusy"
        @confirm="deleteComment"
        @cancel="toDelete = null"
      />
    </template>
  </div>
</template>

<style scoped>
.user-profile {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.user-profile__loading,
.user-profile__taste-link {
  align-self: flex-start;
}

.user-profile__muted {
  color: var(--color-text-muted);
}

.user-profile__missing {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: center;
  text-align: center;
}

/* Kopf wie bei Steam: Profilbild, daneben Name und Bio, rechts Level und Knöpfe */
.user-profile__hero {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 1.25rem;
  align-items: center;
  padding: 1.5rem;
  background:
    radial-gradient(
      circle at 0 0,
      color-mix(in sRGB, var(--color-primary) 28%, transparent),
      transparent 60%
    ),
    var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
}

.user-profile__identity {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

.user-profile__name {
  font-size: 1.75rem;
  overflow-wrap: anywhere;
}

.user-profile__bio {
  max-width: 40rem;
  line-height: 1.5;
  white-space: pre-line;
}

.user-profile__bio--empty {
  font-style: italic;
  color: var(--color-text-muted);
}

.user-profile__aside {
  display: flex;
  flex-direction: column;
  grid-column: 1 / -1;
  gap: 1rem;
}

.user-profile__level {
  display: flex;
  gap: 0.875rem;
  align-items: center;
  color: var(--color-text);
  text-decoration: none;
}

.user-profile__level-ring {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  font-family: var(--font-display);
  font-size: 1.25rem;
  border: 3px solid var(--color-accent);
  border-radius: 50%;
  box-shadow: 0 0 0 4px color-mix(in sRGB, var(--color-accent) 20%, transparent);
}

.user-profile__level-text {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 10rem;
  font-size: 0.875rem;
}

.user-profile__level-bar {
  display: block;
  height: 0.375rem;
  margin: 0.25rem 0;
  overflow: hidden;
  background-color: var(--color-surface-muted);
  border-radius: 999px;
}

.user-profile__level-fill {
  display: block;
  height: 100%;
  background-color: var(--color-accent);
  border-radius: inherit;
}

.user-profile__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.user-profile__state {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  font-weight: 600;
  color: var(--color-text-muted);
}

.user-profile__state--friends {
  color: var(--color-success);
}

.user-profile__request {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
}

/* Hinweis auf unbewertete Filme: eine Zeile in Gelb wie XP und Abzeichen */
.user-profile__unrated {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  align-items: center;
  padding: 0.75rem 1rem;
  color: var(--color-on-accent);
  text-decoration: none;
  background-color: var(--color-accent);
  border-radius: var(--radius-card);
  transition: transform 150ms ease;
}

.user-profile__unrated:hover {
  transform: translateY(-1px);
}

.user-profile__unrated:focus-visible {
  outline: 3px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.user-profile__unrated-text {
  flex: 1;
  font-weight: 600;
}

.user-profile__unrated-action {
  font-weight: 700;
  text-decoration: underline;
}

/* Zahlen auf einen Blick als Leiste unter dem Kopf */
.user-profile__counts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.user-profile__count {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.125rem;
  padding: 0.75rem 1rem;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
}

.user-profile__count-label {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.user-profile__count-value {
  font-family: var(--font-display);
  font-size: 1.5rem;
}

.user-profile__layout {
  display: grid;
  gap: 1.25rem;
}

.user-profile__main,
.user-profile__side {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  min-width: 0;
}

.user-profile__section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.user-profile__section > .section-title {
  margin-bottom: 0;
}

.user-profile__activity,
.user-profile__comments,
.user-profile__badges,
.user-profile__genres {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.user-profile__activity-link {
  display: flex;
  gap: 0.875rem;
  align-items: center;
  padding: 0.5rem 0;
  color: var(--color-text);
  text-decoration: none;
}

.user-profile__poster {
  flex-shrink: 0;
  width: 3rem;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-poster);
}

.user-profile__poster--missing {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-muted);
}

.user-profile__activity-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
  font-size: 0.875rem;
}

.user-profile__activity-title {
  font-size: 1rem;
}

.user-profile__activity-link:hover .user-profile__activity-title {
  text-decoration: underline;
}

.user-profile__rating {
  display: inline-flex;
  gap: 0.25rem;
  align-items: center;
  padding: 0.25rem 0.5rem;
  font-weight: 700;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: 999px;
}

.user-profile__watchlist {
  display: flex;
  gap: 0.75rem;
  padding-bottom: 0.25rem;
  overflow-x: auto;
}

.user-profile__genre {
  display: grid;
  grid-template-columns: minmax(6rem, 9rem) 1fr;
  gap: 0.25rem 0.75rem;
  align-items: center;
  padding: 0.375rem 0;
}

.user-profile__genre-name {
  font-weight: 600;
}

.user-profile__genre-bar {
  height: 0.625rem;
  overflow: hidden;
  background-color: var(--color-surface-muted);
  border-radius: 999px;
}

.user-profile__genre-fill {
  display: block;
  height: 100%;
  background-color: var(--color-primary);
  border-radius: inherit;
}

.user-profile__genre-count {
  display: inline-flex;
  grid-column: 2;
  gap: 0.25rem;
  align-items: center;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.user-profile__comment-form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.user-profile__comment-submit {
  align-self: flex-end;
}

.user-profile__comment {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  padding: 0.75rem 0;
}

.user-profile__activity-item + .user-profile__activity-item,
.user-profile__comment + .user-profile__comment {
  border-top: 1px solid var(--color-border);
}

.user-profile__comment-avatar {
  flex-shrink: 0;
  border-radius: 50%;
}

.user-profile__comment-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.user-profile__comment-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: baseline;
  font-size: 0.875rem;
}

.user-profile__comment-author {
  font-weight: 700;
  color: var(--color-link);
  text-decoration: none;
}

.user-profile__comment-author:hover {
  text-decoration: underline;
}

.user-profile__comment-text {
  line-height: 1.5;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.user-profile__comment-delete {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--color-text-muted);
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: 50%;
}

.user-profile__comment-delete:hover {
  color: var(--color-danger-text);
  background-color: var(--color-surface-muted);
}

.user-profile__stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
}

.user-profile__stat {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.125rem;
  font-size: 0.875rem;
}

.user-profile__stat-value {
  font-family: var(--font-display);
  font-size: 1.375rem;
}

.user-profile__badge {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  padding: 0.375rem 0;
}

.user-profile__badge-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: 50%;
}

.user-profile__badge-text {
  display: flex;
  flex-direction: column;
  font-size: 0.875rem;
}

.user-profile__more {
  font-weight: 600;
  color: var(--color-link);
}

.user-profile__friends {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.25rem;
}

.user-profile__friend {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.25rem 0.5rem;
  color: var(--color-text);
  text-decoration: none;
  border-radius: var(--radius-button);
}

.user-profile__friend:hover {
  background-color: var(--color-surface-muted);
}

.user-profile__friend-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.875rem;
  font-weight: 600;
  white-space: nowrap;
}

@media (width >= 22rem) {
  .user-profile__counts {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (width >= 48rem) {
  .user-profile__hero {
    grid-template-columns: auto 1fr auto;
    padding: 2rem;
  }

  .user-profile__aside {
    grid-column: auto;
    align-items: flex-start;
  }

  .user-profile__counts {
    grid-template-columns: repeat(6, 1fr);
  }
}

/* Wie bei Steam: breite Spalte links, schmale Spalte mit Zahlen und Freunden rechts */
@media (width >= 64rem) {
  .user-profile__layout {
    grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
    align-items: start;
  }
}
</style>
