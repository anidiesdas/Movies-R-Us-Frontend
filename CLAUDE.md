# CLAUDE.md – Movies "R" Us Frontend

Anweisungen für Claude und alle, die an diesem Repository arbeiten. Diese Datei hält fest, **was** entschieden ist, **in welcher Reihenfolge** gebaut wird und **welche Standardwerte** gelten. Was die Funktionen tun, steht in der `README.md`.

## Projekt in einem Satz

Movies "R" Us ist ein sozialer Film-Tracker mit Gruppen (Studienprojekt „Komponentenbasierte Entwicklung“, HTW Berlin, WS 2026/27, Gruppe 8). Dieses Repository ist das Vue-Frontend; das Backend liegt in `anidiesdas/movies-r-us-backend`.

## Quellen und Vorrang

Bei Widersprüchen gilt die erste Quelle in dieser Liste:

1. **Diese `CLAUDE.md`**: Entscheidungen, Reihenfolge, Standardwerte
2. **`KONVENTIONEN.md`**: Benennung (BEM), Farben (`rgb()`), Code-Stil, Tests, Git. **Wird streng bewertet; jede Änderung muss sie einhalten.**
3. **`README.md`** dieses Repositorys: Funktionen, Komponenten, Technik
4. **`README.md` und `CLAUDE.md` des Backends**: Endpunkte, Datenmodell, Standardwerte der Fachlogik. Die REST-API richtet sich **immer** nach der Tabelle „REST-API“ in der Backend-README bzw. nach `/q/openapi`.
5. **Die Projektidee** (Google Doc, bereits abgegeben): nur Hintergrund, wird **nicht** mehr geändert

## Ausgangslage

Das Vue-Projekt ist angelegt (Meilenstein 0). Konfigurationen der Werkzeuge: `eslint.config.ts`, `.prettierrc.json`, `.stylelintrc.json`, `.editorconfig`, `tsconfig*.json`. Design-Tokens stehen in `src/styles/tokens.css`.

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
- **Gamification ohne Druck und ohne Geld:** Avatar, Erfahrungspunkte, Level, Spielfeld mit Timeline-Highlights und Cosmetics; keine Käufe. Avatare werden aus SVG-Teilen gezeichnet, kein Foto-Upload.
- **Bewusst nicht umgesetzt:** „Second Screen“ (App begleitet den Film während des Schauens).
- **Sprache:** Oberfläche auf Deutsch und Englisch, Code und Bezeichner auf Englisch. Alle Texte der Oberfläche liegen gesammelt in `src/i18n/de.ts` und `src/i18n/en.ts`, damit sie leicht zu finden sind.
- **Geheimnisse:** Keine API-Schlüssel im Frontend; alles mit `VITE_` landet öffentlich im Build.

## Routen

| Pfad | View | Zugriff |
|---|---|---|
| `/login`, `/register` | `LoginView` | öffentlich |
| `/onboarding` | `OnboardingView` (Checkliste) | angemeldet; nach der ersten Registrierung automatisch |
| `/onboarding/swipe` | `OnboardingSwipeView` | angemeldet |
| `/` | `HomeView` | öffentlich; Gäste sehen Trends, Suche und einen Hinweis zur Registrierung |
| `/discover` | `DiscoverView` | angemeldet |
| `/trailers` | `TrailerFeedView` | angemeldet |
| `/duel` | `DuelView` | angemeldet |
| `/list` | `TrackerView` („Meine Filme“) | angemeldet |
| `/scan` | `ScanView` | angemeldet |
| `/movie/:tmdbId` | `MovieDetailView` | öffentlich; Gruppen und eigene Dienste nur angemeldet |
| `/stats` | `StatsView` | angemeldet |
| `/recap/:period` | `RecapView` (`2026-11` oder `2026`) | angemeldet |
| `/progress` | `ProgressView` (Fortschritt und Abzeichen) | angemeldet |
| `/avatar` | `AvatarView` (Avatar ändern) | angemeldet |
| `/import` | `ImportView` (Import und Export) | angemeldet |
| `/groups`, `/groups/:id` | `GroupsView`, `GroupDetailView` | angemeldet, Gruppe nur für Mitglieder |
| `/screen/:code` | `ScreenView` | angemeldet (wer den Raum öffnet) |
| `/join/:code` | `RemoteView` | öffentlich; Gäste geben nur einen Anzeigenamen ein |
| `/admin/login`, `/admin` | `AdminLoginView`, `AdminView` | eigener Zugang der Verwaltung, nicht in der App verlinkt |
| `/profile` | `ProfileView` | angemeldet |
| `/settings` | `SettingsView` (App-Einstellungen) | angemeldet |
| `/settings/privacy` | `PrivacyView` (Privatsphäre, Sitzungen, Konto löschen) | angemeldet |

## Umsetzungsreihenfolge

Die Reihenfolge ist verbindlich und folgt dem Backend: **erst Konventionen, dann Datenmodell und Schnittstellen, dann die Basics, dann die Features.** Mit Mock Service Worker kann das Frontend vorarbeiten. Jeder Meilenstein ist ein eigener Branch (`feature/m<nr>-<inhalt>`, benannt nach dem, was er umsetzt) und Pull Request; es gilt die Definition of Done aus `KONVENTIONEN.md`.

| # | Inhalt | Fertig, wenn |
|---|---|---|
| 0 | **Konventionen und Grundgerüst:** `KONVENTIONEN.md`, ESLint, Prettier, Stylelint (BEM, `rgb()`), EditorConfig, Design-Tokens mit den Markenfarben, Logos, Pull-Request-Vorlage, Vue-Projekt, CI-Workflow | `npm run lint`, `npm run lint:style`, `npm run test` und `npm run build` grün; CI läuft |
| 1 | **Schnittstellen und Gerüst:** API-Schicht mit einem Modul je Backend-Modul, Typen aus `/q/openapi`, Mock-Handler für **alle** Endpunkte, alle Routen mit leeren Views, Login-Guard, App-Layout mit Navigation | Jede Route ist erreichbar; Mocks liefern für jeden Endpunkt Beispieldaten |
| 2 | **Konto und Anmeldung:** Registrieren, Login, automatische Token-Erneuerung, Logout, Profil, Passwort ändern, Konto löschen; Avatar-Editor mit Starter-Set; Level-Anzeige | `401` führt zum Login; Formulare zeigen Feldfehler; Konto löschen fragt nach |
| 3 | **Katalog und Filmliste (Basics):** Suche, Detailansicht mit Posterfarben, Trailer, Anbieter mit Länderauswahl; Film als gesehen oder auf die Watchlist, ändern, löschen | Alle Grenzfälle aus der Backend-`CLAUDE.md` haben eine verständliche Anzeige (z. B. „Schon in deiner Liste – öffnen?“); keine doppelten Klicks möglich |
| 4 | **Import und Export:** CSV hochladen, unsichere Treffer bestätigen, Export herunterladen | Import einer Letterboxd-Beispieldatei klappt im E2E-Test |
| 5 | **Gruppen und Statistiken:** Gruppen, Beitritt per Code, Gruppenfilme, Vorschläge der Mitglieder, eigene und Gruppenstatistiken mit Chart.js | Admin kann Wertungsmodus umstellen, Statistik ändert sich |
| 6 | **Entdecken I:** Onboarding-Swipe (auch Filmreihen), Entdecken mit Stimmungs-Picker und Glücksrad, Duelle, Scan | Alle vier Gesten per Touch und per Tastatur |
| 7 | **Entdecken II:** Trailer-Feed, Gruppenvorschläge für alle, Gruppen-Match live | Match erscheint bei zwei Browser-Kontexten gleichzeitig |
| 8 | **Gamification:** Spielfeld mit Welten und Timeline, Cosmetics, Abzeichen, Challenges; Großbild-Modus mit Poster-Quiz | Avatar läuft zum neuen Feld; Quiz mit einem Bildschirm und zwei Handys im E2E-Test |
| 9 | **Statistiken erweitert:** Geschmackslandkarte, Geschmacks-Match, Rückblicke als teilbare Karten | Karte für Person und Gruppe; Rückblick als Bild speicherbar |
| 10 | **Filmabende und Termine:** Filmabende, Zusagen, Kalender verbinden, freie Abende, besten Abend anzeigen, `.ics` | Vorgeschlagener Abend passt zu den Verfügbarkeiten aus den Mocks |
| 11 | optional: KI-Wünsche, Benachrichtigungen | Ohne Backend-Unterstützung unsichtbar |

## Standardwerte

Für diese Detailfragen gibt es keine Vorgabe aus dem Team. **Nicht nachfragen, sondern so umsetzen.**

### Design

- **Markenfarben** (nur über Tokens verwenden, siehe `KONVENTIONEN.md`):

  | Token | Farbe | Einsatz |
  |---|---|---|
  | `primary` | `rgb(15 80 194)` Blau | Logo, Hauptknöpfe, Links, aktive Navigation |
  | `neutral` | `rgb(149 156 168)` Grau | Rahmen, Sekundärtext, inaktive Elemente, Maskottchen |
  | `accent` | `rgb(255 229 130)` Gelb | Hervorhebungen, XP, Abzeichen, Level-Aufstieg (Funkeln wie im Logo) |

  Hellere und dunklere Stufen (`primary-100` … `primary-900`) werden aus diesen Farben abgeleitet. Gelb ist auf Weiß zu hell für Text; Text auf Gelb immer dunkel.
- **Logos** liegen in `src/assets/brand/`: `logo-wordmark.webp` (Schriftzug mit Maskottchen, für Kopfzeile und Login) und `logo-icon.webp` (das „R“ mit Maskottchen, für App-Icon, Favicon und kleine Flächen). Das Maskottchen ist ein Wolf.
- Design wie das System als Standard, hell passend zum Logo auf Weiß; Hell, Dunkel oder System sind im Profilmenü und in den App-Einstellungen wählbar.
- Schriften: **Rubik** für Fließtext (`--font-sans`), **Special Gothic Expanded One** für Überschriften `h1` bis `h3` (`--font-display`), beide selbst gehostet über Fontsource. Der Name „Movies "R" Us“ steht in der Markenschrift **Toys R Us** (`--font-brand`), selbst gehostet in `src/assets/fonts/toys-r-us.woff2` (ohne Umlaute, nur für den Namen).
- Posterfarben: Hauptfarbe aus dem `DarkVibrant`-Ton von node-vibrant für den Hintergrund, `Vibrant` für Akzente; Textfarbe nach Kontrast (WCAG AA) hell oder dunkel.

### Gesten

- Ein Swipe zählt ab 30 % der Kartenbreite oder bei schneller Bewegung; sonst springt die Karte zurück.
- Tastatur: Pfeil rechts, links, hoch, runter. Zusätzlich vier Knöpfe unter der Karte.
- Filmreihen-Karte: drei Poster leicht versetzt nebeneinander, darunter der Name der Reihe.

### Geschmackslandkarte

- Gebiete als weiche Flächen auf einer Inselkarte, Fläche proportional zur Zahl gesehener Filme je Genre.
- Gebäude und Figuren je Genre, z. B. Horror → Spukhaus, Science-Fiction → Raumstation, Western → Saloon, Liebesfilm → Pavillon, Animation → Zirkuszelt, Krimi → Detektivbüro, Dokumentarfilm → Museum, Komödie → Jahrmarkt.
- Zunächst einfache Formen mit PixiJS Graphics zeichnen. Grafiken und Klänge nur mit freier Lizenz (CC0) oder selbst erstellt; keine geschützten Inhalte.
- Klänge leise im Hintergrund, beim Antippen eines Gebiets etwas lauter; Ton-Schalter merkt sich die Wahl.

### Großbild-Modus

- Der Bildschirm zeigt Code und QR-Code groß, darunter die beigetretenen Namen.
- Die Fernbedienung zeigt nur die nötigen Knöpfe (Swipe-Knöpfe beim Match, Antwortfelder beim Quiz).
- Bricht die SSE-Verbindung ab, verbindet die App nach 1, 2, 5 und dann alle 10 Sekunden neu und zeigt so lange einen Hinweis.

**Poster-Quiz:** Unschärfe per CSS-`filter: blur()` in 6 Stufen von 40 px bis 0; Eingabe als Auswahl aus vier Titeln (schneller auf dem Handy als Tippen).

**Rückblicke:** Karte im Format 1080 × 1920 Pixel, mit Canvas erzeugt; Teilen über die Web Share API, sonst Download als PNG.

**Kalender:** Eingabe freier Abende als Wochenraster für die nächsten 3 Wochen, Abende 18–24 Uhr.

## Arbeitsweise

- **`KONVENTIONEN.md` immer einhalten**; sie wird streng bewertet.
- **Pull Requests immer als Paket:** Ein Pull Request enthält genau ein zusammenhängendes Thema (ein Meilenstein oder ein Feature) mit Code, Tests und Doku, nichts Fremdes und nichts Halbes.
- **Branches genau nach dem benennen, was umgesetzt wurde:** `<art>/<inhalt>`, z. B. `feature/m3-watchlist-und-gesehen`, `fix/doppelter-eintrag-409`, `docs/readme-und-claude-md`. Hat sich der Inhalt während der Arbeit verändert, den Branch vor dem Pull Request umbenennen (`git branch -m`, neu pushen, alten Remote-Branch löschen). Keine allgemeinen oder automatisch erzeugten Namen wie `dev`, `update` oder `claude/…`. Details in `KONVENTIONEN.md`, Abschnitt Git.
- Vor jedem Commit `npm run lint`, `npm run lint:style`, `npm run test` und `npm run build`.
- Commits im Format Conventional Commits, z. B. `feat(discovery): Swipe-Gesten`.
- API-Typen möglichst mit `npm run api:types` aus `/q/openapi` erzeugen statt von Hand schreiben.
- Neue Endpunkte zuerst als Mock-Handler anlegen, dann die Oberfläche bauen.
- Barrierefreiheit: Jede Geste hat eine Alternative per Knopf, Bilder haben Alternativtexte, Kontrast mindestens WCAG AA.
- Wenn etwas hier und in der README fehlt: eine vernünftige, kleine Lösung wählen, sie unten unter „Entscheidungen während der Umsetzung“ eintragen und weitermachen.

## Stand

Nach jedem abgeschlossenen Meilenstein hier abhaken.

- [x] 0 Konventionen und Grundgerüst
- [ ] 1 Schnittstellen und Gerüst
- [ ] 2 Konto und Anmeldung
- [ ] 3 Katalog und Filmliste
- [ ] 4 Import und Export
- [ ] 5 Gruppen und Statistiken
- [ ] 6 Entdecken I
- [ ] 7 Entdecken II
- [ ] 8 Gamification
- [ ] 9 Statistiken erweitert
- [ ] 10 Filmabende und Termine
- [ ] 11 optional: KI, Benachrichtigungen

## Entscheidungen während der Umsetzung

- **Paket „Startseite, Profil, Gruppen und Filmdetails“ vor den Meilensteinen:** Auf Wunsch des Teams entstanden Anmeldung, Registrierung, Startseite, Filmdetails, Profil (mit Konto löschen) und Gruppen als ein Paket, passend zum Backend-Paket „Konten, Katalog, Gruppen und Datenbank“. Die Meilensteine 1, 2, 3 und 5 sind damit teilweise erledigt und werden erst abgehakt, wenn ihr ganzer Umfang steht.
- **API-Typen:** `src/api/schema.d.ts` wird mit `npm run api:types` erzeugt. `openapi-typescript` läuft über `npx`, weil es TypeScript 6 noch nicht als Peer akzeptiert. `src/api/types.ts` macht daraus mit `Strict<T>` Pflichtfelder (das Backend liefert immer alle Felder) und mit `Nullable<T, K>` die Felder, die `null` sein dürfen (Poster, Laufzeit usw.).
- **Sitzung:** Zugriffstoken nur im Speicher, Refresh-Token in `localStorage`. Mehrere `401` lösen eine einzige Erneuerung aus; kommt ein `401` erst nach der Erneuerung an, wird die Anfrage ohne zweite Erneuerung wiederholt. Nach einem Passwortwechsel meldet die App mit dem neuen Passwort wieder an, weil das Backend alle Refresh-Tokens widerruft.
- **Router als Fabrik:** `createAppRouter(history)` erlaubt in Tests eine Memory-History. Der veraltete `scrollBehavior` ist durch einen `afterEach`-Hook ersetzt, der neue Seiten oben beginnt.
- **Posterfarben** setzt die Detailansicht als CSS-Variablen (`--poster-background`, `--poster-accent`, `--poster-text`) per `style.setProperty`; so stehen Farbwerte nie im Code. `node-vibrant` wird erst in der Detailansicht nachgeladen.
- **Logos zugeschnitten:** `logo-wordmark-tight.webp` und `logo-icon-tight.webp` sind die Originale ohne Rand, damit sie in Kopfzeile und Login in der richtigen Größe erscheinen. Farben und Form sind unverändert.
- **Mocks nur unter `/api/`:** Die Handler-Pfade beginnen mit `*/api/`, damit Mock Service Worker beim Neuladen von `/groups` oder `/profile` nicht die Seite selbst abfängt.
- **E2E mit Mocks:** Playwright startet `vite --mode e2e` auf Port 5174 (`.env.e2e` mit `VITE_USE_MOCKS=true`); die CI braucht so weder Backend noch TMDB-Schlüssel.
- **Stöbern ohne Anmeldung:** Startseite und Filmdetails sind wie bei TMDB oder IMDb öffentlich (`meta.public`), das Backend gibt den Katalog ohne JWT heraus. Gäste sehen in der Kopfzeile „Anmelden“ und „Registrieren“; Gruppen und Profil führen weiter zum Login.
- **Logos ohne Fläche:** Schriftzug und Maskottchen stehen überall direkt auf dem Seitenhintergrund, ohne weiße Platte, Aufkleber, Kreis oder Schatten dahinter. Startseiten-Kopf und Anmeldeseite haben deshalb keinen blauen Hintergrund mehr.
- **Labels:** Eingabefelder stecken im `<label>` und sind zusätzlich per `for` verknüpft (Regel `vuejs-accessibility/label-has-for`). Knöpfe wie „Passwort anzeigen“ liegen außerhalb des Labels, damit sie nicht zum Namen des Feldes gehören.
- **Design-Skill Impeccable:** Der Skill [Impeccable](https://impeccable.style) (Apache 2.0, Version 4.13.16) liegt unverändert unter `.claude/skills/impeccable/`, seine Hilfsagenten unter `.claude/agents/`. Aufruf in Claude Code mit `/impeccable audit`, `/impeccable critique` usw. Als Fremdcode ist er von Prettier, ESLint, oxlint und markdownlint ausgenommen. Die automatischen Hooks (Prüfung nach jeder Änderung) sind bewusst nicht aktiviert, damit niemand ungefragt ein heruntergeladenes Programm bei jedem Speichern ausführt; das Programm des Skills (`scripts/impeccable`) lädt seine Engine beim ersten Aufruf von GitHub und prüft sie per Prüfsumme.
- **Trailer ohne Anfrage an YouTube vor dem Klick:** Die Vorschau zeigt das Hintergrundbild des Films aus dem eigenen Katalog statt des YouTube-Vorschaubilds (`i.ytimg.com`). Erst der Klick lädt den Player von `youtube-nocookie.com`; danach liegt der Tastaturfokus im Player.
- **Weniger Bewegung:** Bei `prefers-reduced-motion` werden Übergänge kurz und laufen Animationen nur einmal. Klassen mit eigener endloser Animation (Platzhalter, Funkeln) schalten sie selbst ab, weil die globale Regel mit `*` gegen Klassen nicht gewinnt und `!important` verboten ist.
- **Ränder und Fokus von Eingabefeldern:** Felder nutzen `--color-border-field` (mindestens 3:1 zum Hintergrund, WCAG 1.4.11); der Fokus nutzt `--color-focus` und `--color-focus-ring`, damit er auch im Dark Mode passt.
- **Kaputte Bilder:** `useBrokenImages()` merkt sich Bilder, die nicht laden; Ansichten blenden sie aus oder zeigen einen Platzhalter (bei Personen die Initialen) statt des kaputten Bildsymbols.
- **„Zurück“ in den Filmdetails:** Gibt es keine vorige Seite in der App (`history.state.back`), führt der Knopf zur Startseite, statt die App zu verlassen.
- **Drei getrennte Bereiche:** Kopfzeile (Desktop) und Tab-Leiste (Handy) zeigen dieselben drei Bereiche aus `src/router/areas.ts`: Entdecken (`/`), Meine Filme (`/list`) und Gruppen (`/groups`). Das Profil ist kein Tab, sondern steckt im Menü am Avatar.
- **Tab-Leiste wie bei Instagram:** Am Desktop stehen die Bereiche oben in der Kopfzeile mit Symbol und Text. Am Handy schwebt unten eine abgerundete Leiste mit Abstand zum Rand, nur mit Symbolen (Name per `aria-label` und `title`); der aktive Bereich bekommt eine Pille dahinter. Ganz rechts sitzt der Avatar und öffnet das Profilmenü nach oben (`ProfileMenu` mit `placement="up"`); das Profilmenü in der Kopfzeile ist am Handy ausgeblendet. Jedes Menü hat eine eigene ID (`useId`).
- **Profilmenü:** `ProfileMenu` folgt dem WAI-ARIA-Muster „Menu Button“ (Pfeiltasten, Pos1, Ende, Escape, Klick außerhalb schließt). Einträge: Profil bearbeiten, Avatar ändern, Fortschritt und Abzeichen, Privatsphäre, App-Einstellungen, Teilen, Design (`menuitemradio`) und Abmelden. Teilen nutzt die Web Share API, sonst kopiert es den Link in die Zwischenablage.
- **Privatsphäre statt Profil:** Sitzungen (abmelden, überall abmelden) und Konto löschen sind aus dem Profil auf `/settings/privacy` umgezogen; das Profil behält Name, Land, Dienste und Passwort. `useSignOut()` meldet an allen Stellen gleich ab und vergisst Gruppen und Filmliste im Speicher.
- **Dunkles Design per Wahl:** Statt nur `prefers-color-scheme` gilt `:root[data-theme='dark']`. Der Store `settings` (nur auf dem Gerät, `localStorage`-Schlüssel `moviesrus.theme`) löst „wie das System“ selbst auf und folgt Wechseln des Betriebssystems. Ein kleines Skript in `index.html` setzt `data-theme` vor dem ersten Zeichnen, damit nichts hell aufblitzt.
- **Filmliste nur mit Datum:** Wie im Backend speichert „gesehen“ nur den Tag (`watchedOn`, `2026-12-17`); gespeichert am ist `createdAt` mit Uhrzeit. `EntryPanel` in den Filmdetails setzt Filme auf die Watchlist oder als gesehen (`DateField`, voreingestellt auf heute, nicht in der Zukunft; Bewertung optional). Ein `409` zeigt „Schon in deiner Liste.“ mit „Eintrag öffnen“. Der Store `entries` lädt die Liste seitenweise ganz und rechnet die Zahlen in „Meine Filme“ selbst aus, bis es Statistik-Endpunkte gibt.
- **Profil mit Registrierungszeitpunkt:** Das Profil zeigt Datum und Uhrzeit der Registrierung (`createdAt`) und „Seit X Tagen dabei“.
- **Vue Devtools nicht in E2E:** Im Modus `e2e` lädt `vite.config.ts` die Devtools nicht; ihre Leiste lag unten mittig über der Tab-Leiste und fing in Playwright Klicks ab.
- **Gerüst mit Seitenplan:** Alle Routen der Tabelle oben bestehen. Noch nicht gebaute Seiten zeigen `PagePlaceholder` mit Plan, Meilenstein und Links „Weiter zu“; die Wege stehen in `src/router/sitemap.ts`, als Diagramm in `docs/seitenplan.md`, und ein Test prüft, dass jede Route von der Startseite aus erreichbar ist. Der Avatar lässt sich über das Profilmenü („Avatar ändern“), den Stift am Avatar in „Meine Filme“ und im Profil ändern. Die Statistiken (stats.fm-artig mit Zeitraum und Kategorie) erreicht man aus „Meine Filme“. Nach der Registrierung öffnet sich das Onboarding (Avatar, dann Import oder Swipe), wenn kein anderes Ziel ansteht. Ein Klick aufs Logo führt auch auf der Anmeldeseite zur Startseite. Der Großbild-Raum hat bis Meilenstein 7 den Beispielcode `KINO42`.
- **Nochmal gesehen, Bearbeiten, Entfernen:** Bei gesehenen Filmen gibt es „Nochmal gesehen“ (`POST …/rewatch` mit `version`, zählt `rewatchCount` hoch, heute als Datum) in den Filmdetails und in „Meine Filme“. „Bearbeiten“ ändert Status, Datum, Bewertung und Tags; Tags werden wie im Backend getrimmt, klein geschrieben und ohne doppelte gespeichert, mehr als 10 oder länger als 30 Zeichen sperrt schon den Knopf. Wer zurück auf die Watchlist stellt, verliert Datum und Bewertung. Antwortet das Backend mit `409`, weil ein anderes Gerät den Eintrag geändert hat, lädt die App ihn neu und bittet, es nochmal zu versuchen. Entfernen fragt immer nach (`ConfirmDialog`) und sagt, dass die XP wieder abgezogen werden.
- **Erfahrungspunkte und Level:** Der Store `progress` lädt `/api/me/progress` nach der Anmeldung und nach jeder Änderung der Filmliste neu; steigt die Zahl, zeigt `XpToast` kurz „+10 XP“ (bei einem Aufstieg „Level 3 erreicht!“) als `role="status"`. „Meine Filme“ zeigt „Level 2 · 140 XP“ und führt zu `/progress`: Level, Balken bis zum nächsten Level, die zehn Felder der aktuellen Welt (jedes fünfte ist ein Belohnungsfeld) und wofür es XP gibt. Abzeichen und Timeline folgen mit Meilenstein 8. Die Mocks rechnen die XP aus der Filmliste nach den Regeln des Backends aus.
- **@Nutzernamen statt Anzeigenamen:** Wie im Backend hat jede Person einen eindeutigen Nutzernamen; angezeigt wird er überall mit `@` davor (`atName()`), gespeichert ohne. `UsernameField` zeigt das `@` fest im Feld, prüft die Regeln schon beim Tippen (3–30 Zeichen, nur `a–z`, `0–9`, Punkt und Unterstrich, kein Punkt am Rand, keine zwei Punkte hintereinander, kein `@`) und fragt nach 400 ms Pause `GET /api/users/username-available`, ob der Name frei ist. Das Ergebnis steht als Hinweis unter dem Feld und wird per `aria-live` angesagt. Im Profil gilt der eigene Name als frei. Großbuchstaben sind erlaubt und werden klein gespeichert. Gäste im Großbild-Raum geben weiter nur einen Namen für die Runde ein.
- **Deutsch und Englisch, Datum als TT.MM.JJJJ bzw. DD/MM/YYYY:** Die ganze Oberfläche gibt es auf Deutsch und Englisch. Gewählt wird in den App-Einstellungen oder im Profilmenü; die Wahl gilt nur auf dem Gerät (`localStorage`-Schlüssel `moviesrus.locale`). Ohne Wahl gilt Englisch, wenn der Browser Englisch meldet, sonst Deutsch. `en.ts` hat den Typ `Messages` (aus `de.ts` abgeleitet), damit kein Text fehlt. Komponenten lesen ihre Texte über `t` aus `@/i18n`, das immer der aktuellen Sprache folgt; `App.vue` baut die Seite beim Wechsel neu auf. Datum steht überall kurz: Deutsch `17.12.2026` (`de-DE`), Englisch `17/12/2026` (`en-GB`). Weil `<input type="date">` das Format des Browsers zeigt, nicht das der App, gibt es `DateField`: ein Textfeld im Format der Sprache (Punkt, Schrägstrich oder Bindestrich erlaubt), Knöpfe „Heute“ und „Gestern“, Fehler bei unmöglichen Daten oder Tagen in der Zukunft. Meldungen vom Backend bleiben deutsch; nur den Pflichthinweis „Anbieterdaten von JustWatch“ zeigt die App in ihrer Sprache statt des Textes vom Backend. Unit-Tests laufen über `src/__tests__/setup.ts` auf Deutsch, Playwright mit `locale: 'de-DE'`.
- **Avatar-Editor:** `/avatar` lädt `GET /api/me/avatar` (`404` heißt: noch keiner) und `GET /api/cosmetics` und schlägt ohne Avatar einen Starter-Avatar vor (`DEFAULT_PARTS`). Jede Kategorie ist eine Radiogruppe; auf Wunsch des Teams zeigt jede Wahl nur das Teil selbst, ohne Figur (`AvatarPart`): Bilder wie Körper, Augen, Mund und Kleidung im Ausschnitt, in dem das Teil liegt (`partImage()` in `useAvatarImages`), SVG-Ebenen wie Hintergrund, Aura, Rahmen und Status allein (`AvatarFigure` mit `only`). Die ganze Figur zeigt nur die große Vorschau. Gesperrte Teile bleiben sichtbar, sind aber ausgegraut und deaktiviert und tragen oben rechts ein Schloss (siehe „Gesperrte Teile mit Meilenstein“). Freiwillige Ebenen haben „Ohne“. Gespeichert wird erst mit dem Knopf; „Verwerfen“ nimmt Änderungen zurück, „Zufällig“ würfelt aus den freigeschalteten Teilen. Bringt das Speichern XP (`xpAwarded`, nur beim ersten Avatar), lädt der Store den Fortschritt neu, sodass `XpToast` „+25 XP“ zeigt. Aus dem Onboarding (`?from=onboarding`) führt nach dem Speichern ein Knopf zurück zur Checkliste. Wie `AvatarFigure` zeichnet, steht unter „Avatar in 16 Ebenen mit 3D-Figur“; unbekannte Schlüssel (neue Teile aus dem Backend) nennt der Editor mit ihrem Schlüssel, bis es einen Namen gibt. Die SVG-Farben stehen als `--color-avatar-*` in `tokens.css` und bleiben im dunklen Design gleich, weil sie zur Zeichnung gehören. `UserAvatar` zeigt den eigenen gezeichneten Avatar (Profilmenü, Tab-Leiste, „Meine Filme“, Profil); für andere Personen bleiben es die Initialen, bis das Backend deren Avatare liefert. Versteckte Radios liegen in Labels mit `position: relative`, sonst machen sie die scrollbare Kategorie-Leiste am Handy breiter als den Bildschirm (ein E2E-Test prüft das).
- **Suche in drei Reitern:** Die Startseite sucht nach 400 ms Pause gleichzeitig Filme (`/api/movies/search`, Store `catalog`), Personen (`/api/people/search`) und, nur angemeldet, Nutzer (`/api/users/search`, beide im Store `search`). Reiter „Filme“, „Personen“, „Nutzer“ folgen dem WAI-ARIA-Muster „Tabs“ (Pfeiltasten, Pos1, Ende) und zeigen die Trefferzahl; Gäste sehen nur Filme und Personen, Feld und Platzhalter nennen dann keine Nutzer. Das `@` ist bei der Nutzersuche nie nötig (der Platzhalter sagt „Nutzername“ ohne `@`): Findet der aktuelle Reiter nichts, ein anderer aber schon, springt die Suche dorthin, z. B. „nora“ zu „Nutzer“; ein selbst angeklickter Reiter bleibt bis zur nächsten Eingabe. Beginnt die Eingabe mit `@`, springt die Suche angemeldet sofort zu „Nutzer“. Der gewählte Reiter bleibt beim Zurückkehren erhalten; spätere Eingaben verwerfen ältere Antworten. Personen zeigen Foto oder Initialen, ihren Bereich auf Deutsch oder Englisch (TMDB liefert ihn englisch, z. B. `Directing` → „Regie“) und bis zu drei bekannte Filme als Links; eine eigene Personenseite gibt es noch nicht. Nutzer zeigen nur `@nutzername` (die eigene Person mit „Du“ und gezeichnetem Avatar), weil das Backend nie die E-Mail liefert; Profile anderer Personen folgen später. Während einer Suche verschwindet „Mehr entdecken“, damit die Treffer am Handy direkt unter dem Feld stehen. Die Mocks haben dafür drei weitere Konten (`anime.ani`, `nora.films`, `kino_fan.berlin`) und suchen Personen in Besetzung und Regie der Beispielfilme. Abmelden vergisst die Treffer.
- **Gruppen einladen und Feinschliff:** „Einladung teilen“ nutzt wie „Teilen“ im Profilmenü `shareOrCopy()` (`useShare`): am Handy die Web Share API, sonst Text und Link in die Zwischenablage. Der Link `/groups?join=CODE` trägt den Code auf „Meine Gruppen“ schon ein (normalisiert wie im Backend: ohne Leerzeichen und Bindestriche, groß). Ohne Anmeldung führt er über den Login, der die Adresse samt Code behält. Ist man schon Mitglied, zeigt die Seite statt des Formulars „Gruppe öffnen“; ein doppelter Beitritt bekommt wie im Backend `409`. Das letzte Mitglied wird vor dem Austritt gewarnt, dass das Backend die Gruppe mit allen Gruppenfilmen löscht („Gruppe löschen“). Gruppenfilme werden nur nach Rückfrage entfernt. „Film hinzufügen“ sucht über `catalog.findMovies()` mit eigenem Zustand, damit die Suche der Startseite erhalten bleibt. Rollen anderer ändern und Filmvorschläge der Mitglieder folgen, sobald das Backend sie anbietet (Vorschläge: Meilenstein 5).
- **Abzeichen mit Fortschritt:** `/progress` („Fortschritt und Abzeichen“) zeigt alle Abzeichen aus `GET /api/me/badges` in vier Gruppen (Filme, Vielfalt, Momente, Gemeinsam), erhaltene zuerst. `BadgeCard` nennt, was man dafür tun muss, und zeigt einen Balken mit „7 von 10“ oder das Datum, an dem man es bekommen hat. Bei Filmreihen steht die Reihe dabei, die am weitesten ist. Abzeichen für spätere Funktionen (Onboarding, Filmabend, Quiz) stehen mit Schloss und „Kommt bald“ da. Namen kommen seit der Verwaltung vom Backend (`nameDe`, `nameEn`), was man tun muss, baut die App aus Regel und Ziel (`t.milestones.text`). Der Store `progress` lädt die Abzeichen zusammen mit dem Fortschritt neu. Ist dabei eines neu, zeigt `XpToast` „Abzeichen: Erster Film“ als Link zu `/progress#badges`, neben den XP (ein Abzeichen bringt 25 XP). Die Mocks rechnen Abzeichen wie `MilestoneRules` im Backend aus der Filmliste und den Beispielfilmen. Versteckte Erfolge folgen später.
- **Abzeichen schalten Avatar-Teile frei:** Wie im Backend bringt jedes Abzeichen ein Teil für den Avatar. `BadgeCard` nennt es („Belohnung: Kinokarte“, aus `rewards`), und gesperrte Teile im Avatar-Editor nennen ihren Meilenstein („Freischaltbar: 1 Film gesehen“, aus `milestone`). Die zwölf Teile sind Platzhalter auf ihren Ebenen (Kinokarte, Popcorn-Eimer und Filmklappe in der Hand, 3D-Brille im Gesicht): Sie haben Namen auf Deutsch und Englisch, ihre Bilder liefert das Team später.
- **Avatar in 16 Ebenen mit 3D-Figur:** Wie im Backend zeichnet `AvatarFigure` den Avatar in 16 Ebenen von hinten nach vorne (`LAYERS` in `useAvatar`). Der Körper ist auf Wunsch des Teams eine einheitliche 3D-Figur auf einem Podest als Bild (`src/assets/avatar/body/`, 432 × 576, vom Team geliefert) in fünf Hautfarben von hell nach dunkel (`body_1` bis `body_5`); eine Auswahl weiblich oder männlich gibt es nicht. Farben färbt die App nicht selbst um; jede Farbvariante ist ein eigenes Bild, das gilt später auch für Haare und Kleidung. Alle Bilder der Figur liegen pixelgenau übereinander, deshalb passen Kopf-Ausschnitt und Rahmen zu jeder Variante. Jedes Kleidungsstück ist ein Bild ohne Körper, das genau auf die Figur passt (`src/assets/avatar/outfit/outfit-sweater-blue-jeans.webp`); Standard ist Pulli mit dunkelblauer Jeans (`outfit_sweater_blue_jeans`), von Anfang an frei sind auch die Farbvarianten mit hellblauer, schwarzer und grauer Jeans. Hintergründe, Aura, Rahmen und Status-Bubble bleiben SVG. Augen (`src/assets/avatar/face/eyes-*.webp`, zehn Formen) und Münder (`src/assets/avatar/mouth/mouth-*.webp`, acht Formen) sind je ein Bild; die Augen werden in zwei Hälften gezeichnet, damit sich ihr Abstand ändern lässt. Im Editor wählt man unter „Körper“ eine der fünf Hautfarben. Teile ohne Bild (Frisuren, weitere Kleidung, Gegenstände) lassen sich wählen und speichern, sind aber nicht zu sehen und tragen „Grafik folgt“. `UserAvatar` zeigt den Kopf-Ausschnitt (`crop="head"`). Bilder werden beim Einbau auf 432 × 576 verkleinert, als WebP gespeichert, und fast durchsichtige Pixel (Alpha unter 16) werden ganz durchsichtig.
- **Augen, Nase und Mund wie bei Spielfiguren:** Unter „Augen“ stellt man Größe, Höhe und Abstand ein, unter „Nase“ und „Mund“ Größe und Höhe (auf Wunsch des Teams immer in dieser Reihenfolge), jede Einstellung unabhängig in drei Stufen (1 kleiner, tiefer oder enger, 2 wie gezeichnet, 3 größer, höher oder weiter). Auf Wunsch des Teams ist jede Einstellung ein Schieberegler (`<input type="range">` von 1 bis 3), den man nach links oder rechts schiebt; links steht nur der Name, die Skala selbst ist nicht beschriftet. Drei Kreise auf der Spur zeigen, dass es nur drei Stufen gibt; der Schieber rastet auf ihnen ein und steht ohne gespeicherte Einstellung in der Mitte. Spur, Kreise und Schieber zeichnet die App selbst, darüber liegt unsichtbar das echte Eingabefeld, damit Ziehen, Tippen und Tastatur wie gewohnt gehen; Pfeiltasten gehen auch, und Screenreader hören „Tiefer“, „Standard“ oder „Höher“ (`aria-valuetext`). Das Backend liefert die Stufen im Objekt `face` (`FaceSettings`, `faceOf()` in `useAvatar`); `AvatarFigure` und `UserAvatar` bekommen sie als Prop `face`, die Verschiebung je Stufe rechnet `AvatarFigure` (Augen 7 bzw. 8 Bildpunkte, Mund 6, Größe 85/100/115 % bzw. 80/100/120 %). „Verwerfen“ und Speichern umfassen auch diese Stufen.
- **Nasen im Hautton der Figur:** Auf Wunsch des Teams gibt es zwei Nasen (`nose_round`, `nose_oval`) als freiwillige Ebene zwischen Augen und Mund; „Ohne“ lässt die Nase weg. Jede Nase ist ein Bild je Hautfarbe (`src/assets/avatar/nose/nose-<form>-<hautfarbe>.webp`); `AvatarFigure` und die Auswahl zeichnen automatisch die zur Figur passende (`skinTone()`: `body_3` → Hautfarbe 3), gespeichert wird nur die Form. Größe und Höhe der Nase stellt man wie beim Mund in drei Stufen ein (`noseSize`, `noseHeight`); ohne Nase gibt es keine Regler.
- **Schuhe:** Schuhe sind eine freiwillige Ebene unter der Kleidung, damit die Hose darüber fällt (`src/assets/avatar/shoes/`). Von Anfang an frei sind Sneaker in Schwarz und Grün, rote Sneaker als eigenes Modell und Lederschuhe in Schwarz und Braun; Standard sind die schwarzen Sneaker. Die gelieferten Bilder waren verschieden groß; beim Einbau sind alle Paare auf dieselbe Breite (passend zu den Füßen), dieselbe Mitte und dieselbe Standhöhe auf dem Podest gebracht.
- **Farbvarianten mit Farbkreisen:** Farbvarianten desselben Teils (Pulli mit Jeans in vier Farben, Sneaker, Lederschuhe) zeigt der Editor als eine Kachel mit gemeinsamem Namen (`t.avatar.families`); ist sie gewählt, stehen darüber Farbkreise (Radiogruppe „Farbe“), die nur die Farbe wechseln. Die Kachel zeigt die gewählte Farbe, sonst die erste. Im Backend bleibt jede Farbe ein eigenes Teil; welche Teile zusammengehören, steht in `VARIANT_FAMILIES` (`useAvatar`), die Farben der Kreise als `--color-avatar-*` in `tokens.css`. Die Standard-Outfits sind auf Wunsch des Teams kürzere Jeans, die über den Schuhen enden.
- **Gesperrte Teile mit Meilenstein:** Gesperrte Teile sind ausgegraut (Graustufen, halb durchsichtig) und tragen oben rechts ein gelbes Schloss. Beim Hovern, am Handy beim Antippen des Schlosses und per Tastatur erscheint ein Tooltip „Freischaltbar: 100 Filme gesehen“ (`role="tooltip"`, Escape schließt). Meilensteine sind auf Wunsch des Teams immer gleich formuliert: Zahl (wenn es eine gibt), Subjekt, Verb im Partizip, z. B. „100 Filme gesehen“, „1 Filmreihe komplett gesehen“, „Level 5 erreicht“, „1 Filmabend beigetreten“. Den Text baut `t.milestones.text(type, target)` aus Regel und Zielwert, die das Backend liefert.
- **Verwaltung für Meilensteine, Abzeichen und Cosmetics:** Wie im Backend pflegt das Team unter `/admin` (nicht in der App verlinkt, ohne Kopfzeile und Tab-Leiste, Route-Meta `admin`), was es gibt. Der Zugang ist kein Konto: `/admin/login` schickt `ADMIN_EMAIL` und Passwort an `POST /api/admin/auth/login`. Das Token hat kein Refresh-Token; der Store `admin` hält es nur in diesem Tab (`sessionStorage`, Schlüssel `moviesrus.admin`) und schickt es bei jeder Anfrage selbst mit (`src/api/admin.ts`). Der HTTP-Client überschreibt einen gesetzten `Authorization`-Header nicht mehr mit dem Token der angemeldeten Person und erneuert bei `/admin/…` keine Sitzung; antwortet das Backend dort mit `401` oder `403`, endet die Sitzung der Verwaltung und die Seite führt zu ihrem Login. `AdminView` hat zwei Reiter (WAI-ARIA „Tabs“, `?tab=cosmetics`). **Meilensteine** (`AdminMilestones`, `AdminMilestoneForm`): Schlüssel (danach fest), Regel, Zielwert und wahlweise Abzeichen mit Gruppe und Namen auf Deutsch und Englisch; neue sind aus, bis sie fertig sind. Jede Zeile nennt die Regel als Text, wie oft der Meilenstein erreicht wurde und welche Teile er freischaltet; Löschen gibt es nur ohne beides. **Cosmetics** (`AdminCosmetics`, `AdminCosmeticForm`) je Ebene in der Reihenfolge des Editors: Namen, Seltenheit, Freischaltung (Starter, Meilenstein, Challenge) und Meilenstein, an/aus und Bild. Verschoben wird mit Knöpfen „nach oben“ und „nach unten“ (auch per Tastatur), nicht per Ziehen. Bilder prüft schon die App (WebP oder PNG, höchstens 2 MB). Ein hochgeladenes Bild (`imageUrl`, aufgelöst gegen `VITE_API_BASE_URL` mit `backendUrl()`) ersetzt die Zeichnung seiner Ebene und liegt wie die Kleidung genau auf der Figur (432 × 576); `setUploadedImages()` in `useAvatarImages` macht sie für `AvatarFigure` und `AvatarPart` bekannt, sobald der Avatar-Store die Teile geladen hat. Die Regler für Augen, Nase und Mund verschieben nur die Bilder der App. Namen von Teilen und Abzeichen kommen jetzt vom Backend (`localName()` aus `@/i18n`); die festen Texte `t.badges.items` entfallen. Was man für ein Abzeichen oder Teil tun muss, baut `t.milestones.text(type, target)` nach dem Muster „100 Filme gesehen“. Die Mocks halten Meilensteine und Cosmetics veränderbar in `db` und rechnen wie `MilestoneRules`; der Zugang dort ist `admin@example.org` mit `admin-nur-fuer-tests-123` wie im Testprofil des Backends.
- **Studio-Hintergründe und Frisuren in fünf Farben:** Auf Wunsch des Teams sind fünf Bilder desselben Studio-Hintergrunds (Creme, Salbei, Hellblau, Rosé, Sand; `src/assets/avatar/background/`) die Standard-Hintergründe; sie sind wie die Jeans eine Kachel „Studio“ mit Farbkreisen, Creme ist der Vorschlag für neue Avatare. Kinosaal und Nachthimmel bleiben als SVG dahinter. Frisuren gibt es als Bilder des Teams in vier Schnitten (strubbelig, Tolle, Seitenscheitel, Wellen; `src/assets/avatar/hair/`) in Blond, Braun, Schwarz, Rot und Grau, jede Farbe ein eigenes Teil (`hairKey()`, `hairOf()` in `useAvatar`). Auf Wunsch des Teams wählt man bei den Frisuren zuerst die Haarfarbe (Radiogruppe „Haarfarbe“ über den Kacheln), dann zeigen alle Kacheln ihren Schnitt in dieser Farbe; wer die Farbe wechselt, behält den Schnitt, und Vorschau und Kacheln wechseln mit. Die Haarfarbe folgt der gewählten Frisur, auch nach „Verwerfen“ und „Zufällig“. Vorschlag ist strubbelig in Braun. Die vier Platzhalter-Frisuren ohne Bild hat das Backend ausgeschaltet. Weil die Tolle höher reicht als der Kopf, beginnt der Kopf-Ausschnitt (`crop="head"`) jetzt 16 Bildpunkte höher.
- **Haare in zwei Ebenen:** Auf Wunsch des Teams wählt man Frisur (vorne) und Haare hinten getrennt. Die Haare hinten sind Bilder des Teams (`src/assets/avatar/hair-back/`, lang in fünf Farben), die hinter der Figur liegen; dazu kommt als fünfter Schnitt der Mittelscheitel mit langen Strähnen vorne (`hair_parted_*`). Die gelieferten Bilder von Mittelscheitel und Haaren hinten waren für die Figur zu groß und reichten bis zum Podest; beim Einbau sind beide gemeinsam auf 84 % verkleinert, sodass sie das Gesicht umrahmen, die Ohren verdecken und an den Oberschenkeln enden. Kurze Frisuren haben keine Haare hinten: Das Backend nennt das je Frisur in `blocksHairBack`, dann sind unter „Haare hinten“ alle Teile außer „Ohne“ gesperrt und ein Hinweis nennt den Grund. Wer zu einer kurzen Frisur wechselt oder „Zufällig“ eine würfelt, verliert die Haare hinten (`withoutBlockedHairBack()` in `useAvatar`). Frisur und Haare hinten teilen sich die Haarfarbe: Unter beiden steht dieselbe Radiogruppe „Haarfarbe“, und ein Wechsel färbt beide um (`hairInColor()`). In der Verwaltung gibt es bei Frisuren das Häkchen „Sperrt Haare hinten (kurze Frisur)“, die Liste zeigt dann „ohne Haare hinten“.
