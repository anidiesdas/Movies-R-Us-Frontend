# Teststrategie und Testmatrix

Ein Feature gilt erst als fertig, wenn es in allen fünf Testarten geprüft ist (CLAUDE.md, „Claude-Code-Team aus Rollen“). Diese Datei hält fest, welcher Test welche Testart für welches Feature abdeckt. Neue Features bekommen sofort eine Zeile; eine Zelle nennt die Testdateien oder „fehlt“.

## Testarten

| Testart | Frage | Werkzeuge im Frontend |
|---|---|---|
| **UI/UX** | Kann eine Person das Feature bedienen, auch nur mit Tastatur, am Handy, am Fernseher, hell und dunkel, auf Deutsch und Englisch? | Playwright mit `getByRole`, `e2e/keyboard.spec.ts`, `e2e/appearance.spec.ts`, `e2e/viewports.spec.ts`; Komponenten-Tests mit Vue Test Utils |
| **Stabilität** | Hält das Feature Fehler, Abbrüche und Gleichzeitigkeit aus? | `e2e/stability.spec.ts` (Fehler per `e2e/support/msw-control.js`), Store- und View-Tests mit `server.use(...)`, Live-Test gegen das echte Backend |
| **Qualität** | Hält der Code die Regeln ein? | `npm run check` (Prettier, oxlint, ESLint, Stylelint, markdownlint, vue-tsc, Abdeckung), `npm run build-only`, `src/i18n/__tests__/messages.spec.ts` |
| **Logik** | Rechnet das Feature richtig? | Store- und Composable-Tests mit genauen Zahlen |
| **Technik** | Passen die Teile zusammen? | `src/api/__tests__/contract.spec.ts` (API-Schicht ↔ `schema.d.ts` ↔ Mocks), `src/api/__tests__/client.spec.ts`, Live-Abgleich von `/q/openapi` mit `src/api/schema.d.ts` |

## Befehle

```bash
npm ci
npm run check          # Format, Lint, Stylelint, Markdown, Typen, Unit-Tests mit Abdeckung
npm run build-only     # Produktions-Build mit PWA
PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test --trace off --reporter=line
```

Vor den E2E-Tests muss Port 5174 frei sein (Playwright startet `vite --mode e2e` selbst); danach `test-results` und `playwright-report` löschen. Laufen mehrere Arbeitskopien gleichzeitig, nimmt Playwright sonst den Server einer anderen Kopie (`reuseExistingServer`). Dann eine eigene Konfiguration mit anderem Port nutzen, die `playwright.config.ts` importiert und nur `baseURL` und `webServer` ändert.

**Fehler in E2E-Tests mit Mocks:** `page.route` sieht keine Anfragen, die der Service Worker von MSW beantwortet. `e2e/support/msw-control.js` wird deshalb über den Vite-Server in die Seite geladen und legt Fehler-Handler vor die Mocks (`fail()`, `heal()`).

**Bekannte Produktfehler** stehen als `it.fails` (Vitest) bzw. `test.fail` (Playwright) mit dem Kommentar „Fehler: …“ im Test. Sie sind grün, solange der Fehler besteht, und werden rot, sobald er behoben ist; dann `.fails` bzw. `.fail` entfernen. `skip` meldet oxlint als Fehler (`vitest/no-disabled-tests`).

## Testmatrix

Abkürzungen: `e2e/…` sind Playwright-Tests (Desktop Chrome und Pixel 7), alle anderen Pfade liegen unter `src/` in `__tests__/`. „Live“ heißt: geprüft im Live-Test unten.

| Feature | UI/UX | Stabilität | Qualität | Logik | Technik |
|---|---|---|---|---|---|
| Anmeldung, Registrierung, Sitzung (Token-Erneuerung, `401` → Login) | `e2e/home.spec.ts` (Eigene Seiten führen zum Login), `e2e/keyboard.spec.ts` (Anmelden mit Tab und Enter), `e2e/appearance.spec.ts` (Anmeldung und Registrierung), `App.spec.ts` | `e2e/stability.spec.ts` (abgelaufene Sitzung, Neuladen), `api/client.spec.ts` (eine Erneuerung für parallele `401`), `stores/auth.spec.ts` (Abmelden ohne Server), Live | `npm run check`; `stores/auth.ts` 100 % Zeilen | `composables/useUsername.spec.ts`, `App.spec.ts` (Feldfehler, Nutzername frei), `stores/auth.spec.ts` (Passwortwechsel meldet neu an) | `api/contract.spec.ts` (`auth.*`, `user.*`), `api/client.spec.ts`, Live |
| Navigation und Layout (Kopfzeile mit Suche, Tab-Leiste, Profilmenü, fluides Layout, Seitenplan, Platzhalter) | `components/AppHeader.spec.ts`, `components/AppTabBar.spec.ts`, `components/ProfileMenu.spec.ts`, `e2e/keyboard.spec.ts` (Zum Inhalt springen, Profilmenü), `e2e/viewports.spec.ts` (280 × 653 bis 3840 × 2160), `e2e/appearance.spec.ts` (14 Seiten × hell/dunkel × DE/EN × Handy/Desktop/Fernseher, Namen aller Bedienelemente) | `App.spec.ts` (404-Seite), `e2e/stability.spec.ts` (lange Eingaben), Live (jeder Knopf jeder Seite) | `npm run check`, `npm run build-only` (PWA) | `router/sitemap.spec.ts` (jede Route erreichbar, Links nur auf Routen) | `router/sitemap.spec.ts`, Build |
| Suche (Filme, Personen, Nutzer) | `e2e/home.spec.ts` (Suche über Reiter), `e2e/keyboard.spec.ts` (Reiter mit Pos1 und Ende), `views/HomeView.spec.ts` | `stores/search.spec.ts` (späte Antworten verworfen, Fehler beim Nachladen und der Nutzersuche), `stores/catalog.spec.ts` (Suchfehler), `e2e/stability.spec.ts` (300 Zeichen), Live | `npm run check` | `stores/search.spec.ts` (ab 2 Zeichen, `@` zählt nicht, gleicher Anfang zuerst, Seiten nachladen), `views/HomeView.spec.ts` (springt zum Reiter mit Treffern, Gäste ohne Nutzer) | `api/contract.spec.ts` (`searchMovies`, `searchPeople`, `searchUsers` mit Query-Parametern) |
| Filmdetails (Posterfarben, Trailer, Anbieter mit JustWatch-Hinweis) | `views/MovieDetailView.spec.ts`, `e2e/home.spec.ts` (Details, JustWatch), `e2e/appearance.spec.ts` | `views/MovieDetailView.spec.ts` (Störung, kaputte Bilder; **Fehler:** kein „Nochmal versuchen“, `it.fails`), `e2e/stability.spec.ts` (`test.fail`), Live | `npm run check` | `composables/usePosterColors.spec.ts` (Kontrast nach WCAG), `composables/useBrokenImages.spec.ts`, `composables/useFormat.spec.ts` (Laufzeit) | `api/contract.spec.ts` (`catalog.*`), Live |
| Filmliste und „Meine Filme“ (EntryPanel, Bearbeiten, Nochmal gesehen, Entfernen, `409`, Unbewertet mit Sternen) | `views/TrackerView.spec.ts`, `components/StarRating.spec.ts`, `components/DateField.spec.ts`, `e2e/home.spec.ts` (gesehen mit Datum), `e2e/unrated.spec.ts`, `e2e/keyboard.spec.ts` (Reiter, Rückfrage mit Escape) | `e2e/stability.spec.ts` (`503` mit „Nochmal versuchen“, Doppelklick, `409`, Neuladen), `views/MovieDetailView.spec.ts` (Doppelklick auf Watchlist und Nochmal gesehen, `409`), `views/TrackerView.spec.ts` (Serverfehler), Live | `npm run check` | `stores/entries.spec.ts` (Watchlist → gesehen im selben Eintrag, Bewertung nur gesehen), `views/MovieDetailView.spec.ts` (Tags getrimmt, klein, ohne doppelte, höchstens 10), `components/DateField.spec.ts` (kein Tag in der Zukunft), `composables/useFormat.spec.ts` | `api/contract.spec.ts` (`entry.*`), Live |
| Fortschritt, XP und Abzeichen | `views/ProgressView.spec.ts`, `e2e/home.spec.ts` (+25 XP), `e2e/appearance.spec.ts` | `stores/progress.spec.ts` (Fehler bleiben still), `views/ProgressView.spec.ts` (**Fehler:** kein „Nochmal versuchen“, `it.fails`), Live | `npm run check` | `stores/progress.spec.ts` (95 → 105 XP = „+10 XP“ und Level 2, +2 XP ohne Aufstieg, Meldung nach 3,5 s weg, weniger XP ohne Meldung), `views/ProgressView.spec.ts` (`50 × n × (n − 1)`, Felder je Welt, Marathon) | `api/contract.spec.ts` (`gamification.*`), Live |
| Avatar-Editor und gespeicherte Outfits | `views/AvatarView.spec.ts`, `components/AvatarFigure.spec.ts`, `e2e/home.spec.ts` (Avatar erstellen), `e2e/keyboard.spec.ts` (Kategorie per Pfeiltaste), `e2e/appearance.spec.ts` | `views/AvatarView.spec.ts` (Fehler vom Server, wieder gesperrtes Teil), Live (Outfits speichern, anziehen, löschen) | `npm run check` | `composables/useAvatar.spec.ts` (Würfeln, Farbvarianten, Reihenfolge), `views/AvatarView.spec.ts` (Sperren nach Level und Abzeichen, 25 XP nur beim ersten Mal) | `api/contract.spec.ts` (`saveAvatar`, `createLook`, `deleteLook`), Live |
| Profilseite, Freunde und Kommentare | `views/UserProfileView.spec.ts`, `e2e/profile.spec.ts`, `e2e/appearance.spec.ts` (eigenes und fremdes Profil) | `stores/social.spec.ts` (`409`, Doppelklick, späte Antworten), `views/UserProfileView.spec.ts` (Netzwerkfehler mit „Nochmal versuchen“), `e2e/stability.spec.ts`, Live (zwei Personen) | `npm run check` | `stores/social.spec.ts` (Zahlen beim Kommentieren und Löschen, Nachladen ohne doppelte, Freunde +1), `views/UserProfileView.spec.ts` (Hinweis `watched − rated` nur auf dem eigenen Profil) | `api/contract.spec.ts` (`social.*`), Live |
| Geschmacksprofil | `views/TasteProfileView.spec.ts`, `e2e/taste.spec.ts`, `e2e/appearance.spec.ts` | `views/TasteProfileView.spec.ts` (Fehler und erneut laden), Live | `npm run check` | `composables/useTaste.spec.ts` (Stufen ab 0,66 / 0,2 / −0,66, Lücken der Jahrzehnte), `stores/taste.spec.ts` (Rechnung wie `TasteMath`) | `api/contract.spec.ts` (`fetchTasteProfile`), Live |
| Gruppen | `views/GroupsView.spec.ts`, `views/GroupDetailView.spec.ts`, `e2e/home.spec.ts` (gründen, Einladungslink), `e2e/appearance.spec.ts` | `views/GroupDetailView.spec.ts` („Nochmal versuchen“), `views/GroupsView.spec.ts` (**Fehler:** Ladefehler ohne „Nochmal versuchen“, `it.fails`), `stores/groups.spec.ts`, `e2e/stability.spec.ts` (langer Name), Live (zwei Personen) | `npm run check` | `stores/groups.spec.ts`, `views/GroupsView.spec.ts` (Code ohne Leerzeichen und Bindestriche, doppelter Beitritt `409`), `views/GroupDetailView.spec.ts` (letztes Mitglied) | `api/contract.spec.ts` (`group.*`), Live |
| Einstellungen (Design, Sprache DE/EN, Datum) | `views/SettingsView.spec.ts`, `components/ProfileMenu.spec.ts`, `e2e/home.spec.ts` (dunkel, Englisch), `e2e/appearance.spec.ts` (alle vier Kombinationen) | `stores/settings.spec.ts` (unbekannte Werte), Live | `npm run check`, `i18n/messages.spec.ts` (gleiche Schlüssel, keine leeren Texte, keine deutschen Reste im Englischen) | `stores/settings.spec.ts` (dunkel ohne Wahl, System folgt dem Gerät), `composables/useFormat.spec.ts` und `components/DateField.spec.ts` (TT.MM.JJJJ und DD/MM/YYYY) | entfällt: nur auf dem Gerät (`localStorage`), kein Endpunkt |
| Privatsphäre (Sitzungen, Konto löschen) | `views/PrivacyView.spec.ts`, `e2e/home.spec.ts` (Privatsphäre öffnen), `e2e/appearance.spec.ts` | `stores/auth.spec.ts` (Abmelden ohne Server), Live (überall abmelden, Konto löschen) | `npm run check` | `views/PrivacyView.spec.ts` (Löschen nur mit Passwort, Abbrechen) | `api/contract.spec.ts` (`deleteAccount`, `logout` mit `all`), Live |
| Verwaltung (Meilensteine, Cosmetics, Bilder) | `views/AdminView.spec.ts`, `e2e/admin.spec.ts`, `e2e/appearance.spec.ts` (Verwaltung in drei Formaten) | `stores/admin.spec.ts` (Token abgelehnt beendet die Sitzung, falsche Dateien), Live (Nutzer-Token bekommt `403`) | `npm run check` | `stores/admin.spec.ts` (Verschieben an den Rändern, Löschen nur ohne Teile und Erreichte) | `api/contract.spec.ts` (`admin.*`), `api/client.spec.ts` (Token der Verwaltung), Live |

## Abdeckung je Ordner

Stand nach `npm run check` (Vitest, v8). Mindestens 70 % sind Pflicht.

| Ordner | Anweisungen | Zweige | Funktionen | Zeilen |
|---|---|---|---|---|
| `src/api` | 98,2 % | 84,2 % | 100 % | 98,2 % |
| `src/components` | 89,0 % | 79,7 % | 80,3 % | 88,6 % |
| `src/composables` | 98,2 % | 90,7 % | 100 % | 98,1 % |
| `src/i18n` | 99,6 % | 82,2 % | 100 % | 99,6 % |
| `src/router` | 98,4 % | 96,2 % | 97,1 % | 98,4 % |
| `src/stores` | 97,1 % | 79,9 % | 97,0 % | 97,3 % |
| `src/views` | 94,4 % | 83,8 % | 93,2 % | 94,2 % |
| **Gesamt** | **94,3 %** | **82,6 %** | **92,3 %** | **94,2 %** |

Schwächste Dateien: `AdminMilestones.vue` (48 % Zeilen), `AdminCosmeticForm.vue` (68 %) und `useShare.ts` (67 %); sie sind über die Verwaltung im E2E- und Live-Test abgedeckt.

## Live-Test

LIVE_ERGEBNIS
