import { computed, ref } from 'vue'

import { type FeedbackComment, toComment, toJson, toMessage } from './comment'
import { texts } from './texts'

const COLLECTION = 'feedback'
const LOCAL_KEY = 'moviesrus.feedback'
const LOAD_TIMEOUT_MS = 10_000

/** Woher die Kommentare kommen: Datenbank bei Claude oder nur dieser Browser */
export type FeedbackSource = 'loading' | 'claude' | 'local' | 'failed'

function readLocal(): FeedbackComment[] {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as FeedbackComment[]
    return saved.flatMap((entry) => toComment(entry.id, entry) ?? [])
  } catch {
    return []
  }
}

/** Kommentare laden, speichern und an Claude senden */
export function useFeedback() {
  const comments = ref<FeedbackComment[]>([])
  const source = ref<FeedbackSource>('loading')
  /** Wer gerade kommentiert; ohne claude.ai bleibt alles leer */
  const me = ref({ id: null as string | null, name: '', canEdit: true })
  const mayWrite = ref(true)
  /** Senden können nur Personen, die die Seite bearbeiten dürfen */
  const maySend = ref(false)
  const names = ref<Record<string, string>>({})
  let db: ClaudeDb | null = null
  let user: ClaudeUser | null = null

  const open = computed(() => comments.value.filter((comment) => comment.status === 'open'))
  const unsent = computed(() => open.value.filter((comment) => comment.sentAt === null))

  function saveLocal(next: FeedbackComment[]): void {
    comments.value = next
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next))
    } catch {
      // Ohne Speicher gelten die Kommentare nur bis zum Neuladen
    }
  }

  async function identify(): Promise<void> {
    user = (await window.claude?.use?.('user')) ?? null
    if (user) {
      me.value = await user.me()
      mayWrite.value = (await user.can('data.write')) !== false
      await loadNames()
    }
    maySend.value = Boolean(await window.claude?.use?.('comments'))
  }

  async function loadNames(): Promise<void> {
    const ids = [...new Set(comments.value.flatMap((comment) => comment.authorId ?? []))]
    if (user && ids.length > 0) {
      const profiles = await user.profiles(ids)
      names.value = Object.fromEntries(ids.map((id) => [id, profiles[id]?.name ?? '']))
    }
  }

  function authorOf(comment: FeedbackComment): string {
    if (comment.authorId !== null && comment.authorId === me.value.id) {
      return texts.you
    }
    const known = comment.authorId ? names.value[comment.authorId] : ''
    return known || comment.authorName || (db ? texts.someone : texts.you)
  }

  async function start(): Promise<void> {
    void identify()
    db = (await window.claude?.use?.('db')) ?? null
    if (!db) {
      comments.value = readLocal()
      source.value = 'local'
      return
    }
    const timer = setTimeout(() => {
      source.value = 'failed'
    }, LOAD_TIMEOUT_MS)
    db.collection(COLLECTION).onSnapshot(
      (snapshot) => {
        comments.value = snapshot.docs
          .flatMap((entry) => toComment(entry.id, entry.data()) ?? [])
          .sort((a, b) => a.number - b.number)
        void loadNames()
        if (!snapshot.metadata.fromCache) {
          clearTimeout(timer)
          source.value = 'claude'
        }
      },
      () => {
        clearTimeout(timer)
        source.value = 'failed'
      },
    )
  }

  async function add(comment: Omit<FeedbackComment, 'id'>): Promise<void> {
    // Reaktive Objekte lassen sich nicht übertragen, daher als einfaches JSON
    const data = JSON.parse(JSON.stringify(comment)) as Omit<FeedbackComment, 'id'>
    if (db) {
      await db
        .collection(COLLECTION)
        .doc()
        .set({ ...data })
    } else {
      saveLocal([...comments.value, { ...data, id: String(Date.now()) }])
    }
  }

  async function change(id: string, fields: Partial<FeedbackComment>): Promise<void> {
    if (db) {
      await db.collection(COLLECTION).doc(id).update(fields)
    } else {
      saveLocal(comments.value.map((entry) => (entry.id === id ? { ...entry, ...fields } : entry)))
    }
  }

  async function remove(id: string): Promise<void> {
    if (db) {
      await db.collection(COLLECTION).doc(id).delete()
    } else {
      saveLocal(comments.value.filter((entry) => entry.id !== id))
    }
  }

  /** Weckt Claude im Chat mit einer Nachricht; `false`, wenn das gerade nicht geht */
  async function wake(anchor: Element, text: string): Promise<boolean> {
    try {
      const claude = await window.claude?.use?.('comments')
      if (!claude || (await claude.canSendToClaude()) !== 'available') {
        return false
      }
      await claude.sendToClaude({ anchor: await claude.anchorFor(anchor), text })
      return true
    } catch {
      return false
    }
  }

  /** Schickt alle neuen Kommentare gesammelt an Claude */
  async function sendToClaude(anchor: Element): Promise<boolean> {
    const sending = unsent.value
    if (!(await wake(anchor, toMessage(sending)))) {
      return false
    }
    const sentAt = new Date().toISOString()
    await Promise.allSettled(sending.map((comment) => change(comment.id, { sentAt, light: 'red' })))
    return true
  }

  /**
   * Bittet Claude, die Seite aus dem aktuellen `main` neu zu bauen; selbst kann sie das nicht.
   * Verworfen wird erst, wenn der Auftrag angekommen ist.
   */
  async function requestUpdate(
    anchor: Element,
    commit: string,
    discard: boolean,
  ): Promise<'done' | 'failed' | 'partly'> {
    const affected = open.value
    let note: string = texts.updateNone
    if (affected.length > 0) {
      note = (discard ? texts.updateDiscarded : texts.updateKept)(affected.length)
    }
    if (!(await wake(anchor, texts.updateMessage(commit, note)))) {
      return 'failed'
    }
    if (!discard) {
      return 'done'
    }
    const results = await Promise.allSettled(affected.map((comment) => remove(comment.id)))
    return results.every((result) => result.status === 'fulfilled') ? 'done' : 'partly'
  }

  /** Speichert alle Kommentare als Datei, ersatzweise in der Zwischenablage */
  async function exportJson(): Promise<'saved' | 'copied'> {
    const data = toJson(comments.value, authorOf)
    const filename = `feedback-${new Date().toLocaleDateString('sv')}.json`
    const downloads = await window.claude?.use?.('downloads')
    if (downloads) {
      await downloads.save({ filename, data })
      return 'saved'
    }
    if (window.claude) {
      await navigator.clipboard.writeText(data)
      return 'copied'
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    link.download = filename
    link.click()
    URL.revokeObjectURL(link.href)
    return 'saved'
  }

  return {
    exportJson,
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
  }
}
