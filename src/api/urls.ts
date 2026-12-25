/**
 * Macht einen Pfad vom Backend (z. B. `/api/cosmetics/hair_curly/image?v=…`) zu einer vollständigen
 * Adresse. Läuft das Backend auf einem anderen Host (`VITE_API_BASE_URL`), zeigt sie dorthin;
 * `data:`-Adressen der Mocks bleiben, wie sie sind.
 */
export function backendUrl(path: string, apiBaseUrl: string): string {
  const base = new URL(apiBaseUrl, window.location.href)
  return new URL(path, base).href
}
