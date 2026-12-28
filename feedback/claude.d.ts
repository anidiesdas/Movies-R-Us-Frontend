/** Stand von `main`, aus dem gebaut wurde (`vite.feedback.config.ts`) */
declare const __FEEDBACK_BUILD__: { commit: string; date: string }

/** Ausschnitt der Schnittstelle, die claude.ai einer veröffentlichten Seite bereitstellt */

interface ClaudeSnapshot {
  docs: { id: string; data: () => Record<string, unknown> | undefined }[]
  metadata: { fromCache: boolean }
}

interface ClaudeDocument {
  id: string
  set: (data: Record<string, unknown>) => Promise<void>
  update: (data: Record<string, unknown>) => Promise<void>
  delete: () => Promise<void>
}

interface ClaudeDb {
  collection: (path: string) => {
    doc: (id?: string) => ClaudeDocument
    onSnapshot: (next: (snapshot: ClaudeSnapshot) => void, error?: () => void) => () => void
  }
}

interface ClaudeComments {
  canSendToClaude: () => Promise<string>
  anchorFor: (element: Element) => Promise<unknown>
  sendToClaude: (target: { anchor: unknown; text: string }) => Promise<unknown>
}

interface ClaudeUser {
  me: () => Promise<{ id: string | null; name: string; canEdit: boolean }>
  can: (name: string) => Promise<boolean | null>
  profiles: (ids: string[]) => Promise<Record<string, { name: string }>>
}

interface ClaudeDownloads {
  save: (file: { filename: string; data: string }) => Promise<unknown>
}

interface ClaudeHot {
  data?: unknown
  snapshot?: (take: () => unknown) => void
}

interface Window {
  claude?: {
    use?: {
      (name: 'db'): Promise<ClaudeDb | null>
      (name: 'user'): Promise<ClaudeUser | null>
      (name: 'downloads'): Promise<ClaudeDownloads | null>
      (name: 'comments'): Promise<ClaudeComments | null>
    }
    hot?: ClaudeHot
  }
}
