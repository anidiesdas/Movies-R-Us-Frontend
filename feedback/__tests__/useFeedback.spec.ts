import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { FeedbackComment } from '../comment'
import { useFeedback } from '../useFeedback'

const draft: Omit<FeedbackComment, 'id'> = {
  number: 1,
  kind: 'bug',
  text: 'Zu klein',
  status: 'open',
  createdAt: '2026-12-27T10:00:00Z',
  sentAt: null,
  light: null,
  authorId: 'u_2',
  authorName: '',
  target: {
    label: 'HomeView',
    components: ['HomeView'],
    file: 'HomeView.vue',
    selector: '.home',
    tag: 'div',
    classes: [],
    text: '',
    rect: { x: 0, y: 0, width: 1, height: 1 },
    styles: {},
    route: '/',
    viewport: { width: 390, height: 800 },
    theme: 'light',
    locale: 'de',
  },
}

/** Nachbau der Datenbank und Personen von claude.ai */
function fakeClaude(comments: ClaudeComments | null) {
  const docs = new Map<string, Record<string, unknown>>()
  let listener: ((snapshot: ClaudeSnapshot) => void) | undefined
  const changed = () => {
    listener?.({
      docs: [...docs].map(([id, data]) => ({ id, data: () => data })),
      metadata: { fromCache: false },
    })
    return Promise.resolve()
  }
  const db: ClaudeDb = {
    collection: () => ({
      doc: (id = `d${String(docs.size)}`) => ({
        id,
        set: (data) => (docs.set(id, data), changed()),
        update: (data) => (docs.set(id, { ...docs.get(id), ...data }), changed()),
        delete: () => (docs.delete(id), changed()),
      }),
      onSnapshot: (next) => {
        listener = next
        void changed()
        return () => undefined
      },
    }),
  }
  const user: ClaudeUser = {
    me: () => Promise.resolve({ id: 'u_1', name: 'Ani', canEdit: true }),
    can: () => Promise.resolve(true),
    profiles: () => Promise.resolve({ u_2: { name: 'Kim' } }),
  }
  const save = vi.fn<ClaudeDownloads['save']>().mockResolvedValue({})
  const parts = { db, user, comments, downloads: { save } }
  window.claude = { use: ((name: keyof typeof parts) => Promise.resolve(parts[name])) as never }
  return save
}

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  delete window.claude
})

describe('useFeedback', () => {
  it('speichert ohne claude.ai nur in diesem Browser', async () => {
    const feedback = useFeedback()
    await feedback.start()
    await feedback.add(draft)
    expect(feedback.source.value).toBe('local')

    const reloaded = useFeedback()
    await reloaded.start()
    expect(reloaded.comments.value).toHaveLength(1)
    await reloaded.remove(reloaded.comments.value[0]?.id ?? '')
    expect(reloaded.comments.value).toHaveLength(0)
  })

  it('zeigt Kommentare anderer mit Namen und sendet sie gesammelt an Claude', async () => {
    const sendToClaude = vi.fn<ClaudeComments['sendToClaude']>().mockResolvedValue({})
    fakeClaude({
      canSendToClaude: () => Promise.resolve('available'),
      anchorFor: () => Promise.resolve({}),
      sendToClaude,
    })
    const feedback = useFeedback()
    await feedback.start()
    await feedback.add(draft)
    await feedback.add({ ...draft, number: 2, authorId: 'u_1' })
    await flushPromises()
    expect(feedback.source.value).toBe('claude')
    expect(feedback.comments.value.map(feedback.authorOf)).toEqual(['Kim', 'Du'])

    expect(await feedback.sendToClaude(document.body)).toBe(true)
    expect(sendToClaude.mock.calls[0]?.[0].text).toContain('2 neue Kommentare')
    expect(feedback.unsent.value).toHaveLength(0)
    expect(feedback.comments.value.map((entry) => entry.light)).toEqual(['red', 'red'])
  })

  it('bittet um eine neue Fassung und verwirft offene Kommentare nur auf Wunsch', async () => {
    const sendToClaude = vi.fn<ClaudeComments['sendToClaude']>().mockResolvedValue({})
    const available = vi.fn<ClaudeComments['canSendToClaude']>().mockResolvedValue('available')
    fakeClaude({
      canSendToClaude: available,
      anchorFor: () => Promise.resolve({}),
      sendToClaude,
    })
    const feedback = useFeedback()
    await feedback.start()
    await feedback.add(draft)
    await feedback.add({ ...draft, number: 2, status: 'done' })
    await flushPromises()

    expect(await feedback.requestUpdate(document.body, 'abc1234', false)).toBe('done')
    expect(sendToClaude.mock.calls[0]?.[0].text).toContain('main abc1234')
    expect(sendToClaude.mock.calls[0]?.[0].text).toContain('1, bleiben erhalten')
    expect(feedback.comments.value).toHaveLength(2)

    // Kommt der Auftrag nicht an, bleibt alles, wie es ist
    available.mockResolvedValueOnce('unavailable')
    expect(await feedback.requestUpdate(document.body, 'abc1234', true)).toBe('failed')
    expect(feedback.comments.value).toHaveLength(2)

    expect(await feedback.requestUpdate(document.body, 'abc1234', true)).toBe('done')
    expect(feedback.comments.value.map((entry) => entry.status)).toEqual(['done'])
  })

  it('behält Kommentare als neu, wenn Claude nicht erreichbar ist', async () => {
    const save = fakeClaude(null)
    const feedback = useFeedback()
    await feedback.start()
    await feedback.add(draft)
    await flushPromises()
    expect(feedback.maySend.value).toBe(false)
    expect(await feedback.sendToClaude(document.body)).toBe(false)
    expect(feedback.unsent.value).toHaveLength(1)

    expect(await feedback.exportJson()).toBe('saved')
    expect(save.mock.calls[0]?.[0].filename).toMatch(/^feedback-\d{4}-\d{2}-\d{2}\.json$/)
  })
})
