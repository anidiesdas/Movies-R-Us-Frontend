<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'

import { type FeedbackComment, type FeedbackKind, nextNumber } from './comment'
import { type Device, deviceOf, DEVICES, isDevice } from './devices'
import FeedbackEntry from './FeedbackEntry.vue'
import FeedbackUpdate from './FeedbackUpdate.vue'
import { loadPreview } from './loader'
import type { AppMessage, FeedbackTarget, ShellMessage, ThemeName } from './protocol'
import { PAGES, texts } from './texts'
import { useFeedback } from './useFeedback'

/** Selbst eingetragener Name, nur auf diesem Gerät */
const NAME_KEY = 'moviesrus.feedback.name'
/** Zuletzt gewähltes Format, nur auf diesem Gerät */
const DEVICE_KEY = 'moviesrus.feedback.device'
/** So lange braucht die Vorschau, um sich an eine neue Breite anzupassen */
const RESIZE_MS = 200
const BUILD_COMMIT = __FEEDBACK_BUILD__.commit
const BUILD_DATE = new Date(__FEEDBACK_BUILD__.date).toLocaleString('de-DE', {
  dateStyle: 'medium',
  timeStyle: 'short',
})
type Filter = keyof typeof texts.filters

const {
  comments,
  source,
  me,
  mayWrite,
  maySend,
  authorOf,
  open,
  unsent,
  requestUpdate,
  start,
  add,
  change,
  remove,
  sendToClaude,
  exportJson,
} = useFeedback()

const frame = useTemplateRef('frame')
const stage = useTemplateRef('stage')
const header = useTemplateRef('header')
const field = useTemplateRef('field')

const device = ref<Device>(window.innerWidth < 900 ? 'iphone' : 'monitor24')
const theme = ref<ThemeName>('light')
const route = ref('/')
const picking = ref(false)
const target = ref<FeedbackTarget | null>(null)
const kind = ref<FeedbackKind>('change')
const text = ref('')
const ownName = ref('')
const filter = ref<Filter>('open')
const active = ref<string | null>(null)
const preview = ref<'loading' | 'ready' | 'failed'>('loading')
const notice = ref('')
const busy = ref(false)
const asking = ref(false)
const room = ref({ width: 800, height: 600 })

/** Das Format bleibt fest; nur die Darstellung wird verkleinert, bis sie ganz ins Fenster passt */
const scale = computed(() => {
  const { width, height } = DEVICES[device.value]
  return Math.min(1, room.value.width / width, room.value.height / height)
})

const pages = computed(() =>
  PAGES.some((page) => page.route === route.value)
    ? PAGES
    : [...PAGES, { route: route.value, name: route.value }],
)

const shown = computed(() =>
  comments.value.filter((comment) => {
    if (filter.value === 'page') {
      return comment.target.route === route.value
    }
    return comment.status === filter.value
  }),
)

const pins = computed(() =>
  open.value.map(({ id, number, light, target: { selector, route: page } }) => ({
    id,
    number,
    light,
    selector,
    route: page,
  })),
)

const status = computed(() => {
  const states = {
    loading: texts.loading,
    local: texts.localOnly,
    failed: texts.loadFailed,
    claude: mayWrite.value ? texts.shared : texts.readOnly,
  }
  return notice.value || states[source.value]
})

/** Reicht die Dateien der App in den Rahmen, sobald er bereit ist */
async function startPreview(): Promise<void> {
  try {
    frame.value?.contentWindow?.postMessage(await loadPreview(), '*')
  } catch {
    preview.value = 'failed'
  }
}

function send(message: ShellMessage): void {
  frame.value?.contentWindow?.postMessage(message, '*')
}

function setPicking(on: boolean): void {
  picking.value = on
  if (!on) {
    target.value = null
  }
  send({ type: 'mode', on })
}

function openPage(event: Event): void {
  send({ type: 'open', route: (event.target as HTMLSelectElement).value })
}

function setTheme(next: ThemeName): void {
  theme.value = next
  send({ type: 'theme', theme: next })
}

function cancel(): void {
  target.value = null
  text.value = ''
  send({ type: 'clear' })
}

async function save(): Promise<void> {
  if (!target.value || !text.value.trim() || busy.value) {
    return
  }
  busy.value = true
  notice.value = ''
  try {
    await add({
      number: nextNumber(comments.value),
      kind: kind.value,
      text: text.value.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
      sentAt: null,
      light: null,
      authorId: me.value.id,
      authorName: me.value.name ? '' : ownName.value.trim(),
      target: { ...target.value, device: device.value },
    })
    cancel()
  } catch {
    notice.value = texts.saveFailed
  } finally {
    busy.value = false
  }
}

/** Änderungen an der Liste; scheitern sie, bleibt alles, wie es ist */
async function attempt(action: Promise<void>): Promise<void> {
  try {
    await action
    notice.value = ''
  } catch {
    notice.value = texts.saveFailed
  }
}

/** Springt zum kommentierten Element, in der Ansicht, in der es kommentiert wurde */
async function show(comment: FeedbackComment): Promise<void> {
  active.value = comment.id
  notice.value = ''
  const { theme: look } = comment.target
  const wanted = deviceOf(comment.target)
  if (look !== theme.value && (look === 'light' || look === 'dark')) {
    setTheme(look)
  }
  if (wanted !== device.value) {
    device.value = wanted
    await new Promise((resolve) => setTimeout(resolve, RESIZE_MS))
  }
  send({ type: 'open', route: comment.target.route, selector: comment.target.selector })
}

async function submit(): Promise<void> {
  if (!header.value || busy.value) {
    return
  }
  busy.value = true
  notice.value = texts.sending
  notice.value = (await sendToClaude(header.value)) ? texts.sendDone : texts.sendFailed
  busy.value = false
}

/** Mit offenen Kommentaren erst fragen, was mit ihnen passieren soll */
async function update(discard?: boolean): Promise<void> {
  if (discard === undefined && open.value.length > 0) {
    asking.value = true
    return
  }
  asking.value = false
  if (!header.value || busy.value) {
    return
  }
  busy.value = true
  notice.value = texts.sending
  const result = await requestUpdate(header.value, BUILD_COMMIT, discard ?? false)
  notice.value = {
    done: texts.updateDone,
    failed: texts.updateFailed,
    partly: texts.discardFailed,
  }[result]
  busy.value = false
}

async function saveJson(): Promise<void> {
  try {
    notice.value = (await exportJson()) === 'saved' ? texts.exported : texts.exportCopied
  } catch {
    notice.value = texts.exportFailed
  }
}

async function selectPin(id: string): Promise<void> {
  const comment = comments.value.find((entry) => entry.id === id)
  if (comment && !shown.value.includes(comment)) {
    filter.value = 'open'
  }
  active.value = id
  await nextTick()
  document.getElementById(`comment-entry-${id}`)?.scrollIntoView({ block: 'nearest' })
}

async function receive(event: MessageEvent<AppMessage>): Promise<void> {
  if (event.source !== frame.value?.contentWindow) {
    return
  }
  const message = event.data
  switch (message.type) {
    case 'ready':
      preview.value = 'ready'
      route.value = message.route
      theme.value = message.theme
      send({ type: 'pins', pins: pins.value })
      send({ type: 'mode', on: picking.value })
      send({ type: 'zoom', factor: 1 / scale.value })
      break
    case 'route':
      route.value = message.route
      target.value = null
      break
    case 'mode':
      setPicking(message.on)
      break
    case 'picked':
      target.value = message.target
      await nextTick()
      field.value?.focus()
      break
    case 'found':
      notice.value = message.ok ? '' : texts.missing
      break
    case 'pin':
      await selectPin(message.id)
      break
  }
}

watch(ownName, (name) => {
  localStorage.setItem(NAME_KEY, name)
})

watch(device, (next) => {
  localStorage.setItem(DEVICE_KEY, next)
})

watch(scale, (next) => {
  send({ type: 'zoom', factor: 1 / next })
})

watch(pins, (next) => {
  send({ type: 'pins', pins: next })
})

onMounted(() => {
  window.addEventListener('message', (event: MessageEvent<AppMessage>) => void receive(event))
  window.addEventListener('keydown', (event) => {
    if (event.altKey && event.code === 'KeyK') {
      event.preventDefault()
      setPicking(!picking.value)
    }
  })
  if (stage.value) {
    new ResizeObserver(([entry]) => {
      if (entry) {
        room.value = { width: entry.contentRect.width, height: entry.contentRect.height }
      }
    }).observe(stage.value)
  }
  // Eine neue Fassung der Seite lädt sie neu; ein angefangener Kommentar bleibt erhalten
  const draft = window.claude?.hot?.data as { text?: string } | undefined
  text.value = draft?.text ?? ''
  // `storage.ts` stellt sicher, dass es den Speicher gibt
  ownName.value = localStorage.getItem(NAME_KEY) ?? ''
  const saved = localStorage.getItem(DEVICE_KEY)
  if (isDevice(saved)) {
    device.value = saved
  }
  window.claude?.hot?.snapshot?.(() => ({ text: text.value }))
  void start()
})
</script>

<template>
  <div class="feedback-shell">
    <header ref="header" class="feedback-shell__bar">
      <h1 class="feedback-shell__title">{{ texts.title }}</h1>
      <button
        type="button"
        class="button button--small"
        :class="{ 'button--primary': !picking, 'button--accent': picking }"
        :aria-pressed="picking"
        :title="texts.pickHint"
        :disabled="!mayWrite"
        @click="setPicking(!picking)"
      >
        {{ picking ? texts.picking : texts.pick }}
      </button>
      <label class="feedback-shell__page" for="feedback-page">
        <span class="visually-hidden">{{ texts.page }}</span>
        <select id="feedback-page" class="feedback-shell__select" :value="route" @change="openPage">
          <option v-for="page in pages" :key="page.route" :value="page.route">
            {{ page.name }}
          </option>
        </select>
      </label>
      <label class="feedback-shell__page" for="feedback-device">
        <span class="visually-hidden">{{ texts.device }}</span>
        <select id="feedback-device" v-model="device" class="feedback-shell__select">
          <option v-for="(format, name) in DEVICES" :key="name" :value="name">
            {{ format.name }} · {{ format.width }} × {{ format.height }}
          </option>
        </select>
      </label>
      <div class="feedback-shell__switch" role="group" :aria-label="texts.themeLabel">
        <button
          v-for="(label, name) in texts.theme"
          :key="name"
          type="button"
          class="feedback-shell__option"
          :class="{ 'feedback-shell__option--active': theme === name }"
          :aria-pressed="theme === name"
          @click="setTheme(name)"
        >
          {{ label }}
        </button>
      </div>
    </header>

    <main ref="stage" class="feedback-shell__stage">
      <iframe
        ref="frame"
        class="feedback-shell__frame"
        src="./app.html"
        sandbox="allow-scripts allow-forms"
        :title="texts.preview"
        :style="{
          width: `${DEVICES[device].width}px`,
          height: `${DEVICES[device].height}px`,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }"
        @load="startPreview"
      />
      <p v-if="preview !== 'ready'" class="feedback-shell__loading" role="status">
        {{ preview === 'failed' ? texts.previewFailed : texts.previewLoading }}
      </p>
    </main>

    <aside class="feedback-shell__panel" :aria-label="texts.comments">
      <form v-if="target" class="feedback-shell__form" @submit.prevent="save">
        <p class="feedback-shell__target">
          <strong>{{ target.label }}</strong>
          <span class="feedback-shell__place">
            {{ target.file ?? target.tag }} · {{ target.rect.width }} × {{ target.rect.height }} px
          </span>
        </p>
        <button
          type="button"
          class="button button--small feedback-shell__widen"
          @click="send({ type: 'widen' })"
        >
          {{ texts.widen }}
        </button>
        <div class="feedback-shell__switch" role="group" :aria-label="texts.kindLabel">
          <button
            v-for="(label, name) in texts.kinds"
            :key="name"
            type="button"
            class="feedback-shell__option"
            :class="{ 'feedback-shell__option--active': kind === name }"
            :aria-pressed="kind === name"
            @click="kind = name"
          >
            {{ label }}
          </button>
        </div>
        <label class="feedback-shell__label" for="feedback-text">
          {{ texts.textLabel }}
          <textarea
            id="feedback-text"
            ref="field"
            v-model="text"
            class="feedback-shell__text"
            rows="4"
            maxlength="2000"
            :placeholder="texts.placeholder"
            @keydown.ctrl.enter="save"
            @keydown.meta.enter="save"
          />
        </label>
        <label
          v-if="source === 'claude' && !me.name"
          class="feedback-shell__label"
          for="feedback-name"
        >
          {{ texts.nameLabel }}
          <input
            id="feedback-name"
            v-model="ownName"
            class="feedback-shell__text"
            maxlength="40"
            autocomplete="nickname"
          />
        </label>
        <div class="feedback-shell__row">
          <button
            type="submit"
            class="button button--primary button--small"
            :disabled="!text.trim() || busy"
          >
            {{ texts.save }}
          </button>
          <button type="button" class="button button--ghost button--small" @click="cancel">
            {{ texts.cancel }}
          </button>
        </div>
      </form>

      <div class="feedback-shell__switch" role="group" :aria-label="texts.filterLabel">
        <button
          v-for="(label, name) in texts.filters"
          :key="name"
          type="button"
          class="feedback-shell__option"
          :class="{ 'feedback-shell__option--active': filter === name }"
          :aria-pressed="filter === name"
          @click="filter = name"
        >
          {{ label }}
        </button>
      </div>
      <p v-if="comments.length === 0 && source !== 'loading'" class="feedback-shell__empty">
        {{ texts.empty }}
      </p>
      <p v-else-if="shown.length === 0" class="feedback-shell__empty">{{ texts.emptyFilter }}</p>
      <ul class="feedback-shell__list">
        <FeedbackEntry
          v-for="comment in shown"
          :key="comment.id"
          :comment="comment"
          :author="authorOf(comment)"
          :active="active === comment.id"
          :editable="mayWrite"
          :removable="me.canEdit || comment.authorId === me.id"
          @show="show(comment)"
          @toggle="
            attempt(change(comment.id, { status: comment.status === 'open' ? 'done' : 'open' }))
          "
          @remove="attempt(remove(comment.id))"
        />
      </ul>
      <footer v-show="!target" class="feedback-shell__footer">
        <p class="feedback-shell__status" role="status">{{ status }}</p>
        <div class="feedback-shell__row">
          <button
            v-if="maySend"
            type="button"
            class="button button--primary button--small"
            :disabled="unsent.length === 0 || busy"
            @click="submit"
          >
            {{ texts.send(unsent.length) }}
          </button>
          <button
            type="button"
            class="button button--small"
            :disabled="comments.length === 0"
            @click="saveJson"
          >
            {{ texts.exportJson }}
          </button>
          <button
            v-if="maySend"
            type="button"
            class="button button--small"
            :disabled="busy"
            @click="update()"
          >
            {{ texts.update }}
          </button>
        </div>
        <p class="feedback-shell__build">{{ texts.build(BUILD_COMMIT, BUILD_DATE) }}</p>
      </footer>
    </aside>
    <FeedbackUpdate
      v-if="asking"
      :count="open.length"
      @keep="update(false)"
      @discard="update(true)"
      @cancel="asking = false"
    />
  </div>
</template>

<style scoped>
.feedback-shell {
  display: grid;
  grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) 22rem;
  height: 100dvh;
}

.feedback-shell__bar {
  display: flex;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  gap: 0.5rem 0.75rem;
  align-items: center;
  padding: 0.5rem 1rem;
  border-bottom: 1px solid var(--color-border);
}

.feedback-shell__title {
  font-size: 1rem;
}

.feedback-shell__select {
  min-height: 2.75rem;
  padding-inline: 0.75rem;
  font: inherit;
  color: inherit;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border-field);
  border-radius: var(--radius-field);
}

.feedback-shell__switch {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.feedback-shell__option {
  min-height: 2.75rem;
  padding-inline: 0.75rem;
  font: inherit;
  font-size: 0.875rem;
  color: var(--color-text-muted);
  cursor: pointer;
  border-radius: var(--radius-button);
}

.feedback-shell__option--active {
  font-weight: 600;
  color: var(--color-text);
  background-color: var(--color-focus-ring);
}

.feedback-shell__stage {
  position: relative;
  min-height: 0;
  overflow: hidden;
  background-color: var(--color-surface-muted);
}

.feedback-shell__frame {
  position: absolute;
  top: 50%;
  left: 50%;
  max-width: none;
  background-color: var(--color-surface);
  border: 0;
  box-shadow: var(--shadow-card);
}

.feedback-shell__build {
  margin-top: 0.5rem;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.feedback-shell__loading {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  padding: 1rem;
  color: var(--color-text-muted);
  text-align: center;
  background-color: var(--color-surface-muted);
}

.feedback-shell__panel {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-height: 0;
  padding: 0.75rem 0.75rem 0;
  overflow-y: auto;
  border-left: 1px solid var(--color-border);
}

.feedback-shell__form {
  display: grid;
  gap: 0.625rem;
  padding: 0.75rem;
  border: 2px solid var(--color-link);
  border-radius: var(--radius-field);
}

.feedback-shell__target {
  overflow-wrap: anywhere;
}

.feedback-shell__place {
  display: block;
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.feedback-shell__widen {
  justify-self: start;
}

.feedback-shell__label {
  font-size: 0.875rem;
  font-weight: 600;
}

.feedback-shell__text {
  width: 100%;
  padding: 0.625rem;
  margin-top: 0.25rem;
  font: 400 1rem/1.5 var(--font-sans);
  color: inherit;
  resize: vertical;
  background-color: var(--color-surface-raised);
  border: 1px solid var(--color-border-field);
  border-radius: 0.625rem;
}

.feedback-shell__row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.feedback-shell__empty {
  color: var(--color-text-muted);
}

.feedback-shell__list {
  display: grid;
  gap: 0.625rem;
}

.feedback-shell__footer {
  position: sticky;
  bottom: 0;
  display: grid;
  gap: 0.5rem;
  padding-block: 0.75rem;
  margin-top: auto;
  background-color: var(--color-surface);
}

.feedback-shell__status {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

/* Schmal: Vorschau oben, Kommentare darunter */
@media (width < 56rem) {
  .feedback-shell {
    grid-template: auto minmax(0, 3fr) minmax(0, 2fr) / minmax(0, 1fr);
  }

  .feedback-shell__panel {
    border-top: 1px solid var(--color-border);
    border-left: 0;
  }
}
</style>
