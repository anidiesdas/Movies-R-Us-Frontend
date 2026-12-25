/** Was beim Teilen passiert ist */
export type ShareResult = 'shared' | 'copied' | 'cancelled'

export interface ShareData {
  title: string
  text: string
  url: string
}

/**
 * Teilt über die Web Share API (Handy) oder kopiert Text und Link in die Zwischenablage (Desktop).
 * Abbrechen im Teilen-Dialog ist kein Fehler; andere Fehler wirft die Funktion weiter.
 */
export async function shareOrCopy(data: ShareData): Promise<ShareResult> {
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share(data)
      return 'shared'
    }
    await navigator.clipboard.writeText(`${data.text} ${data.url}`)
    return 'copied'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'cancelled'
    }
    throw error
  }
}
