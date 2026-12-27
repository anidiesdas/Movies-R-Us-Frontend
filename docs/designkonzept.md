# Designkonzept „Premiere“

Dieses Dokument beschreibt die Gestaltung der Oberfläche von Movies "R" Us. Fest vorgegeben sind nur Logo und Markenfarben (siehe `CLAUDE.md`, Abschnitt Design); alles andere folgt dieser Idee. Die technischen Regeln dazu (Tokens, BEM, `rgb()`) stehen in `KONVENTIONEN.md`.

## Leitidee

Jeder Film bekommt seine Premiere. Blaue Bühnenflächen tragen die Marke, der Inhalt liegt auf ruhigen, runden Karten. Die Fledermaus aus dem Logo ist Gastgeberin: Sie begrüßt bei der Anmeldung, sitzt im Startbanner und tröstet in leeren Zuständen. Der Ton ist verspielt und rund wie das Logo, aber nie laut; Filme und Poster sollen wirken, nicht die Oberfläche.

## Motive

| Motiv                     | Herkunft            | Einsatz                                                                             |
| ------------------------- | ------------------- | ----------------------------------------------------------------------------------- |
| Play-Dreieck              | das „R“ im Logo     | Marke vor jeder Abschnittsüberschrift (`.section-title`), Rot bei Gefahrenbereichen |
| Gelbe Funkeln             | Funkeln am Logo     | Startbanner, Anmeldung, Spotlight; später Level-Aufstieg und Abzeichen              |
| Eintrittskarte mit Abriss | Kinokarte           | Gruppen in „Meine Gruppen“; der Abriss zeigt den Einladungscode                     |
| Fledermaus                | Maskottchen im Logo | führt durch die App, siehe Maskottchen                                              |
| Spotlight                 | Kinoleinwand        | erster angesagter Film mit Hintergrundbild auf der Startseite                       |
| Regal                     | Videothek           | gemeinsame Filme einer Gruppe („Unser Regal“)                                       |

## Maskottchen

Die Fledermaus gibt es in 19 Posen (`src/assets/brand/mascot/`). `BrandMascot` zeigt sie als Schmuck; die Aussage steht immer auch im Text daneben. Höchstens eine große Fledermaus pro Ansicht, nie verzerrt, umgefärbt oder auf einer eigenen Fläche.

| Pose           | Zeigt                     | Einsatz                                                             |
| -------------- | ------------------------- | ------------------------------------------------------------------- |
| `hello`        | fliegt und lacht          | Startseite für Gäste, Onboarding, noch keine Gruppe, App-Icon       |
| `popcorn`      | nascht Popcorn            | Startseite für Angemeldete, Trailer, leeres Gruppenregal            |
| `clapperboard` | hält eine Filmklappe      | noch nichts gesehen, Großbild-Modus                                 |
| `cheering`     | jubelt                    | Registrieren, Level-Aufstieg, Fernbedienung, alles bewertet         |
| `thinking`     | Brille und Notizblock     | Suche ohne Treffer, Statistiken, Tierlist; Standard in `EmptyState` |
| `snacks`       | trägt einen Berg Snacks   | leere Watchlist, Import                                             |
| `red-carpet`   | Fliege, roter Teppich     | Anmelden, Rückblick                                                 |
| `sleepy`       | gähnt mit Schlafmaske     | Sitzung abgelaufen                                                  |
| `hero`         | Umhang, Faust oben        | Fortschritt, keine abgebrochenen Filme                              |
| `amazed`       | Sterne in den Augen       | Entdecken                                                           |
| `in-love`      | Herzen in den Augen       | Onboarding-Swipe; später Stimmung „romantisch“                      |
| `action`       | Stirnband, Sonnenbrille   | „Dies oder das“; später Stimmung „spannend“                         |
| `sci-fi`       | leuchtende Zukunftsbrille | Scan; später Stimmung „episch“                                      |
| `panicked`     | zittert vor Schreck       | Seite nicht gefunden                                                |
| `crying`       | weint ins Taschentuch     | Gruppe nicht gefunden; später Stimmung „nachdenklich“               |
| `spooked`      | unter der Kuscheldecke    | reserviert: Stimmung „gruselig“                                     |
| `laughing`     | lacht Tränen              | reserviert: Stimmung „leicht“                                       |
| `grumpy`       | schmollt                  | reserviert: Swipe nach links, schlechte Wertung                     |
| `halloween`    | Hexenhut                  | reserviert: Aktionen rund um Halloween                              |

## Typografie

- **Special Gothic Expanded One** (`--font-display`) nur für Überschriften `h1` bis `h3`: breit, plakativ wie ein Filmplakat.
- **Rubik** (`--font-sans`) für Text und Bedienelemente: rund und gut lesbar, auch klein auf dem Handy.
- **Toys R Us** (`--font-brand`) nur für den Namen der App.
- Texte sind kurz und freundlich, gern mit Kino-Wortspielen („Diese Szene wurde rausgeschnitten.“). Alle Texte stehen in `src/i18n/de.ts`.

## Farben

| Rolle                 | Token                                                     | Regel                                                                                                      |
| --------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Bühne und Hauptaktion | `--color-primary`, `--color-stage`                        | Blau trägt Banner, Hauptknöpfe und die aktive Navigation                                                   |
| Marke im Text         | `--color-brand-ink`                                       | im dunklen Design aufgehelltes Blau, damit Text und Play-Dreieck WCAG AA erreichen                         |
| Auszeichnung          | `--color-accent`                                          | Gelb nur für Funkeln, Wertungen, „Hast du“ und Bestätigungen, immer mit dunklem Text (`--color-on-accent`) |
| Rahmen und Nebentext  | `--color-neutral`, `--color-border`, `--color-text-muted` | Grau für alles, was zurücktritt                                                                            |
| Fehler                | `--color-danger`, `--color-danger-text`                   | Rot nur für Fehler und „Konto löschen“                                                                     |
| Posterfarben          | `--poster-background`, `--poster-accent`, `--poster-text` | nur in der Detailansicht (später auch beim Swipen), aus dem Poster berechnet, Textfarbe nach Kontrast      |

Helles Design ist Standard, das dunkle folgt der Systemeinstellung. Alle Farbwerte stehen ausschließlich in `src/styles/tokens.css`.

## Formen und Flächen

- Runde Ecken überall (`--radius-card`, `--radius-field`, Knöpfe als Pillen), passend zu den runden Buchstaben des Logos.
- Karten liegen mit weichem Schatten auf der Fläche (`--shadow-card`), Poster mit stärkerem Schatten (`--shadow-poster`).
- Leere Zustände zeigen die Fledermaus auf einer gestrichelten runden Fläche (`EmptyState`), nie nur grauen Text.

## Bewegung

- Funkeln blinken sanft (3,2 Sekunden).
- Karten heben sich beim Überfahren um 1 bis 3 Pixel, das Gruppenticket kippt leicht, das Poster in der Detailansicht liegt schräg.
- Bei `prefers-reduced-motion` sind alle Bewegungen aus.

## Bedienung und Barrierefreiheit

- **Mobile first:** Auf dem Handy führt eine Tab-Leiste unten (Start, Gruppen, Profil), am Desktop die Kopfzeile. Die Tab-Leiste berücksichtigt den sicheren Bereich unter der Home-Leiste.
- Touch-Ziele sind mindestens 44 Pixel groß, auch kleine Knöpfe (`.button--small`).
- Kontrast mindestens WCAG AA in hell und dunkel; sichtbarer Fokusrahmen (`--color-focus`) für die Tastatur; „Zum Inhalt springen“ als erster Link.
- Jedes Bild hat einen Alternativtext oder ist als Schmuck markiert. Lädt ein Poster nicht, erscheint ein Platzhalter statt eines kaputten Bildes.
- Gefährliche Aktionen (Konto löschen, Gruppe verlassen, Mitglied entfernen) fragen in einem Dialog nach; Konto löschen verlangt das Passwort.

## Seiten in diesem Paket

| Seite                     | Gestaltung                                                                                                                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anmelden und Registrieren | Desktop geteilt: links die Fledermaus (Anmelden auf dem roten Teppich, Registrieren jubelnd, nach abgelaufener Sitzung gähnend), rechts das Formular. Handy: oben das Logo, darunter das Formular                                                 |
| Startseite                | Banner mit Begrüßung, Suche und Fledermaus; Spotlight-Film; Reihen „Gerade angesagt“, „Jetzt im Kino“, „Demnächst“, „Die Besten aller Zeiten“                                                                                                     |
| Filmdetails               | Kopf in den Posterfarben mit schrägem Poster, Genres als Glas-Chips, Fakten als Pillen; daneben „Wo läuft’s?“ mit Länderauswahl und JustWatch-Hinweis, Trailer erst nach Klick (ohne Cookies), Besetzung, Filmreihe, „Zu einer Gruppe hinzufügen“ |
| Mein Profil               | blauer Kopf mit Avatar; Karten für Über mich, Streamingdienste, Passwort, Sitzungen und den rot markierten Bereich „Konto löschen“                                                                                                                |
| Meine Gruppen             | Gruppen als Eintrittskarten; Gründen und Beitreten nebeneinander                                                                                                                                                                                  |
| Gruppe                    | Bühnenkopf mit Einladungscode zum Kopieren, Regal mit Filmen, Mitglieder und Wertungsmodus                                                                                                                                                        |
