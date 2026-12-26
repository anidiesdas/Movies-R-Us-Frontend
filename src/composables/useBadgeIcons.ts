/**
 * Icons der App je Meilenstein unter `src/assets/badges/`. Der Dateiname ist der Schlüssel in
 * Kleinbuchstaben mit `-` statt `_`, z. B. `first-movie.webp` für `FIRST_MOVIE`.
 */
const APP_ICONS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('@/assets/badges/*.webp', { eager: true, import: 'default' }),
  ).map(([path, url]) => [
    (path.split('/').pop() ?? '').replace('.webp', '').replace(/-/g, '_').toUpperCase(),
    url,
  ]),
)

/** Icon der App für einen Meilenstein, `null` ohne eigenes Icon */
export function appIconOf(milestoneKey: string): string | null {
  return APP_ICONS[milestoneKey] ?? null
}
