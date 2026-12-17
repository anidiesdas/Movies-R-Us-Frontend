import { onScopeDispose, ref, watch, type Ref } from 'vue'

/** Farben aus einem Poster für Hintergrund, Akzent und Text */
export interface PosterPalette {
  background: string
  accent: string
  text: string
}

type Rgb = [number, number, number]

/** Holt die Farbtöne aus einem Bild; austauschbar für Tests */
export type SwatchReader = (
  imageUrl: string,
) => Promise<{ darkVibrant: Rgb | null; vibrant: Rgb | null }>

/** Textfarben aus den Tokens; Farbwerte stehen nur in tokens.css */
const DARK_TEXT = 'var(--color-on-accent)'
const LIGHT_TEXT = 'var(--color-on-primary)'
const AA_CONTRAST = 4.5

function toCss([r, g, b]: Rgb): string {
  return `rgb(${String(Math.round(r))} ${String(Math.round(g))} ${String(Math.round(b))})`
}

function luminance([r, g, b]: Rgb): number {
  const channel = (value: number): number => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** Kontrast nach WCAG zwischen zwei Farben */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a) as [
    number,
    number,
  ]
  return (light + 0.05) / (dark + 0.05)
}

/** Heller oder dunkler Text, je nachdem was auf dem Hintergrund WCAG AA erreicht */
export function readableText(background: Rgb): string {
  return contrastRatio(background, [255, 255, 255]) >= AA_CONTRAST ? LIGHT_TEXT : DARK_TEXT
}

/** Liest die Farben mit node-vibrant; wird erst bei Bedarf geladen */
const vibrantReader: SwatchReader = async (imageUrl) => {
  const { Vibrant } = await import('node-vibrant/browser')
  const palette = await Vibrant.from(imageUrl).getPalette()
  return {
    darkVibrant: palette.DarkVibrant?.rgb ?? palette.DarkMuted?.rgb ?? null,
    vibrant: palette.Vibrant?.rgb ?? palette.LightVibrant?.rgb ?? null,
  }
}

/**
 * Posterfarben für die Detailansicht (CLAUDE.md, Standardwerte): `DarkVibrant` als Hintergrund,
 * `Vibrant` als Akzent, Textfarbe nach Kontrast. Ohne Poster oder bei Fehlern bleibt der Wert
 * `null` und die Ansicht nutzt die Design-Tokens.
 *
 * Die Farben setzt die Ansicht als CSS-Variablen (`--poster-background` usw.) auf ihr Wurzelelement.
 */
export function usePosterColors(
  imageUrl: Ref<string | null>,
  reader: SwatchReader = vibrantReader,
): Ref<PosterPalette | null> {
  const palette = ref<PosterPalette | null>(null)
  let run = 0
  let active = true

  onScopeDispose(() => {
    active = false
  })

  watch(
    imageUrl,
    async (url) => {
      const current = ++run
      palette.value = null
      if (!url) {
        return
      }
      try {
        const swatches = await reader(url)
        if (!active || current !== run || !swatches.darkVibrant) {
          return
        }
        palette.value = {
          background: toCss(swatches.darkVibrant),
          accent: toCss(swatches.vibrant ?? swatches.darkVibrant),
          text: readableText(swatches.darkVibrant),
        }
      } catch {
        // Ohne Farben sieht die Ansicht aus wie überall sonst; das ist kein Fehler für die Person.
      }
    },
    { immediate: true },
  )

  return palette
}
