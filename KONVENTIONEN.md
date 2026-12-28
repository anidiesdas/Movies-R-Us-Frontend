# Konventionen – Movies "R" Us Frontend

Diese Datei ist die eine Stelle, an der alle Regeln für das Frontend stehen. Die Werkzeuge brauchen
trotzdem ihre eigenen Konfigurationsdateien. Die Tabelle zeigt, welche Datei welche Regel prüft.
Was kein Werkzeug prüfen kann, prüfen wir im Review.

| Datei                              | Werkzeug           | Grundlage (Standardpaket)                                                                                                                                                  | Prüft                                                                                                      |
| ---------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `.editorconfig`                    | Editor             | –                                                                                                                                                                          | Einrückung 2 Leerzeichen, LF, UTF-8, Zeilenende                                                            |
| `.prettierrc.json`                 | Prettier           | Prettier-Standard + `prettier-plugin-tailwindcss`                                                                                                                          | Formatierung (keine Semikolons, einfache Anführungszeichen, 100 Zeichen), Reihenfolge der Tailwind-Klassen |
| `eslint.config.ts`                 | ESLint             | `@eslint/js` recommended, `eslint-plugin-vue` recommended, `typescript-eslint` strict-type-checked (mit Typinformationen), `eslint-plugin-vuejs-accessibility` recommended | Vue- und TypeScript-Regeln, Benennung, Schichten, Barrierefreiheit (Abschnitt 2–4, 7)                      |
| `.oxlintrc.json`                   | oxlint             | Kategorie correctness                                                                                                                                                      | schnelle Vorprüfung auf häufige Fehler                                                                     |
| `.stylelintrc.json`                | Stylelint          | `stylelint-config-standard`, `stylelint-config-recommended-vue`, `stylelint-config-recess-order`                                                                           | BEM, Farben nur als `rgb()` und nur in den Tokens, feste Reihenfolge der CSS-Eigenschaften (Abschnitt 5–6) |
| `tsconfig*.json`                   | vue-tsc            | `@vue/tsconfig`                                                                                                                                                            | strenge Typen                                                                                              |
| `commitlint.config.ts`             | commitlint         | `@commitlint/config-conventional`                                                                                                                                          | jede Commit-Nachricht nach Conventional Commits                                                            |
| `.husky/`, `.lintstagedrc.json`    | husky, lint-staged | –                                                                                                                                                                          | vor jedem Commit: geänderte Dateien prüfen und formatieren; Commit-Nachricht prüfen                        |
| `.markdownlint-cli2.jsonc`         | markdownlint       | Standardpaket (alle Regeln), ohne Zeilenlänge und Tabellenstil                                                                                                             | Markdown-Dateien: Überschriften, Listen, Codeblöcke mit Sprache                                            |
| `vitest.config.ts`                 | Vitest             | –                                                                                                                                                                          | Mindestabdeckung 70 % für Anweisungen, Zweige, Funktionen und Zeilen                                       |
| `Dockerfile`                       | hadolint (CI)      | Standardregeln                                                                                                                                                             | Best Practices für Docker-Images                                                                           |
| `.github/workflows/*.yml`          | actionlint (CI)    | Standardregeln                                                                                                                                                             | Fehler in GitHub-Workflows                                                                                 |
| `.github/dependabot.yml`           | Dependabot         | –                                                                                                                                                                          | wöchentliche Updates für npm, monatlich für Actions und Docker                                             |
| `.github/workflows/ci.yml`         | GitHub             | –                                                                                                                                                                          | führt alles oben bei jedem Pull Request aus                                                                |
| `.github/workflows/pr-title.yml`   | GitHub             | Conventional Commits                                                                                                                                                       | Titel des Pull Requests                                                                                    |
| `.github/pull_request_template.md` | GitHub             | –                                                                                                                                                                          | Checkliste der Definition of Done                                                                          |

Die Git-Hooks richtet `npm install` automatisch ein (Skript `prepare`). Jede Abweichung von einem
Standardpaket steht kommentiert in der jeweiligen Datei.

Alles auf einmal prüfen: `npm run check`. Automatisch korrigieren: `npm run format`,
`npm run lint:fix`, `npm run lint:style:fix`.

## 1. Sprache

| Was                                           | Sprache                                  |
| --------------------------------------------- | ---------------------------------------- |
| Code: Dateien, Variablen, Funktionen, Typen   | Englisch                                 |
| Kommentare, Commit-Texte, Pull Requests, Doku | Deutsch                                  |
| Texte in der Oberfläche                       | Deutsch und Englisch, nur in `src/i18n/` |

Feste Texte im Template sind nicht erlaubt. Komponenten holen ihre Texte über `t` aus `@/i18n`;
die Texte stehen in `src/i18n/de.ts` und `src/i18n/en.ts` (gleicher Aufbau, per Typ geprüft). So
stehen alle Texte an einer Stelle, und keine Sprache vergisst einen.
Fachbegriffe übersetzen wir wie im Backend: Eintrag `entry`, Gruppe `group`, Filmabend `event`,
Abzeichen `badge`, Erfahrungspunkte `xp`, Spielfeld `board`, Geschmacksprofil `tasteProfile`.

## 2. Ordner und Schichten

```text
src/
  api/          einziger Ort für HTTP: Axios-Client, ein Modul pro Backend-Modul, Typen der API
  mocks/        MSW-Handler, einer pro api-Modul
  stores/       Pinia-Stores, rufen nur src/api/ auf
  composables/  wiederverwendbare Logik mit Vue-Reaktivität
  components/   wiederverwendbare Komponenten, ohne direkte API-Aufrufe
  views/        eine Komponente pro Route, setzt Komponenten zusammen
  router/       Routen und Guards
  styles/       tokens.css (Farben, Schrift, Radien) und main.css
  i18n/         alle Texte
  assets/       Bilder, Logos, Avatar- und Spielfeld-Grafiken
feedback/       Werkzeug für das Team, nicht Teil der App; Texte nur deutsch in texts.ts
```

Der Datenfluss geht nur in eine Richtung: View → Store → `api/` → Backend. Komponenten bekommen
Daten über Props und melden Änderungen über Events. Axios außerhalb von `src/api/` meldet ESLint
als Fehler.

## 3. Benennung

| Was                  | Regel                                  | Beispiel                         |
| -------------------- | -------------------------------------- | -------------------------------- |
| Komponente           | PascalCase, mindestens zwei Wörter     | `MovieCard.vue`, `GameBoard.vue` |
| View                 | PascalCase, endet auf `View`           | `ProgressView.vue`               |
| Composable           | `use` + PascalCase                     | `useDebouncedSearch.ts`          |
| Store                | Datei kebab-case, Funktion `use…Store` | `entries.ts` → `useEntriesStore` |
| API-Modul            | wie das Backend-Modul                  | `api/entry.ts`                   |
| Props                | camelCase                              | `posterUrl`                      |
| Events               | kebab-case, Verb                       | `@add-to-watchlist`              |
| Typen und Interfaces | PascalCase, ohne `I`-Präfix            | `Entry`, `MovieSummary`          |
| Konstanten           | UPPER_SNAKE_CASE                       | `MAX_TAGS`                       |
| CSS-Klassen          | BEM, siehe Abschnitt 5                 | `movie-card__poster--missing`    |
| Testdateien          | Name der getesteten Datei + `.spec.ts` | `MovieCard.spec.ts`              |

## 4. TypeScript und Vue

- Nur `<script setup lang="ts">`. Reihenfolge der Blöcke: `script`, `template`, `style`.
- Props und Events mit Typen deklarieren: `defineProps<{ … }>()`, `defineEmits<{ … }>()`.
- Kein `any`. Unbekannte Daten als `unknown` annehmen und prüfen.
- Typen mit `import type` importieren.
- Immer `===` und `!==`.
- Kein `console.log`; `console.warn` und `console.error` nur für echte Fehler.
- Keine Inline-Styles im Template. Buttons brauchen ein `type`.
- Fehler des Backends kommen als `ErrorResponse` (`status`, `error`, `message`, `path`, `fields`).
  Der API-Client zeigt `message` an und ordnet `fields` den Formularfeldern zu.

## 5. CSS und BEM

Eigene Klassen schreiben wir nach BEM: `block__element--modifier`, alles in kebab-case.

- **Block** = Name der Komponente in kebab-case: `MovieCard.vue` → `.movie-card`.
- **Element** = Teil des Blocks: `.movie-card__poster`, `.movie-card__title`.
- **Modifier** = Zustand oder Variante: `.movie-card--watched`, `.movie-card__poster--missing`.
- Pro Klasse höchstens ein Element. Nicht `.movie-card__meta__date`, sondern `.movie-card__date`.
- Keine ID-Selektoren, kein `!important`, höchstens zwei Ebenen Verschachtelung.
- Styles stehen in `<style scoped>` der Komponente. Globale Styles nur in `src/styles/`.

**Tailwind und BEM zusammen:** Tailwind-Utilities dürfen im Template für Layout und Abstände
stehen (`flex`, `gap-4`, `p-4`, `md:grid-cols-3`). Sobald ein Element mehr als etwa fünf Utilities
braucht oder einen Zustand hat, bekommt es eine BEM-Klasse in `<style scoped>`. Mit `@apply` darf
die Klasse Utilities wiederverwenden.

```vue
<template>
  <article class="movie-card" :class="{ 'movie-card--watched': watched }">
    <img class="movie-card__poster" :src="posterUrl" :alt="title" />
    <h3 class="movie-card__title">{{ title }}</h3>
  </article>
</template>

<style scoped>
.movie-card {
  border-radius: var(--radius-card);
  background: var(--color-surface);
}

.movie-card--watched {
  outline: 2px solid var(--color-primary);
}
</style>
```

## 6. Farben und Tokens

| Token             | Wert               | Verwendung                                            |
| ----------------- | ------------------ | ----------------------------------------------------- |
| `--color-primary` | `rgb(15 80 194)`   | Hauptfarbe: Buttons, Links, aktive Elemente           |
| `--color-neutral` | `rgb(149 156 168)` | Rahmen, Nebentext, deaktivierte Elemente              |
| `--color-accent`  | `rgb(255 229 130)` | Hervorhebungen: Level-Up, Abzeichen, Belohnungsfelder |

- Farben schreiben wir als `rgb()` in moderner Schreibweise, mit Leerzeichen statt Kommas:
  `rgb(15 80 194)`, mit Transparenz `rgb(15 80 194 / 50%)`. Kein Hex, keine Farbnamen.
- Farbwerte stehen **nur** in `src/styles/tokens.css`. Überall sonst `var(--color-…)` oder die
  passende Tailwind-Klasse (`bg-primary`, `text-neutral-700`). Stylelint meldet jeden Verstoß.
- Text auf Gelb ist immer dunkel (`--color-on-accent`), nie weiß. Text auf Blau nutzt `--color-on-primary`.
- Hell ist Standard, Dunkel folgt der Systemeinstellung. Neue Tokens brauchen beide Werte. Ausnahme
  sind die Farben der gezeichneten Avatar-Figur (`--color-avatar-*`): Sie gehören zur Zeichnung
  und bleiben in beiden Designs gleich.
- Schriften nur über Tokens: `--font-sans` (Rubik) für Text, `--font-display` (Special Gothic Expanded One) für Überschriften, `--font-brand` (Toys R Us) nur für den Namen der App. Keine weiteren Schriften.

## 7. Barrierefreiheit

- Jedes Bild hat `alt`; reine Deko hat `alt=""`.
- Alles ist mit der Tastatur bedienbar, Fokus ist sichtbar.
- Kontrast mindestens 4,5:1 für Text (WCAG 2.1 AA).
- Animationen respektieren `prefers-reduced-motion`. Klänge auf Karte und Spielfeld sind
  abschaltbar und nie die einzige Information.
- Touch-Ziele mindestens 44 × 44 px.

## 8. Tests

| Art        | Werkzeug               | Ort                          | Was                                   |
| ---------- | ---------------------- | ---------------------------- | ------------------------------------- |
| Unit       | Vitest, Vue Test Utils | `src/**/__tests__/*.spec.ts` | Komponenten, Stores, Composables      |
| API        | Vitest + MSW           | `src/api/__tests__/`         | Aufrufe und Fehlerbehandlung          |
| End-to-End | Playwright             | `e2e/*.spec.ts`              | wichtige Abläufe, Desktop und Pixel 7 |

- Testnamen beschreiben das Verhalten auf Deutsch: `'zeigt Platzhalter ohne Poster'`.
- Elemente über Rolle, Text oder `alt` finden, nicht über CSS-Klassen.
- Jede neue Komponente mit Logik, jeder Store und jedes Composable bekommt Tests.
- Die Abdeckung liegt bei mindestens 70 %; darunter scheitern `npm run check` und die CI.

## 9. Git und Zusammenarbeit

- `main` ist geschützt, direkte Pushes sind nicht erlaubt.
- **Pull Requests kommen immer als Paket.** Ein Pull Request bündelt genau ein zusammenhängendes Thema, z. B. einen Meilenstein oder ein Feature, mit Code, Tests und Doku. Keine Sammel-PRs mit fremden Themen und keine halben Features.
- **Der Branch heißt genau nach dem, was das Paket umsetzt:** `<art>/<inhalt>` in kebab-case. Art ist `feature`, `fix`, `docs`, `build`, `ci` oder `refactor`; bei Meilensteinen steht die Nummer vorne, z. B. `feature/m3-watchlist-und-gesehen`, `fix/doppelter-eintrag-409`, `docs/readme-und-claude-md`. Ändert sich der Inhalt während der Arbeit, wird der Branch vor dem Pull Request umbenannt (`git branch -m <neu>`, neu pushen, alten Remote-Branch löschen). Allgemeine oder automatisch erzeugte Namen wie `dev`, `update` oder `claude/…` sind nicht erlaubt.
- Commits und Titel von Pull Requests nach Conventional Commits:
  `feat(entry): Film zur Watchlist hinzufügen`. Typen: `feat`, `fix`, `docs`, `style`, `refactor`,
  `test`, `build`, `ci`, `chore`.
- Pull Requests werden per Squash gemergt, nachdem die CI grün ist und eine Person zugestimmt hat.
- Versionen nach SemVer, gleiche Meilensteine wie im Backend (siehe CLAUDE.md).

## 10. Definition of Done

Eine Aufgabe ist fertig, wenn:

1. `npm run check` grün ist und die CI im Pull Request grün ist.
2. Klassen nach BEM benannt sind und Farben nur aus den Tokens kommen.
3. Texte in `src/i18n/de.ts` und `src/i18n/en.ts` stehen.
4. Tests den Erfolgsfall und die wichtigen Fehlerfälle abdecken.
5. Die Ansicht auf Smartphone und Desktop, hell und dunkel, geprüft ist.
6. Die Checkliste „Stand“ in der CLAUDE.md aktualisiert ist.
