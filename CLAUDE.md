# CLAUDE.md – Movies "R" Us Frontend

Anweisungen für Claude und alle, die an diesem Repository arbeiten. Diese Datei hält fest, **was** entschieden ist, **in welcher Reihenfolge** gebaut wird und **welche Standardwerte** gelten. Was die Funktionen tun, steht in der `README.md`.

## Projekt in einem Satz

Movies "R" Us ist ein sozialer Film-Tracker mit Gruppen (Studienprojekt „Komponentenbasierte Entwicklung“, HTW Berlin, WS 2026/27, Gruppe 8). Dieses Repository ist das Vue-Frontend; das Backend liegt in `anidiesdas/movies-r-us-backend`.

## Quellen und Vorrang

Bei Widersprüchen gilt die erste Quelle in dieser Liste:

1. **Diese `CLAUDE.md`**: Entscheidungen, Reihenfolge, Standardwerte
2. **`README.md`** dieses Repositorys: Funktionen, Komponenten, Technik
3. **`README.md` und `CLAUDE.md` des Backends**: Endpunkte, Datenmodell, Standardwerte der Fachlogik. Die REST-API richtet sich **immer** nach der Tabelle „REST-API“ in der Backend-README bzw. nach `/q/openapi`.
4. **Die Projektidee** (Google Doc, bereits abgegeben): nur Hintergrund, wird **nicht** mehr geändert

## Ausgangslage

Das Repository enthält bisher nur die README. In Meilenstein 0 wird das Projekt angelegt:

```bash
npm create vue@latest .   # TypeScript, Vue Router, Pinia, Vitest, Playwright, ESLint, Prettier
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa stylelint stylelint-config-standard-vue msw
npm install axios chart.js vue-chartjs pixi.js howler tesseract.js node-vibrant qrcode @vueuse/core
```

Danach Ordner wie in der README unter „Projektstruktur“ anlegen. `.idea/` gehört in die `.gitignore` und wird aus dem Repository entfernt.

## Feste Entscheidungen

Nicht neu diskutieren, sondern so umsetzen:

- **Technik:** Vue 3 mit Composition API und `<script setup lang="ts">`, Vite, Vue Router, Pinia, Tailwind CSS, Axios, vite-plugin-pwa.
- **Schichten:** View → Komponente → Store → API-Schicht. Komponenten rufen nie Axios oder `EventSource` direkt auf.
- **Ohne Backend entwickelbar:** Für jeden Endpunkt gibt es einen Mock-Service-Worker-Handler (`VITE_USE_MOCKS=true`), auch für die SSE-Streams.
- **Pflicht und optional:** Alles ist Pflicht außer KI-Funktionen und Benachrichtigungen. Fehlen diese im Backend, blendet das Frontend die Bedienelemente aus.
- **Mobile first:** Jede Seite muss am Smartphone voll bedienbar sein. Am Desktop gibt es für alle Gesten auch Tasten und Knöpfe.
- **Posterfarben nur in der Detailansicht eines Films und beim Swipen.** Überall sonst gelten die festen Design-Tokens.
- **Duell-Bewertung ist ein Extra-Modus**, erreichbar über das Profil bzw. die Filmliste; der normale Weg sind Sterne.
- **Geschmackslandkarte:** Ton ist standardmäßig **aus**. Neben der Karte gibt es immer die klassische Statistik (Diagramm und Tabelle). Kein Erkunden- oder Expeditionsmodus.
- **Scan:** Texterkennung mit Tesseract.js im Browser; Fotos verlassen das Gerät nicht, an das Backend gehen nur Textzeilen.
- **Trailer:** YouTube IFrame Player über `youtube-nocookie.com`, erst nach Nutzeraktion mit Ton.
- **Streaming-Anbieter:** Hinweis „Anbieterdaten von JustWatch“ immer sichtbar, wenn Anbieter angezeigt werden.
- **Kalender:** Andere Mitglieder sehen nur „frei“ oder „belegt“. Die Verbindung zu Google oder Outlook läuft über das Backend (OAuth); das Frontend speichert keine Kalender-Tokens.
- **Bewusst nicht umgesetzt:** „Second Screen“ (App begleitet den Film während des Schauens).
- **Sprache:** Oberfläche auf Deutsch, Code und Bezeichner auf Englisch. Alle Texte der Oberfläche liegen gesammelt in `src/i18n/de.ts`, damit sie leicht zu finden sind.
- **Geheimnisse:** Keine API-Schlüssel im Frontend; alles mit `VITE_` landet öffentlich im Build.

## Routen

| Pfad | View | Zugriff |
|---|---|---|
| `/login`, `/register` | `LoginView` | öffentlich |
| `/onboarding` | `OnboardingView` | angemeldet; nach der ersten Registrierung automatisch |
| `/` | `HomeView` | angemeldet |
| `/discover` | `DiscoverView` | angemeldet |
| `/trailers` | `TrailerFeedView` | angemeldet |
| `/duel` | `DuelView` | angemeldet |
| `/list` | `TrackerView` | angemeldet |
| `/scan` | `ScanView` | angemeldet |
| `/movie/:tmdbId` | `MovieDetailView` | angemeldet |
| `/stats` | `StatsView` | angemeldet |
| `/recap/:period` | `RecapView` | angemeldet |
| `/groups`, `/groups/:id` | `GroupsView`, `GroupDetailView` | angemeldet, Gruppe nur für Mitglieder |
| `/screen/:code` | `ScreenView` | angemeldet (wer den Raum öffnet) |
| `/join/:code` | `RemoteView` | öffentlich; Gäste geben nur einen Anzeigenamen ein |
| `/profile` | `ProfileView` | angemeldet |

## Umsetzungsreihenfolge

Die Reihenfolge folgt den Meilensteinen des Backends; mit Mock Service Worker kann das Frontend auch vorarbeiten. Jeder Meilenstein ist ein eigener Branch (`feature/<kurzname>`) und Pull Request. Ein Meilenstein ist fertig, wenn `npm run lint`, `npm run test` und `npm run build` grün sind, der Ablauf am Smartphone (Playwright, Gerät „Pixel 7“) und am Desktop funktioniert und es einen E2E-Test für den Hauptablauf gibt.

| # | Inhalt | Fertig, wenn |
|---|---|---|
| 0 | Grundgerüst: Projekt anlegen, Tailwind mit Design-Tokens, Router mit Login-Guard, Axios-Client mit Interceptors, Mock Service Worker, PWA, CI-Workflow, Dockerfile mit nginx | App startet, ist installierbar, CI grün |
| 1 | Login, Registrierung, Profil (Land, eigene Dienste) | Anmelden, Abmelden, `401` führt zum Login |
| 2 | Filmsuche, Detailansicht mit Posterfarben, Trailer, Anbieter mit Länderauswahl | Detailansicht färbt sich nach dem Poster, Text bleibt lesbar |
| 3 | Tracker mit Sternen, Status, Tags; CSV-Import mit Bestätigungsliste; Export; Scan | Import einer Letterboxd-Beispieldatei klappt im E2E-Test |
| 4 | Gruppen, Beitritt per Code, Gruppenfilme, Vorschläge der Mitglieder, eigene und Gruppenstatistiken mit Chart.js | Admin kann Wertungsmodus umstellen, Statistik ändert sich |
| 5 | Onboarding-Swipe (auch Filmreihen), Entdecken mit Stimmungs-Picker und Glücksrad, Duelle | Alle vier Gesten per Touch und per Tastatur |
| 6 | Trailer-Feed, Gruppenvorschläge für alle, Gruppen-Match live | Match erscheint bei zwei Browser-Kontexten gleichzeitig |
| 7 | Großbild-Modus (Bildschirm und Fernbedienung, QR-Code, Beitritt per Knopf), Poster-Quiz, Abzeichen, Challenges | Quiz mit einem Bildschirm und zwei Handys im E2E-Test |
| 8 | Geschmackslandkarte (PixiJS, Klänge), Geschmacks-Match, Rückblicke als teilbare Karten | Karte für Person und Gruppe; Rückblick als Bild speicherbar |
| 9 | Filmabende, Zusagen, Kalender verbinden, freie Abende eintragen, besten Abend anzeigen, `.ics` | Vorgeschlagener Abend passt zu den Verfügbarkeiten aus den Mocks |
| 10 | optional: KI-Wünsche, Benachrichtigungen | Ohne Backend-Unterstützung unsichtbar |

## Standardwerte

Für diese Detailfragen gibt es keine Vorgabe aus dem Team. **Nicht nachfragen, sondern so umsetzen.**

**Design**

- Logo, Maskottchen und endgültige Farben liegen noch nicht im Repository. Bis dahin Platzhalter in `src/assets/brand/` und diese Tokens in der Tailwind-Konfiguration: `primary` Kinorot (z. B. `#D7263D`), `surface` dunkles Anthrazit, `accent` Popcorn-Gelb, Schrift „Inter“ für Text und eine kräftige Display-Schrift für Überschriften. Sobald die echten Vorgaben kommen, werden nur die Tokens getauscht.
- Dunkles Design als Standard (passend zum Kino), helles Design über die Systemeinstellung.
- Posterfarben: Hauptfarbe aus dem `DarkVibrant`-Ton von node-vibrant für den Hintergrund, `Vibrant` für Akzente; Textfarbe nach Kontrast (WCAG AA) hell oder dunkel.

**Gesten**

- Ein Swipe zählt ab 30 % der Kartenbreite oder bei schneller Bewegung; sonst springt die Karte zurück.
- Tastatur: Pfeil rechts, links, hoch, runter. Zusätzlich vier Knöpfe unter der Karte.
- Filmreihen-Karte: drei Poster leicht versetzt nebeneinander, darunter der Name der Reihe.

**Geschmackslandkarte**

- Gebiete als weiche Flächen auf einer Inselkarte, Fläche proportional zur Zahl gesehener Filme je Genre.
- Gebäude und Figuren je Genre, z. B. Horror → Spukhaus, Science-Fiction → Raumstation, Western → Saloon, Liebesfilm → Pavillon, Animation → Zirkuszelt, Krimi → Detektivbüro, Dokumentarfilm → Museum, Komödie → Jahrmarkt.
- Zunächst einfache Formen mit PixiJS Graphics zeichnen. Grafiken und Klänge nur mit freier Lizenz (CC0) oder selbst erstellt; keine geschützten Inhalte.
- Klänge leise im Hintergrund, beim Antippen eines Gebiets etwas lauter; Ton-Schalter merkt sich die Wahl.

**Großbild-Modus**

- Der Bildschirm zeigt Code und QR-Code groß, darunter die beigetretenen Namen.
- Die Fernbedienung zeigt nur die nötigen Knöpfe (Swipe-Knöpfe beim Match, Antwortfelder beim Quiz).
- Bricht die SSE-Verbindung ab, verbindet die App nach 1, 2, 5 und dann alle 10 Sekunden neu und zeigt so lange einen Hinweis.

**Poster-Quiz:** Unschärfe per CSS-`filter: blur()` in 6 Stufen von 40 px bis 0; Eingabe als Auswahl aus vier Titeln (schneller auf dem Handy als Tippen).

**Rückblicke:** Karte im Format 1080 × 1920 Pixel, mit Canvas erzeugt; Teilen über die Web Share API, sonst Download als PNG.

**Kalender:** Eingabe freier Abende als Wochenraster für die nächsten 3 Wochen, Abende 18–24 Uhr.

## Arbeitsweise

- Vor jedem Commit `npm run lint`, `npm run test` und `npm run build`.
- Commits im Format Conventional Commits, z. B. `feat(discovery): Swipe-Gesten`.
- API-Typen möglichst mit `npm run api:types` aus `/q/openapi` erzeugen statt von Hand schreiben.
- Neue Endpunkte zuerst als Mock-Handler anlegen, dann die Oberfläche bauen.
- Barrierefreiheit: Jede Geste hat eine Alternative per Knopf, Bilder haben Alternativtexte, Kontrast mindestens WCAG AA.
- Wenn etwas hier und in der README fehlt: eine vernünftige, kleine Lösung wählen, sie unten unter „Entscheidungen während der Umsetzung“ eintragen und weitermachen.

## Stand

Nach jedem abgeschlossenen Meilenstein hier abhaken.

- [ ] 0 Grundgerüst
- [ ] 1 Login, Profil
- [ ] 2 Filmsuche, Detailansicht
- [ ] 3 Tracker, Import und Export, Scan
- [ ] 4 Gruppen, Statistiken
- [ ] 5 Onboarding-Swipe, Entdecken, Duelle
- [ ] 6 Trailer-Feed, Gruppenvorschläge, Gruppen-Match
- [ ] 7 Großbild-Modus, Quiz, Abzeichen, Challenges
- [ ] 8 Geschmackslandkarte, Geschmacks-Match, Rückblicke
- [ ] 9 Filmabende, Termine, Kalender
- [ ] 10 optional: KI, Benachrichtigungen

## Entscheidungen während der Umsetzung

_Noch keine._
