# Movies "R" Us – Frontend

Sozialer Film-Tracker für dich und deine Gruppen. Dieses Repository enthält die komponentenbasierte Single-Page-Application (SPA). Sie ist responsiv, als Progressive Web App (PWA) installierbar und hat einen Großbild-Modus für Laptop und Fernseher, bei dem Handys als Fernbedienung dienen.

> Das Backend liegt in einem eigenen Repository: **movies-r-us-backend**. Beide Repositories sind über die OpenAPI-Spezifikation des Backends verbunden.

## Funktionen

Alle Funktionen sind Pflicht, außer den beiden optionalen am Ende. Wie sie im Frontend umgesetzt sind, steht unter [Funktionen im Detail](#funktionen-im-detail).

Die App hat **drei getrennte Bereiche**: **Entdecken** (`/`), **Meine Filme** (`/list`, eigene Zahlen, Gesehen, Watchlist) und **Gruppen** (`/groups`). Am Desktop stehen sie oben in der Kopfzeile, am Handy als Symbole in einer schwebenden, abgerundeten Tab-Leiste unten (wie bei Instagram). Wie bei Steam steht in der Kopfzeile immer ein Suchfeld für Filme, Personen und Nutzer (am Desktop rechts neben den Bereichen, am Handy in einer eigenen Zeile unter dem Logo); die Treffer zeigt die Startseite. Profil und Einstellungen öffnet ein Menü an Avatar und `@nutzername`, am Desktop ganz rechts, am Handy ganz rechts in der Tab-Leiste: Mein Profil ansehen, Profil bearbeiten, Avatar ändern, Fortschritt und Abzeichen, Dein Geschmack, Privatsphäre, App-Einstellungen, Teilen, Design (Hell, Dunkel, wie das System) und Abmelden.
Die App hat **drei getrennte Bereiche**: **Entdecken** (`/`), **Meine Filme** (`/list`, eigene Zahlen, Gesehen, Unbewertet, Watchlist) und **Gruppen** (`/groups`). Am Desktop stehen sie oben in der Kopfzeile, am Handy als Symbole in einer schwebenden, abgerundeten Tab-Leiste unten (wie bei Instagram). Wie bei Steam steht in der Kopfzeile immer ein Suchfeld für Filme, Personen und Nutzer (am Desktop rechts neben den Bereichen, am Handy in einer eigenen Zeile unter dem Logo); die Treffer zeigt die Startseite. Profil und Einstellungen öffnet ein Menü an Avatar und `@nutzername`, am Desktop ganz rechts, am Handy ganz rechts in der Tab-Leiste: Mein Profil ansehen, Profil bearbeiten, Avatar ändern, Fortschritt und Abzeichen, Privatsphäre, App-Einstellungen, Teilen, Design (Hell, Dunkel, wie das System) und Abmelden.

### Start und eigene Filme

- **Deutsch und Englisch:** die ganze Oberfläche in beiden Sprachen, Datum als `17.12.2026` bzw. `17/12/2026`
- **Stöbern ohne Konto** wie bei TMDB oder IMDb: Trends, Suche, Filmdetails, Trailer und Anbieter
- **Registrierung und Login** (JWT), Profil mit Land, eigenen Streamingdiensten und Bio; das Profil zeigt Datum und Uhrzeit der Registrierung und seit wie vielen Tagen man dabei ist
- **Profilseite wie bei Steam** (`/users/:username`): Profilbild, `@nutzername`, Bio und Level oben, darunter auf einen Blick Filme, Watchlist, Bewertungen, Abzeichen, Freunde und Kommentare; links letzte Aktivität, Watchlist, Geschmack (meistgesehene Genres) und Kommentare, rechts Statistiken, Abzeichen und Freunde. Freunde fragt man auf dem Profil an, Kommentare schreiben Freunde und die Person selbst
- **Onboarding-Swipe:** den Filmgeschmack in wenigen Minuten per Swipe erfassen, auch ganze Filmreihen (eine Karte mit drei Postern)
- **Mitlernendes Geschmacksprofil:** Swipes, Bewertungen, Duelle und Trailer-Feed schärfen das Profil laufend; schon jetzt entsteht es aus der Filmliste
- **„Dein Geschmack“** (`/taste`): das eigene Geschmacksprofil in fünf Kapiteln zum Durchklicken: ein Satz mit Genre-Scheinwerfer, Genres als Waage oder Netz, Jahrzehnte als Filmstreifen mit Zeitreise-Regler, Stichwörter als Wortwolke und Regie und Hauptrollen als Abspann
- **Duell-Bewertung:** Extra-Modus, zwei Filme vergleichen, daraus entsteht eine persönliche Rangliste
- **Suche** auf der Startseite in drei Reitern: Filme und Personen (Schauspiel, Regie; Daten von TMDB) auch ohne Konto, Nutzer dieser App nach @Nutzernamen nur angemeldet
- **Filmfarben:** Detailansicht und Swipen übernehmen die Farben des Posters
- **Streaming-Anbieter:** wo ein Film läuft, in Deutschland und weltweit; Filter auf eigene Dienste
- **Persönlicher Tracker:** Filme mit Status, Bewertung, Datum des Sehens und Tags; die Watchlist zeigt, wann ein Film gespeichert wurde; gesehene Filme ohne Sterne sammelt der Reiter „Unbewertet“, dort bewertet man sie mit einem Tipp
- **Import und Export:** Letterboxd, IMDb, Netflix (CSV) übernehmen; Export als CSV
- **Regal- und Plakat-Scan:** Regal oder Plakat fotografieren, erkannte Filme mit einem Tipp eintragen

### Statistiken und Entdecken

- **Eigene Statistiken** mit Diagrammen: Genres, Bewertungen, Laufzeit, Verlauf
- **Geschmackslandkarte:** der Filmgeschmack als lebendige Landkarte statt Diagramm; Genres wachsen zu Gebieten, Filme werden zu Gebäuden, jedes Gebiet hat eigene Klänge; für jede Person und jede Gruppe
- **Was schauen wir als Nächstes?** Swipe allein, Gruppen-Match live, Glücksrad, Stimmungs-Picker
- **Trailer-Feed:** neue Filme in einem senkrechten Trailer-Feed entdecken
- **Rückblicke:** Monats- und Jahresrückblick als teilbare Karten
- **Abzeichen** für Meilensteine, z. B. Filme aus sechs Jahrzehnten
- **Level, Avatar und Spielfeld:** eigener Avatar im 2D-Stil aus Figur, Augen, Nase, Mund, Haaren, Schuhen und Kleidung, Haut und Haare in frei wählbaren Farben, Augen, Nase und Mund wie bei Spielfiguren verschiebbar; gesperrte Teile nennen Titel und Voraussetzung ihres Meilensteins („Schalte „Erster Film – 1 Film gesehen“ frei“); Erfahrungspunkte und Level schalten Cosmetics frei; der Fortschritt ist ein Spielfeld mit den Highlights der eigenen Film-Timeline

### Gruppen

- **Gruppen:** gründen, per Code oder Einladungslink beitreten (teilen über das Handy oder als kopierter Text), austreten, mehrere Gruppen; Admins pflegen die Gruppenfilme und entfernen Mitglieder
- **Gruppenstatistiken:** der Admin wählt den Wertungsmodus, alle Filme der Mitglieder oder nur Gruppenfilme
- **Gruppenvorschläge für alle:** nur Filme, die jedes Mitglied wirklich schauen würde
- **Geschmacks-Match:** Übereinstimmung in Prozent, Geschmackszwilling
- **Gruppen-Challenges:** gemeinsame Ziele, z. B. ein Film je Jahrzehnt
- **Poster-Quiz:** Film am unscharfen Poster erraten, live in der Gruppe
- **Großbild-Modus:** Match und Quiz groß auf Laptop oder TV, Handys als Fernbedienung; Beitritt per Code, QR-Code oder Knopf
- **Filme vorschlagen:** Mitglieder schlagen Gruppenfilme vor, Admins nehmen sie auf
- **Filmabende planen:** Termin, Ort und Film ankündigen; Zu- und Absagen
- **Gemeinsame Termine finden:** Kalender verbinden (nur frei/belegt) oder freie Abende eintragen; die App schlägt den Abend vor, an dem alle können, und trägt den Filmabend in den eigenen Kalender ein

### Überall

- **Konto:** Passwort ändern, Abmelden auf allen Geräten, Konto mit allen Daten löschen (unter Privatsphäre)
- **Dunkel und hell:** Design wählbar im Profilmenü und in den App-Einstellungen, standardmäßig dunkel; im hellen Design stehen weiße Karten auf einem grauen Off-White
- **Rechte:** nur eigene Einträge ändern; Admins verwalten Mitglieder
- **Verwaltung** (`/admin`, eigener Zugang des Teams statt eines Kontos): Meilensteine als Regel mit Zielwert anlegen und zu Abzeichen machen, Cosmetics anlegen, mit einem Meilenstein verbinden, an- und ausschalten, in ihrer Reihenfolge verschieben und Bilder hochladen
- **Responsiv für jedes Format:** vom schmalen Handy (280 px) über Tablet, Laptop und Ultrawide bis zu Fernseher und Smartboard, hochkant und quer. Auf großen Bildschirmen wächst die ganze Oberfläche fluide mit, statt als schmaler Streifen in der Mitte zu stehen; als App installierbar (PWA)

### Optional

- **KI-Funktionen** (Gemini, über das Backend): Wünsche als Freitext, Begründungen zu Vorschlägen
- **Benachrichtigungen:** In-App (Server-Sent Events) und Web Push

## Technologien

| Bereich | Technologie |
|---|---|
| Framework | Vue 3 (Composition API), TypeScript |
| Build | Vite, npm |
| Routing und Zustand | Vue Router, Pinia |
| Styling und CI | Tailwind CSS (mobile-first), eigene Klassen nach BEM, Farben als `rgb()` |
| Diagramme | Chart.js |
| Geschmackslandkarte und Spielfeld | PixiJS (2D-Grafik mit WebGL), Howler.js (Klänge) |
| Avatar | 17 Ebenen in einem SVG: Figur und Teile als Bilder (WebP) auf einer gemeinsamen Leinwand, Haut und Haare per SVG-Filter gefärbt; Hintergrund, Aura, Rahmen und Status-Bubble als SVG |
| Swipe-Gesten | `@vueuse/gesture` bzw. Pointer Events |
| Texterkennung beim Scan | Tesseract.js (läuft im Browser) |
| Posterfarben | node-vibrant |
| QR-Codes | qrcode |
| Trailer | YouTube IFrame Player (`youtube-nocookie.com`) |
| Live-Updates | Server-Sent Events (`EventSource`) |
| HTTP-Client | Axios |
| PWA | vite-plugin-pwa |
| Tests | Vitest, Vue Test Utils, Mock Service Worker, Playwright |
| Code-Qualität | ESLint, Prettier, Stylelint |
| Auslieferung | Docker, nginx, GitHub Actions |

## Voraussetzungen

- Node.js 22 LTS (ab 22.18) oder neuer und npm
- Laufendes Backend (Quarkus) unter `http://localhost:8080` **oder** Mock Service Worker für die Entwicklung ohne Backend
- Optional: Docker für den Container-Build

## Schnellstart

```bash
git clone https://github.com/anidiesdas/movies-r-us-frontend.git
cd movies-r-us-frontend
npm install
cp .env.example .env
npm run dev
```

Die App läuft danach unter `http://localhost:5173`. Anfragen an `/api` leitet der Vite-Entwicklungsserver an das Backend weiter (Proxy in `vite.config.ts`).

### Zusammen mit dem Backend starten

1. Backend im Ordner `movies-r-us-backend` starten (Docker muss laufen, die Datenbank startet automatisch):

   ```bash
   ./mvnw quarkus:dev
   ```

   Den TMDB-Schlüssel vorher in die `.env` des Backends eintragen (`TMDB_API_TOKEN`, siehe Backend-README).

2. Frontend in diesem Ordner starten:

   ```bash
   npm run dev
   ```

3. `http://localhost:5173` öffnen und ein Konto registrieren.

### Ohne Backend (Mocks)

```bash
VITE_USE_MOCKS=true npm run dev
```

Alle Endpunkte antworten dann aus Mock Service Worker (`src/mocks/`) mit Beispieldaten. Anmelden mit `ani@example.org` und `geheim-genug-123` oder ein neues Konto registrieren; die Daten liegen nur im Speicher des Browsers und sind nach dem Neuladen zurückgesetzt.

Für den Großbild-Modus im lokalen Netz (Handy und Laptop im selben WLAN) den Server mit `npm run dev -- --host` starten und `VITE_PUBLIC_APP_URL` auf die IP-Adresse des Laptops setzen, damit der QR-Code auf dem Handy funktioniert. Kamera (Scan) und PWA brauchen auf dem Handy HTTPS; dafür eignet sich z. B. `@vitejs/plugin-basic-ssl`.

## Umgebungsvariablen

| Variable | Beispiel | Beschreibung |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Basis-URL der REST-API |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Ziel des Entwicklungs-Proxys |
| `VITE_PUBLIC_APP_URL` | `http://192.168.0.10:5173` | Öffentliche Adresse der App, wird in QR-Codes eingebettet |
| `VITE_USE_MOCKS` | `false` | `true` startet Mock Service Worker statt echtem Backend |
| `VITE_VAPID_PUBLIC_KEY` | – | Öffentlicher Schlüssel für Web Push (optional) |

Variablen mit dem Präfix `VITE_` landen im ausgelieferten Code. Hier gehören **keine Geheimnisse** hinein; API-Schlüssel für TMDB, Kalender und Gemini liegen ausschließlich im Backend.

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
| `npm run test:e2e` | End-to-End-Tests mit Playwright; startet die App selbst im Modus `e2e` mit Mocks (Port 5174) |
| `npm run api:types` | Erzeugt `src/api/schema.d.ts` aus `/q/openapi` des laufenden Backends (andere Adresse über `API_DOCS_URL`) |
| `npm run check` | Alles, was die CI prüft: Format, Lint, Stylelint, Markdown, Typen, Tests mit Abdeckung |

## Projektstruktur

```text
src/
├── views/              Seiten (eine Gruppe je Fachmodul)
│   ├── LoginView.vue
│   ├── OnboardingView.vue      Checkliste nach der Registrierung (Avatar, Import oder Swipe)
│   ├── OnboardingSwipeView.vue Swipe in vier Richtungen
│   ├── HomeView.vue            Trends und Suche nach Filmen, Personen und Nutzern
│   ├── DiscoverView.vue        Vorschläge, Glücksrad, Stimmungs-Picker
│   ├── TrailerFeedView.vue
│   ├── DuelView.vue
│   ├── TrackerView.vue         „Meine Filme“: Zahlen, Gesehen, Unbewertet, Watchlist; später Import und Export
│   ├── ScanView.vue
│   ├── MovieDetailView.vue
│   ├── StatsView.vue           Diagramme und Geschmackslandkarte
│   ├── RecapView.vue
│   ├── ProgressView.vue        Spielfeld mit Level, Abzeichen und Timeline
│   ├── AvatarView.vue          Avatar ändern (Profilmenü, Stift in „Meine Filme“)
│   ├── ImportView.vue          Import und Export
│   ├── GroupsView.vue
│   ├── GroupDetailView.vue     Statistiken, Challenges, Filmabende, Termine
│   ├── ScreenView.vue          Großbild-Ansicht eines Raums
│   ├── RemoteView.vue          Handy als Fernbedienung
│   ├── ProfileView.vue         Profil bearbeiten: Nutzername, Bio, Land, Dienste, Passwort
│   ├── UserProfileView.vue     Profilseite wie bei Steam mit Freunden und Kommentaren
│   ├── TasteProfileView.vue    „Dein Geschmack“: Geschmacksprofil in fünf Kapiteln
│   ├── SettingsView.vue        App-Einstellungen (Design), gelten nur auf dem Gerät
│   ├── PrivacyView.vue         Daten, Sitzungen, Konto löschen
│   ├── AdminLoginView.vue      Anmeldung der Verwaltung
│   └── AdminView.vue           Verwaltung: Meilensteine und Cosmetics
├── components/         Wiederverwendbare UI-Komponenten
│   ├── FilmCard.vue
│   ├── RatingStars.vue
│   ├── StatChart.vue
│   ├── GroupMemberList.vue
│   ├── SwipeCard.vue           ein Film oder eine Filmreihe mit drei Postern
│   ├── SwipeDeck.vue
│   ├── DuelPair.vue
│   ├── LuckyWheel.vue
│   ├── MoodPicker.vue
│   ├── TrailerFeed.vue
│   ├── SearchScopeTabs.vue     Reiter der Suche mit Trefferzahl (WAI-ARIA „Tabs“)
│   ├── PersonCard.vue          Treffer der Personensuche mit bekannten Filmen
│   ├── ProviderList.vue        mit Länderauswahl und JustWatch-Hinweis
│   ├── ProfileMenu.vue         Menü am Avatar (Profil, Teilen, Privatsphäre, Einstellungen, Design)
│   ├── EntryPanel.vue          Film auf die Watchlist oder als gesehen mit Datum
│   ├── StarRating.vue          Sterne in halben Schritten zum schnellen Bewerten
│   ├── TasteMap.vue            PixiJS-Karte mit Klängen
│   ├── TasteSpotlight.vue      Genre-Scheinwerfer: ein Strahl je Genre
│   ├── TasteBalance.vue        Genres als Waage oder Netz
│   ├── TasteTimeline.vue       Jahrzehnte als Filmstreifen mit Regler
│   ├── TasteCloud.vue          Stichwörter als Wortwolke
│   ├── TasteCredits.vue        Regie und Hauptrollen als Abspann
│   ├── ScanCamera.vue
│   ├── QuizBoard.vue
│   ├── RoomQrCode.vue
│   ├── BadgeGrid.vue
│   ├── AvatarFigure.vue        zeichnet einen Avatar in 17 Ebenen, ganz oder als Kopf-Ausschnitt
│   ├── GameBoard.vue           Spielfeld mit Welten und Feldern (PixiJS)
│   ├── TimelineMarker.vue      Highlight auf einem Feld
│   ├── LevelBadge.vue          Level und XP-Fortschritt
│   ├── ChallengeProgress.vue
│   ├── RecapCard.vue
│   ├── AvailabilityGrid.vue
│   └── EventCard.vue
├── composables/        useShare, usePosterColors, useFormErrors, useDebouncedRef, useFormat, useBrokenImages, useSignOut, useAvatar; später useSwipe, useEventSource, useCamera
├── stores/             Pinia-Stores: auth, catalog, entries, groups, settings, avatar, search, stats, discovery, gamification, progress, events, rooms
├── api/                API-Schicht: Axios-Instanz und ein Modul je Ressource
├── router/             Routen, Login-Guard (Startseite und Filmdetails öffentlich), die drei Hauptbereiche
├── i18n/               Texte der Oberfläche (de.ts, en.ts)
├── mocks/              Mock-Service-Worker-Handler und Beispieldaten für alle Endpunkte
├── assets/brand/       Logo, Maskottchen, Icons
├── assets/taste-map/   Grafiken und Klänge der Geschmackslandkarte
├── assets/board/       Grafiken der Spielfeld-Welten
├── styles/             tokens.css (Design-Tokens), main.css (Tailwind-Einstieg)
├── **/__tests__/       Vitest und Vue Test Utils, neben dem getesteten Code
└── main.ts
e2e/                    Playwright
docs/                   Designkonzept
```

Die Liste zeigt das Ziel aller Meilensteine. **Umgesetzt** sind bisher: `LoginView` (Anmelden und Registrieren), `HomeView`, `MovieDetailView`, `TrackerView`, `ProfileView`, `UserProfileView`, `SettingsView`, `PrivacyView`, `GroupsView`, `GroupDetailView` und `NotFoundView`, die Komponenten in `src/components/` sowie die Stores `auth`, `avatar`, `catalog`, `entries`, `groups`, `progress`, `search`, `settings` und `social`.

## Seitenplan

Wie die Seiten zueinander liegen und über welche Knöpfe man sie erreicht, steht als Diagramm und Tabelle in [`docs/seitenplan.md`](docs/seitenplan.md). Noch nicht gebaute Seiten zeigen einen Platzhalter mit Plan und Links, damit sich alle Wege schon durchklicken lassen.

## Komponentenarchitektur

Die Oberfläche ist in Schichten aufgebaut. Jede Schicht spricht nur mit der darunterliegenden:

1. **Views** setzen eine Seite aus Komponenten zusammen und sind an eine Route gebunden.
2. **UI-Komponenten** sind klein, wiederverwendbar und bekommen Daten über Props; Aktionen melden sie über Events.
3. **Pinia-Stores** halten den Zustand (angemeldeter Nutzer, Einträge, Gruppen, Statistiken, Swipe-Stapel, Räume) und rufen die API-Schicht auf.
4. **API-Schicht** kapselt alle HTTP-Aufrufe und SSE-Verbindungen. Komponenten rufen Axios oder `EventSource` nie direkt auf.

Logik, die mehrere Komponenten brauchen (Gesten, Posterfarben, Kamera, Live-Verbindungen), liegt in **Composables**.

## Funktionen im Detail

### Onboarding-Swipe

`SwipeDeck` zeigt einen Stapel `SwipeCard`s, die der `discovery`-Store nachlädt. Gesten:

| Geste | Bedeutung |
|---|---|
| rechts | gesehen, hat gefallen |
| links | gesehen, hat nicht gefallen |
| hoch | nicht gesehen, auf die Watchlist |
| runter | nicht gesehen, kein Interesse |

Am Desktop gibt es dieselben Aktionen über die Pfeiltasten und Knöpfe. Eine Karte kann eine ganze **Filmreihe** sein; dann zeigt sie drei Poster nebeneinander, und der Swipe gilt für alle Teile. Ein Fortschrittsbalken zeigt, wie gut das Profil schon ist.

### Duell-Bewertung

Ein eigener Modus, kein Standard: `DuelPair` zeigt zwei gesehene Filme nebeneinander, die Person tippt den besseren an. Die daraus entstehende Rangliste ist im Profil sichtbar.

### Filmfarben

`usePosterColors` liest mit node-vibrant die Hauptfarben eines Posters und setzt sie als CSS-Variablen. Nur die **Detailansicht** eines Films und das **Swipen** nutzen diese Farben (Hintergrund, Akzente); der Rest der App bleibt im einheitlichen Design. Für ausreichenden Kontrast wird die Textfarbe automatisch hell oder dunkel gewählt.

### Streaming-Anbieter

`ProviderList` zeigt Flatrate, Leihen und Kaufen für das eigene Land. Über eine Länderauswahl sieht man, wo ein Film im Ausland läuft, z. B. auf Reisen. Die Daten stammen von JustWatch; der Hinweis „Anbieterdaten von JustWatch“ wird immer mit angezeigt.

### Import und Export

Im Tracker lädt man eine CSV-Datei aus Letterboxd, IMDb oder Netflix hoch. Das Backend ordnet die Zeilen Filmen zu; unsichere Treffer zeigt die App zur Bestätigung an. Der Export lädt alle eigenen Einträge als CSV herunter.

### Regal- und Plakat-Scan

`ScanCamera` nutzt die Kamera des Geräts (oder ein hochgeladenes Foto). **Tesseract.js** erkennt den Text direkt im Browser; das Foto verlässt das Gerät nicht. Nur die erkannten Textzeilen gehen an das Backend, das passende Filme zurückgibt. Die Treffer erscheinen als Liste, ein Tipp trägt einen Film ein.

### Geschmackslandkarte

`TasteMap` zeichnet mit **PixiJS** eine animierte Landkarte statt Balken- und Kuchendiagramm:

- Jedes Genre ist ein **Gebiet**, das mit jedem gesehenen Film wächst.
- Filme erscheinen als **Gebäude oder Figuren** passend zum Genre, z. B. ein Spukhaus für Horror.
- Jedes Gebiet hat eigene **Klänge** (Howler.js), z. B. Gruselgeräusche im Horror-Gebiet. Ton ist standardmäßig aus und lässt sich einschalten.
- Es gibt eine Karte pro Person und eine pro Gruppe.

Für Barrierefreiheit gibt es neben der Karte immer die klassische Statistik als Diagramm und Tabelle.

### Was schauen wir als Nächstes?

- **Swipe allein:** Vorschläge passend zum Profil im gleichen Swipe-Stil wie beim Onboarding.
- **Gruppen-Match:** Alle Mitglieder swipen live denselben Stapel; wenn alle einen Film mögen, erscheint der Match sofort bei allen (SSE).
- **Glücksrad:** `LuckyWheel` dreht über die Watchlist oder die Gruppenfilme.
- **Stimmungs-Picker:** `MoodPicker` bietet Stimmungen wie „leicht“, „spannend“ oder „gruselig“ an und filtert die Vorschläge.

### Trailer-Feed

`TrailerFeed` zeigt Trailer im Vollbild untereinander, wie in Kurzvideo-Apps. Nach oben wischen zeigt den nächsten Trailer, ein Tipp merkt den Film auf der Watchlist. Wie lange ein Trailer läuft und ob er übersprungen wird, meldet die App an das Backend; das fließt ins Geschmacksprofil. Die Trailer laufen über den eingebetteten YouTube-Player im datensparsamen Modus (`youtube-nocookie.com`).

### Gruppenvorschläge für alle

Die Gruppenseite zeigt nur Filme, die laut Profil **jedes** Mitglied wirklich schauen würde. Das Backend berechnet die Auswahl; das Frontend zeigt dazu, auf welchen gemeinsamen Diensten der Film läuft.

### Großbild-Modus

Ein Laptop oder Fernseher wird zur Bühne, die Handys zur Fernbedienung (Prinzip wie bei Kahoot):

1. Am großen Bildschirm einen Raum öffnen (`ScreenView`). Er zeigt einen kurzen **Code** und einen **QR-Code** (`RoomQrCode`).
2. Handys treten per Code oder QR-Code bei. Gruppenmitglieder sehen den offenen Raum in der App und treten direkt **per Knopf** bei.
3. Auf dem Handy (`RemoteView`) wird geswipt oder geantwortet; der große Bildschirm zeigt Poster, Ergebnisse und Punkte.
4. Beide Seiten bleiben über `useEventSource` (SSE) live auf demselben Stand.

Unterstützt werden Gruppen-Match und Poster-Quiz.

### Gamification

- **Poster-Quiz:** `QuizBoard` zeigt ein unscharfes Poster, das langsam schärfer wird; wer zuerst richtig rät, bekommt die meisten Punkte.
- **Gruppen-Challenges:** `ChallengeProgress` zeigt den gemeinsamen Fortschritt.
- **Abzeichen:** `BadgeGrid` im Profil; neue Abzeichen erscheinen mit einer kurzen Animation.
- **Rückblicke:** `RecapCard` erzeugt eine Karte im Hochformat, die sich als Bild speichern oder über die Teilen-Funktion des Handys verschicken lässt.

### Level, Avatar und Spielfeld

- **Avatar:** In `AvatarView` (`/avatar`) stellt man sich einen Avatar in 17 Ebenen zusammen: eine Figur im 2D-Stil mit Schatten an Hals, Ohren, Armen, Bauch und Beinen, Augenbrauen in der Haarfarbe, Augen, Nase, Mund, fünfzehn Frisuren im Urban-Stil mit Glanzlichtern und Schatten, Kleidung über der Frisur, Schuhe über der Kleidung (Laufschuhe, High-Tops, Boots, Slip-ons, Plüschschuhe zum Bienenkostüm), Kopfbedeckungen (Basecap, Mütze, Fischerhut, Kopfhörer, Krone), Zubehör, Hintergrund, Rahmen und mehr. Unter „Körper“ und „Nase“ wählt man eine von sechs Hautfarben, unter „Frisur“ eine von neun Haarfarben, die auch die Augenbrauen färbt, und unter „Augen“ eine von neun Augenfarben; die App färbt Figur, Nase, Haare und Iris damit ein. Augen und Augenbrauen (je Größe, Höhe, Abstand, unabhängig voneinander), Nase und Mund (je Größe, Höhe) stellt man mit Schiebereglern in drei Stufen ein; die Augenbrauen wählt man im Reiter „Augen“. Ohne Frisur hat der Avatar eine Glatze. Outfits (T-Shirt & Jeans-Shorts, Kleid, Pulli & Jeans, Anzug, Bienenkostüm) gehören als Ganzes zusammen, Schuhe wählt man getrennt; die Farben von Outfits und Schuhen sind eine Kachel mit Farbkreisen darüber, und jede Farbe lässt sich einzeln freischalten. Welche Ebene man ändert, wählt man wie in einem Shop über eine Leiste mit Symbolen; ein Filter zeigt in Reitern mit gesperrten Teilen alle, nur freigeschaltete oder nur gesperrte, und unter „Meine Outfits“ lassen sich Haare, Kleidung, Schuhe und Zubehör unter einem Namen speichern und wieder anziehen. Jede Auswahl zeigt nur das Teil selbst, ohne Figur; „Zufällig“ würfelt alles neu (Teile, freiwillige Ebenen, Farben und Regler), „Standard“ setzt auf den Vorschlag zurück. Die Vorschau ist groß und steht am Handy über der Auswahl; die Kacheln zeigen nur das Teil, ohne Namen. Gesperrte Teile sind sichtbar, aber ausgegraut, mit Schloss und dem Hinweis, wie man sie freischaltet (Titel und Voraussetzung des Meilensteins, z. B. „Schalte „Erster Film – 1 Film gesehen“ frei“). Der erste gespeicherte Avatar bringt 25 XP. `AvatarFigure` zeichnet den Avatar aus Bildern und SVG; der eigene erscheint im Profilmenü, in der Tab-Leiste, in „Meine Filme“ und im Profil. Mitgliederlisten, Gruppen-Match, Großbild-Modus und Quiz folgen, sobald das Backend die Avatare anderer liefert.
- **Level:** `LevelBadge` zeigt Level und Fortschritt bis zum nächsten Level. Neue Punkte erscheinen als kurze Einblendung („+10 XP“).
- **Spielfeld:** `ProgressView` zeigt mit `GameBoard` ein Spielbrett. Jedes Level ist ein Feld, alle 10 Level beginnt eine neue Welt (Kinosaal, Autokino, Filmstudio, Festival …). Beim Öffnen läuft der Avatar animiert vom zuletzt gesehenen zum aktuellen Feld. Belohnungsfelder zeigen, welches Cosmetic dort wartet.
- **Timeline:** Auf den Feldern liegen Markierungen (`TimelineMarker`) für die Highlights der eigenen Film-Geschichte: erster Film, 100. Film, neue Abzeichen, erster Filmabend, Rückblicke. Ein Tipp öffnet das Highlight mit Datum und Film. So ist das Spielfeld zugleich eine Zeitleiste, wie man sich bewegt hat.
- **Abzeichen:** Unter dem Spielfeld zeigt `ProgressView` alle Abzeichen nach Gruppen (Filme, Vielfalt, Momente, Gemeinsam). Namen, Regeln und Belohnungen kommen aus der Verwaltung. `BadgeCard` sagt, was man dafür tun muss (aus Regel und Zielwert, z. B. „100 Filme gesehen“), und zeigt den Fortschritt („7 von 10“) oder wann man es bekommen hat; Abzeichen für spätere Funktionen stehen mit „Kommt bald“ da. Ein neues Abzeichen erscheint in der Einblendung („Abzeichen: Erster Film“) und bringt 25 XP.
- **Verwaltung:** Unter `/admin/login` meldet sich das Team mit `ADMIN_EMAIL` und dem Passwort zu `ADMIN_PASSWORD_HASH` aus der Umgebung des Backends an; ohne diese Werte ist die Verwaltung abgeschaltet. `AdminView` hat zwei Reiter. **Meilensteine:** anlegen (Schlüssel, Regel, Zielwert, wahlweise als Abzeichen mit Gruppe und Namen auf Deutsch und Englisch), ändern, an- und ausschalten, verschieben und löschen, solange ihn niemand erreicht hat und kein Teil an ihm hängt. **Cosmetics** je Ebene: anlegen, Namen und Seltenheit ändern, mit einem Meilenstein verbinden, an- und ausschalten, in der Reihenfolge des Avatar-Editors verschieben und ein Bild (WebP oder PNG, höchstens 2 MB, 432 × 576) hochladen oder entfernen. Hochgeladene Bilder gehen den Bildern der App vor.
- **Level-Aufstieg:** Beim Erreichen eines neuen Levels erscheint eine kurze Feier-Animation mit dem freigeschalteten Cosmetic; sie lässt sich in den Einstellungen abschalten („Bewegung reduzieren“ wird automatisch beachtet).

### Filmabende und gemeinsame Termine

- **Filmabende:** Termin, Ort und Film ankündigen; jede Person sagt für sich zu oder ab.
- **Kalender verbinden:** Im Profil Google- oder Outlook-Kalender verbinden. Die App liest nur, wann jemand belegt ist; andere Mitglieder sehen nur „frei“ oder „belegt“.
- **Ohne Kalender:** Freie Abende in `AvailabilityGrid` antippen.
- **Besten Abend finden:** Die Gruppenseite zeigt die Abende, an denen alle oder die meisten frei sind, und schlägt den besten vor.
- **In den eigenen Kalender:** Jeder Filmabend lässt sich als `.ics`-Datei speichern oder als Kalender abonnieren.

## Anbindung an das Backend

- Kommunikation über **REST/JSON**; der Vertrag ist die OpenAPI-Spezifikation des Backends (Swagger UI unter `http://localhost:8080/q/swagger-ui`).
- **Nur eine Stelle kennt den Host:** `src/config.ts` liest `VITE_API_BASE_URL` (Standard `/api`). `main.ts` erzeugt daraus einmal den HTTP-Client (`src/api/client.ts`) und stellt ihn per **Injection-Token** bereit: `app.provide(API_CLIENT, …)`. Komponenten, Composables und Stores holen ihn mit `useApiClient()` aus `src/api/injection.ts`. Kein anderer Code schreibt eine URL, einen Host oder einen Header selbst.
- API-Module wie `src/api/status.ts` bekommen den Client als Parameter, z. B. `fetchStatus(client)`. So lassen sie sich ohne Backend testen.
- Wie die Anfrage beim Backend ankommt: im Dev-Server über den Vite-Proxy (`VITE_API_PROXY_TARGET`), im Container über nginx (`BACKEND_URL`). Beide leiten `/api` weiter, deshalb braucht es im Normalfall kein CORS.
- Ob die Verbindung steht, zeigt die Fußzeile der App (`BackendStatus`, ruft `GET /api/status`).
- Ein **Request-Interceptor** hängt das JWT als `Authorization: Bearer <token>` an. Das Zugriffstoken liegt nur im Speicher, das Refresh-Token in `localStorage`; beim Start stellt der Router-Guard die Sitzung damit wieder her.
- Ein **Response-Interceptor** behandelt Fehler zentral: Bei `401` erneuert er die Sitzung **einmal** für alle gleichzeitigen Anfragen und wiederholt sie. Klappt das nicht, geht es zum Login mit dem Hinweis „Sitzung abgelaufen“. Alle Fehler kommen als `ApiError` mit deutscher Meldung und Feldfehlern an; `useFormErrors` zeigt sie am Formular.
- **Typen:** `src/api/schema.d.ts` ist aus der OpenAPI-Spezifikation erzeugt. `src/api/types.ts` leitet daraus wenige, lesbare Typen ab (`User`, `MovieSummary`, `MovieDetail`, `Group` …), passend zu den wiederverwendbaren DTOs des Backends.
- **Live-Updates** (Gruppen-Match, Quiz, Großbild-Modus, optional Benachrichtigungen) kommen über Server-Sent Events. `useEventSource` baut die Verbindung auf und verbindet sich nach Abbrüchen neu.
- `npm run api:types` erzeugt die TypeScript-Typen neu aus `/q/openapi`, sobald sich Endpunkte im Backend ändern.

## Corporate Identity

| Farbe | Wert | Token | Einsatz |
|---|---|---|---|
| Blau | `rgb(15 80 194)` | `--color-primary` | Logo, Hauptknöpfe, Links, aktive Navigation |
| Grau | `rgb(149 156 168)` | `--color-neutral` | Rahmen, Sekundärtext, inaktive Elemente |
| Gelb | `rgb(255 229 130)` | `--color-accent` | Hervorhebungen, XP, Abzeichen, Level-Aufstieg |

- Farben, Schriften, Abstände und Radien stehen zentral in `src/styles/tokens.css` (Tailwind `@theme`). Komponenten verwenden nur diese Tokens; Farben werden immer als `rgb()` geschrieben, nie als Hex-Wert. Stylelint prüft das.
- Logos liegen in `src/assets/brand/`: `logo-wordmark.webp` (Schriftzug mit Maskottchen) und `logo-icon.webp` (das „R“ mit Maskottchen, auch App-Icon). Das Maskottchen ist ein Wolf. Die Logos stehen immer direkt auf dem Seitenhintergrund, ohne Fläche dahinter.
- Schriften: **Rubik** für Text, **Special Gothic Expanded One** für Überschriften (beide selbst gehostet über Fontsource, funktionieren offline) und **Toys R Us** nur für den Namen der App. Alle drei sind selbst gehostet.
- **Dunkles Design:** `tokens.css` setzt die dunklen Werte unter `:root[data-theme='dark']`. Der Store `settings` setzt `data-theme` nach der Wahl im Profilmenü (Dunkel als Standard, Hell, wie das System) und merkt sie sich im `localStorage`; ein kleines Skript in `index.html` setzt es schon vor dem ersten Zeichnen.
- Einzige Ausnahme von den festen Farben sind die **Posterfarben** in der Detailansicht und beim Swipen; sie werden als CSS-Variablen gesetzt und nur dort verwendet.
- Das Designkonzept „Premiere“ mit Motiven, Typografie und Komponenten beschreibt [docs/designkonzept.md](docs/designkonzept.md).

## PWA

`vite-plugin-pwa` erzeugt Manifest und Service Worker. Die App lässt sich auf Smartphone und Desktop installieren; die Oberfläche wird zwischengespeichert und startet auch bei schwacher Verbindung. Installiert öffnet sich die App im Vollbild, was Swipen, Trailer-Feed und Fernbedienung im Großbild-Modus angenehmer macht.

## Tests

- **Unit- und Komponententests:** Vitest und Vue Test Utils prüfen Komponenten, Stores und Composables. `src/__tests__/harness.ts` baut den App-Kontext wie `main.ts` auf: echter HTTP-Client, Pinia und Router, die Antworten kommen aus den Mock-Handlern. So testen die Ansichten den ganzen Weg von der Oberfläche bis zur Anfrage.
- **Mock Service Worker:** simuliert die REST-API und die SSE-Streams, sodass Tests und Entwicklung ohne laufendes Backend möglich sind.
- **End-to-End:** Playwright testet komplette Abläufe am Desktop und auf dem Pixel 7, bisher Stöbern ohne Konto, Anmeldung, Suche, Filmdetails und Gruppe gründen. Die App läuft dafür im Modus `e2e` (`.env.e2e`) mit Mocks, die CI braucht also kein Backend. Später kommen Onboarding-Swipe, Film eintragen, CSV-Import und Filmabend dazu; den Großbild-Modus testen zwei Browser-Kontexte (Bildschirm und Handy).

## Code-Qualität

ESLint (`eslint.config.ts`), Prettier (`.prettierrc.json`), Stylelint (`.stylelintrc.json`, u. a. BEM-Klassennamen und `rgb()` statt Hex) und EditorConfig (`.editorconfig`) laufen lokal und in jeder Pull-Request-Pipeline. Ein eigener Workflow prüft, dass Pull-Request-Titel Conventional Commits folgen. Ein Pull Request wird nur gemergt, wenn Linting, Tests und Build grün sind. Die Regeln dahinter erklärt [KONVENTIONEN.md](KONVENTIONEN.md).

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

Das Dockerfile baut die App mit Node und liefert `dist/` mit nginx aus. nginx leitet `/api` an das Backend weiter, Ziel ist die Variable `BACKEND_URL` (Standard `http://backend:8080`, z. B. `docker run -e BACKEND_URL=http://localhost:8080 …`); für die SSE-Endpunkte ist das Puffern ausgeschaltet (`proxy_buffering off;`).

## Mitarbeit

Alle Regeln zu Benennung (BEM), Farben, Code-Stil, Tests und Git stehen in **[KONVENTIONEN.md](KONVENTIONEN.md)**. Kurz:

- Branches: `feature/m<nr>-<kurzname>`, `fix/<kurzname>`, `docs/<kurzname>`
- Commits und Pull-Request-Titel im Format Conventional Commits, z. B. `feat(discovery): Swipe-Gesten`
- Änderungen nur per Pull Request mit mindestens einem Review und grüner CI
- Umsetzungsreihenfolge und Standardwerte: [CLAUDE.md](CLAUDE.md)

## Team

Gruppe 8 · Komponentenbasierte Entwicklung, HTW Berlin, Wintersemester 2026/27

- Hoang An Nguyen
- Walter Mtanda
