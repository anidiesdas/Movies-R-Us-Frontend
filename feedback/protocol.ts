/** Nachrichten zwischen Hülle (Kommentarliste) und Vorschau (App im `<iframe>`) */

/** Das markierte Element, so beschrieben, dass man es im Code wiederfindet */
export interface FeedbackTarget {
  /** Kurzer Name für die Liste, z. B. „BadgeTile › Kleine Tüte Popcorn“ */
  label: string
  /** Vue-Komponente, die das Element zeichnet, und ihre Eltern von innen nach außen */
  components: string[]
  /** Datei der Komponente, z. B. `BadgeTile.vue` */
  file: string | null
  /** CSS-Pfad, über den die Vorschau das Element wiederfindet */
  selector: string
  tag: string
  classes: string[]
  /** Sichtbarer Text, gekürzt */
  text: string
  /** Lage und Größe im Fenster der Vorschau */
  rect: { x: number; y: number; width: number; height: number }
  /** Wichtige berechnete Stile */
  styles: Record<string, string>
  route: string
  viewport: { width: number; height: number }
  /** Gewähltes Format der Vorschau (`devices.ts`); trägt die Hülle ein */
  device?: string
  theme: string
  locale: string
}

/**
 * Ampel von Claude: `green` umgesetzt, `yellow` notiert, im Backlog oder in Arbeit, `red` noch nicht
 * berücksichtigt oder so groß, dass es erst eine Bestätigung im Chat braucht.
 */
export type FeedbackLight = 'red' | 'yellow' | 'green'

/** Nadel an einem kommentierten Element */
export interface FeedbackPin {
  id: string
  number: number
  light: FeedbackLight | null
  selector: string
  route: string
}

export type ThemeName = 'light' | 'dark'

/** Dateien der Vorschau; nimmt `receiver.js` an, bevor die App startet */
export interface FilesMessage {
  type: 'files'
  script: string
  styles: string
  images: Record<string, Blob>
}

export type ShellMessage =
  | { type: 'mode'; on: boolean }
  | { type: 'pins'; pins: FeedbackPin[] }
  | { type: 'open'; route: string; selector?: string }
  | { type: 'theme'; theme: ThemeName }
  /** Gleicht die Verkleinerung der Vorschau aus, damit Nadeln lesbar bleiben */
  | { type: 'zoom'; factor: number }
  | { type: 'widen' }
  | { type: 'clear' }

export type AppMessage =
  | { type: 'ready'; route: string; theme: ThemeName }
  | { type: 'route'; route: string }
  | { type: 'picked'; target: FeedbackTarget }
  | { type: 'mode'; on: boolean }
  | { type: 'pin'; id: string }
  /** Antwort auf `open` mit `selector`: ob das Element zu sehen ist */
  | { type: 'found'; ok: boolean }
