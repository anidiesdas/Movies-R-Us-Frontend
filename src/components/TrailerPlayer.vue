<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'

import type { Video } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import { useBrokenImages } from '@/composables/useBrokenImages'
import { locale, t } from '@/i18n'

/**
 * `previewUrl` ist ein Bild vom eigenen Katalog (z. B. das Hintergrundbild des Films).
 * Vorschaubilder von YouTube lädt die Komponente bewusst nicht: Vor dem Klick soll keine
 * Anfrage an YouTube oder Google gehen (CLAUDE.md, Feste Entscheidungen).
 */
const props = withDefaults(defineProps<{ videos: Video[]; previewUrl?: string | null }>(), {
  previewUrl: null,
})

const selectedKey = ref<string | null>(null)
const playing = ref(false)
const images = useBrokenImages()
const frame = ref<HTMLIFrameElement | null>(null)

const selected = computed(
  () => props.videos.find((video) => video.key === selectedKey.value) ?? props.videos[0] ?? null,
)
/** youtube-nocookie.com und erst nach einem Klick (CLAUDE.md, Feste Entscheidungen) */
const embedUrl = computed(() =>
  selected.value
    ? `https://www.youtube-nocookie.com/embed/${selected.value.key}?autoplay=1&rel=0&hl=${locale.value}`
    : null,
)

watch(
  () => props.videos,
  () => {
    selectedKey.value = null
    playing.value = false
  },
)

/** Startet das Video und setzt den Fokus in den Player, damit er nicht im Nichts landet */
async function play(key?: string): Promise<void> {
  if (key) {
    selectedKey.value = key
  }
  playing.value = true
  await nextTick()
  frame.value?.focus()
}
</script>

<template>
  <section class="trailer-player">
    <h2 class="section-title">{{ t.movie.trailer }}</h2>
    <p v-if="!selected" class="notice">{{ t.movie.noTrailer }}</p>
    <template v-else>
      <div class="trailer-player__screen">
        <iframe
          v-if="playing && embedUrl"
          ref="frame"
          class="trailer-player__frame"
          :src="embedUrl"
          :title="selected.name"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerpolicy="strict-origin-when-cross-origin"
        />
        <button
          v-else
          type="button"
          class="trailer-player__poster"
          :aria-label="t.movie.playTrailer(selected.name)"
          @click="play()"
        >
          <img
            v-if="!images.isBroken(props.previewUrl)"
            class="trailer-player__thumbnail"
            :src="props.previewUrl ?? undefined"
            alt=""
            @error="images.markBroken(props.previewUrl)"
          />
          <span class="trailer-player__play">
            <AppIcon name="play" :size="34" />
          </span>
        </button>
      </div>
      <p v-if="!playing" class="trailer-player__consent">{{ t.movie.trailerConsent }}</p>
      <ul v-if="props.videos.length > 1" class="trailer-player__list">
        <li v-for="video in props.videos" :key="video.key">
          <button
            type="button"
            class="button button--small"
            :class="{ 'button--primary': video.key === selected.key }"
            :aria-pressed="video.key === selected.key"
            @click="play(video.key)"
          >
            {{ video.name }}
          </button>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.trailer-player__screen {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background-color: var(--color-stage);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-lift);
}

.trailer-player__frame,
.trailer-player__poster {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

.trailer-player__poster {
  padding: 0;
  cursor: pointer;
  background: none;
}

.trailer-player__thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 85%;
}

.trailer-player__play {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 4.5rem;
  height: 4.5rem;
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border-radius: 50%;
  box-shadow: var(--shadow-poster);
  transform: translate(-50%, -50%);
  transition: transform var(--duration-fast) var(--ease-out);
}

.trailer-player__poster:hover .trailer-player__play {
  transform: translate(-50%, -50%) scale(1.08);
}

@media (prefers-reduced-motion: reduce) {
  .trailer-player__poster:hover .trailer-player__play {
    transform: translate(-50%, -50%);
  }
}

.trailer-player__consent {
  margin-top: 0.5rem;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.trailer-player__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
  list-style: none;
}
</style>
