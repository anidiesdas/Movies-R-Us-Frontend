/** Gezeichnete Bilder der Vorführdaten; so braucht die App dafür kein Netz und keine fremden Rechte */

function hue(text: string): number {
  return Array.from(text).reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 7)
}

function escape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
}

function svg(width: number, height: number, content: string): string {
  const size = `width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"`
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" ${size}>${content}</svg>`)}`
}

/** Bricht einen Titel in Zeilen um, damit er auf das Poster passt */
export function titleLines(title: string, length = 13): string[] {
  const lines: string[] = []
  for (const word of title.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= length) {
      lines[lines.length - 1] = `${last} ${word}`
    } else {
      lines.push(word)
    }
  }
  return lines
}

/** Motiv je Genre, gezeichnet in einem Feld von 500 × 500 */
const MOTIFS: Record<string, string> = {
  Horror:
    '<path d="M110 430V230l70-60v-60l40 40 30-90 30 90 40-40v60l70 60v200Z"/><circle cx="250" cy="250" r="26" fill="gold"/>',
  'Science-Fiction':
    '<circle cx="250" cy="220" r="110"/><ellipse cx="250" cy="220" rx="190" ry="40" fill="none" stroke="white" stroke-width="12"/>',
  Fantasy: '<path d="M40 430 180 150l70 130 60-90 150 240Z"/><circle cx="360" cy="120" r="46"/>',
  Animation:
    '<circle cx="170" cy="190" r="80"/><circle cx="320" cy="150" r="56"/><circle cx="330" cy="310" r="96"/>',
  Musik:
    '<path d="M190 360V120l170-40v240" fill="none" stroke="white" stroke-width="26"/><circle cx="150" cy="365" r="46"/><circle cx="320" cy="325" r="46"/>',
  Liebesfilm:
    '<path d="M250 400C60 270 90 120 180 120c40 0 60 26 70 50 10-24 30-50 70-50 90 0 120 150-70 280Z"/>',
  Krimi:
    '<circle cx="215" cy="190" r="100" fill="none" stroke="white" stroke-width="28"/><path d="m290 265 110 120" stroke="white" stroke-width="36"/>',
  Western: '<circle cx="250" cy="170" r="90"/><path d="M0 430V320h140l30-60h70l20 60h240v110Z"/>',
  Komödie:
    '<circle cx="250" cy="220" r="130"/><path d="M180 240c30 70 110 70 140 0" fill="none" stroke="black" stroke-width="16"/>',
  Action: '<path d="M290 60 130 270h100l-40 170 190-230H270Z"/>',
  Drama: '<path d="M60 430V200h90v230M205 430V110h90v320M350 430V240h90v190"/>',
}

export function posterImage(title: string, genres: string[]): string {
  const tone = hue(title)
  const motif = MOTIFS[genres.find((genre) => genre in MOTIFS) ?? 'Drama'] ?? ''
  const lines = titleLines(title)
  const size = lines.length > 4 ? 42 : 54
  const text = lines
    .map(
      (line, index) =>
        `<text x="36" y="${String(714 - (lines.length - 1 - index) * (size + 6))}">${escape(line)}</text>`,
    )
    .join('')
  return svg(
    500,
    750,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${String(tone)} 60% 44%)"/><stop offset="1" stop-color="hsl(${String((tone + 60) % 360)} 65% 14%)"/></linearGradient></defs>` +
      `<rect width="500" height="750" fill="url(#g)"/><g fill="hsl(${String((tone + 35) % 360)} 85% 75%)" opacity=".8">${motif}</g>` +
      `<g fill="white" font-family="Arial, sans-serif" font-weight="700" font-size="${String(size)}">${text}</g>`,
  )
}

export function backdropImage(title: string): string {
  const tone = hue(title)
  return svg(
    1280,
    720,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${String(tone)} 60% 44%)"/><stop offset="1" stop-color="hsl(${String((tone + 60) % 360)} 65% 14%)"/></linearGradient></defs>` +
      `<rect width="1280" height="720" fill="url(#g)"/><circle cx="940" cy="210" r="${String(90 + (tone % 90))}" fill="hsl(${String((tone + 35) % 360)} 85% 75%)"/>` +
      `<path d="M0 ${String(480 + (tone % 80))} 380 340 720 ${String(500 - (tone % 60))} 1280 300V720H0Z" fill="hsl(${String(tone)} 60% 10%)"/>`,
  )
}

export function portraitImage(name: string): string {
  const tone = hue(name)
  return svg(
    185,
    278,
    `<rect width="185" height="278" fill="hsl(${String(tone)} 35% 72%)"/><g fill="hsl(${String(tone)} 35% 30%)"><circle cx="92" cy="110" r="46"/><path d="M12 278c0-120 160-120 160 0Z"/></g>`,
  )
}

export function logoImage(name: string): string {
  return svg(
    92,
    92,
    `<rect width="92" height="92" fill="hsl(${String(hue(name))} 65% 34%)"/><text x="46" y="62" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-weight="700" font-size="46">${escape(name.slice(0, 1))}</text>`,
  )
}
