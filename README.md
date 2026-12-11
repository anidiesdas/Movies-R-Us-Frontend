# Movies "R" Us – Frontend

Persönlicher Filmtracker mit Gruppen und Gruppenstatistiken. Dieses Repository enthält die komponentenbasierte Single-Page-Application (SPA). Sie ist responsiv und als Progressive Web App (PWA) installierbar.

> Das Backend liegt in einem eigenen Repository: **movies-r-us-backend**. Beide Repositories sind über die OpenAPI-Spezifikation des Backends verbunden.

## Funktionen

**Pflicht**

- Registrierung und Login (JWT)
- Filmsuche über das Backend (Daten von TMDB)
- Persönlicher Tracker: Filme mit Status, Bewertung, Datum und Tags speichern
- Persönliche Statistiken mit Diagrammen
- Gruppen: erstellen, einladen, Rollen (Admin, Mitglied)
- Gruppenstatistiken; der Admin wählt den Wertungsmodus: alle Filme der Mitglieder oder nur Gruppenfilme
- Responsives Layout, als App installierbar (PWA)

**Optional**

- KI-Filmvorschläge (Gemini, über das Backend)
- Filmabende als Events
- Benachrichtigungen (Server-Sent Events, Web Push)
- Mitglieder schlagen Gruppenfilme vor, Admins nehmen sie auf

## Technologien

| Bereich | Technologie |
|---|---|
| Framework | Vue 3 (Composition API), TypeScript |
| Build | Vite, npm |
| Routing und Zustand | Vue Router, Pinia |
| Styling und CI | Tailwind CSS (mobile-first) |
| Diagramme | Chart.js |
| HTTP-Client | Axios |
| PWA | vite-plugin-pwa |
| Tests | Vitest, Vue Test Utils, Mock Service Worker, Playwright |
| Code-Qualität | ESLint, Prettier, Stylelint |
| Auslieferung | Docker, nginx, GitHub Actions |

## Voraussetzungen

- Node.js 20 LTS oder neuer und npm
- Laufendes Backend (Quarkus) unter `http://localhost:8080` **oder** Mock Service Worker für die Entwicklung ohne Backend
- Optional: Docker für den Container-Build

## Schnellstart

```bash
git clone https://github.com/<organisation>/movies-r-us-frontend.git
cd movies-r-us-frontend
npm install
cp .env.example .env
npm run dev
```

Die App läuft danach unter `http://localhost:5173`. Anfragen an `/api` leitet der Vite-Entwicklungsserver an das Backend weiter (Proxy in `vite.config.ts`).

## Umgebungsvariablen

| Variable | Beispiel | Beschreibung |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Basis-URL der REST-API |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Ziel des Entwicklungs-Proxys |
| `VITE_USE_MOCKS` | `false` | `true` startet Mock Service Worker statt echtem Backend |
| `VITE_VAPID_PUBLIC_KEY` | – | Öffentlicher Schlüssel für Web Push (optional) |

Variablen mit dem Präfix `VITE_` landen im ausgelieferten Code. Hier gehören **keine Geheimnisse** hinein; API-Schlüssel für TMDB und Gemini liegen ausschließlich im Backend.

## npm-Skripte

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver mit Hot Reload |
| `npm run build` | Typprüfung und Produktions-Build nach `dist/` |
| `npm run preview` | Produktions-Build lokal ansehen |
| `npm run lint` | ESLint |
| `npm run lint:style` | Stylelint für CSS und `<style>`-Blöcke |
| `npm run format` | Prettier |
| `npm run test` | Unit- und Komponententests mit Vitest |
| `npm run test:coverage` | Tests mit Abdeckungsbericht |
| `npm run test:e2e` | End-to-End-Tests mit Playwright |
| `npm run api:types` | TypeScript-Typen aus der OpenAPI-Spezifikation erzeugen (optional) |

## Projektstruktur

```text
src/
├── views/            Seiten: Login, Dashboard, Tracker, Filmdetail, Gruppen, Statistiken
├── components/       Wiederverwendbare UI-Komponenten
│   ├── FilmCard.vue
│   ├── RatingStars.vue
│   ├── StatChart.vue
│   └── GroupMemberList.vue
├── stores/           Pinia-Stores: auth, entries, groups, stats
├── api/              API-Schicht: Axios-Instanz und ein Modul je Ressource
├── router/           Routen und Login-Guard
├── assets/brand/     Logo, Maskottchen, Icons
├── styles/           Globale Styles und Tailwind-Einstieg
└── main.ts
tests/
├── unit/             Vitest und Vue Test Utils
├── mocks/            Mock-Service-Worker-Handler
└── e2e/              Playwright
```

## Komponentenarchitektur

Die Oberfläche ist in Schichten aufgebaut. Jede Schicht spricht nur mit der darunterliegenden:

1. **Views** setzen eine Seite aus Komponenten zusammen und sind an eine Route gebunden.
2. **UI-Komponenten** sind klein, wiederverwendbar und bekommen Daten über Props; Aktionen melden sie über Events.
3. **Pinia-Stores** halten den Zustand (angemeldeter Nutzer, Einträge, Gruppen, Statistiken) und rufen die API-Schicht auf.
4. **API-Schicht** kapselt alle HTTP-Aufrufe. Komponenten rufen Axios nie direkt auf.

## Anbindung an das Backend

- Kommunikation über **REST/JSON**; der Vertrag ist die OpenAPI-Spezifikation des Backends (Swagger UI unter `http://localhost:8080/q/swagger-ui`).
- Eine zentrale Axios-Instanz in `src/api/client.ts` setzt die Basis-URL und Timeouts.
- Ein **Request-Interceptor** hängt das JWT als `Authorization: Bearer <token>` an.
- Ein **Response-Interceptor** behandelt Fehler zentral: `401` führt zum Login, `400` zeigt Validierungsfehler am Formular.
- Optional erzeugt `npm run api:types` die TypeScript-Typen direkt aus `/q/openapi`, damit Frontend und Backend zusammenpassen.

## Corporate Identity

Farben, Schriften, Abstände und Radien sind zentral in `tailwind.config.ts` hinterlegt. Logo und Maskottchen liegen in `src/assets/brand/`. Komponenten verwenden nur diese Design-Tokens, keine fest eingetragenen Farbwerte.

## PWA

`vite-plugin-pwa` erzeugt Manifest und Service Worker. Die App lässt sich auf Smartphone und Desktop installieren; die Oberfläche wird zwischengespeichert und startet auch bei schwacher Verbindung.

## Tests

- **Unit- und Komponententests:** Vitest und Vue Test Utils prüfen Komponenten und Stores isoliert.
- **Mock Service Worker:** simuliert die REST-API, sodass Tests und Entwicklung ohne laufendes Backend möglich sind.
- **End-to-End:** Playwright testet komplette Abläufe (Login, Film eintragen, Gruppe anlegen) in mehreren Browsern und auf Smartphone-Größe.

## Code-Qualität

ESLint, Prettier und Stylelint laufen lokal und in jeder Pull-Request-Pipeline. Ein Pull Request wird nur gemergt, wenn Linting, Tests und Build grün sind.

## CI/CD

Die GitHub-Actions-Pipeline (`.github/workflows/ci.yml`) läuft bei jedem Push und Pull Request:

1. `npm ci`
2. `npm run lint` und `npm run lint:style`
3. `npm run test:coverage`
4. `npm run build`
5. `npm run test:e2e`
6. Docker-Image bauen

## Docker

```bash
docker build -t movies-r-us-frontend .
docker run -p 8081:80 movies-r-us-frontend
```

Das Dockerfile baut die App mit Node und liefert `dist/` mit nginx aus. nginx leitet `/api` an das Backend weiter.

## Mitarbeit

- Branches: `feature/<kurzname>`, `fix/<kurzname>`
- Commits im Format Conventional Commits, z. B. `feat: Bewertung per Sterne`
- Änderungen nur per Pull Request mit mindestens einem Review

## Team

Gruppe 8 · Komponentenbasierte Entwicklung, HTW Berlin, Wintersemester 2026/27

- Hoang An Nguyen
- Walter Mtanda
