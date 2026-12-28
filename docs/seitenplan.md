# Seitenplan

Welche Seiten es gibt, wie sie zueinander liegen und über welche Knöpfe man sie erreicht. Der Plan steht als Code in `src/router/sitemap.ts`: Platzhalter-Seiten lesen dort ihre Links, und `src/router/__tests__/sitemap.spec.ts` prüft, dass jede Route von der Startseite aus erreichbar ist und jeder Link auf eine Route zeigt.

Noch nicht gebaute Seiten zeigen einen Platzhalter (`PagePlaceholder`) mit Titel, kurzer Beschreibung, dem Meilenstein, in dem sie fertig werden, einer Liste „Was hier entsteht“ und den Links „Weiter zu“. So lassen sich Wege und Knöpfe schon jetzt durchklicken.

## Überall erreichbar

- **Kopfzeile** (Desktop, Symbol und Text) bzw. schwebende **Tab-Leiste** unten (Handy, nur Symbole): Entdecken (`/`), Mein Profil (`/profile`), Gruppen (`/groups`). Ein Klick aufs Logo führt immer zur Startseite, auch auf der Anmeldeseite.
- **Profilmenü** am Avatar (Desktop oben rechts, Handy ganz rechts in der Tab-Leiste): Profil bearbeiten, Teilen, Design und Sprache (je eine kompakte Umschaltleiste), Abmelden.
- **Reiter in „Mein Profil“:** Unter dem festen Kopf (Avatar, `@nutzername`, Datum der Registrierung, Level, angepinnte Abzeichen) wechselt eine Reiterleiste den Inhalt: Filme, Statistik, Geschmack, Fortschritt und Abzeichen, Rückblick, Import und Export, Dies oder das, Tierlist. „Profil bearbeiten“ hat die Reiter Stammdaten, Privatsphäre und App-Einstellungen.
- **Alte Pfade** leiten weiter, mit Abfrage und Anker: `/list` → `/profile`, `/stats` → `/profile/stats`, `/taste` → `/profile/taste`, `/progress` → `/profile/progress`, `/recap/:period` → `/profile/recap/:period`, `/import` → `/profile/import`, `/this-or-that` → `/profile/this-or-that`, `/tier-list` → `/profile/tier-list`, `/settings` → `/profile/edit/app`, `/settings/privacy` → `/profile/edit/privacy`.

## Übersicht

```mermaid
flowchart LR
  subgraph start [Start]
    login[/login/] --> register[/register/]
    register -->|nach der Registrierung| onboarding[/onboarding/]
    onboarding -->|Schritt 1| avatar
    onboarding -->|Schritt 2a| import
    onboarding -->|Schritt 2b| swipe[/onboarding/swipe/]
  end

  subgraph discover [Entdecken]
    home[/ Startseite/] --> movie[/movie/:tmdbId/]
    home -->|Mehr entdecken| disc[/discover/]
    home --> trailers[/trailers/]
    home --> thisOrThat
    home --> scan[/scan/]
    disc --> trailers
  end

  subgraph mine [Mein Profil: fester Kopf, Reiter darunter]
    list[/profile/] --> movie
    list -->|Stift am Avatar| avatars[/avatars/]
    avatars -->|Avatar antippen oder +| avatar[/avatar/]
    list -->|Reiter| stats[/profile/stats/]
    list -->|Reiter| taste[/profile/taste/]
    taste --> home
    list -->|Reiter, Level| progress[/profile/progress/]
    list -->|Reiter| recap[/profile/recap/:period/]
    list -->|Reiter| import[/profile/import/]
    list -->|Reiter| thisOrThat[/profile/this-or-that/]
    list -->|Reiter| tierList[/profile/tier-list/]
    list -->|Profil bearbeiten| edit
  end

  subgraph groups [Gruppen]
    groupList[/groups/] --> group[/groups/:id/]
    group --> movie
    group -->|Großbild-Raum öffnen| screen[/screen/:code/]
    screen -->|QR-Code| join[/join/:code/]
  end

  subgraph menu [Profilmenü: Profil bearbeiten]
    edit[/profile/edit/] -->|Reiter| privacy[/profile/edit/privacy/]
    edit -->|Reiter| settings[/profile/edit/app/]
  end
```

## Seiten und ihre Wege

| Seite                                  | Pfad                                                              | Erreichbar über                                   | Führt zu                                               | Stand                                                                               |
| -------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Anmelden, Registrieren                 | `/login`, `/register`                                             | Kopfzeile (Gäste), Login-Guard                    | Startseite (Logo), Onboarding                          | fertig, Registrierung mit Vor- und Nachname und Geburtsdatum                        |
| Onboarding                             | `/onboarding`                                                     | automatisch nach der Registrierung                | Avatar, Import, Swipe, „Später erledigen“              | Platzhalter (M6)                                                                    |
| Onboarding-Swipe                       | `/onboarding/swipe`                                               | Onboarding Schritt 2                              | Onboarding                                             | Platzhalter (M6)                                                                    |
| Startseite                             | `/`                                                               | Logo, Tab „Entdecken“                             | Filmdetails, Entdecken, Trailer, Dies oder das, Scan   | fertig, Kacheln „Mehr entdecken“ als Gerüst                                         |
| Entdecken                              | `/discover`                                                       | Startseite                                        | Trailer, Dies oder das, Scan                           | Platzhalter (M6)                                                                    |
| Trailer-Feed                           | `/trailers`                                                       | Startseite, Entdecken                             | Entdecken                                              | Platzhalter (M7)                                                                    |
| Scan                                   | `/scan`                                                           | Startseite, Entdecken                             | Mein Profil                                            | Platzhalter (M6)                                                                    |
| Filmdetails                            | `/movie/:tmdbId`                                                  | Suche, Listen, Gruppenfilme                       | Mein Profil                                            | fertig                                                                              |
| Mein Profil, Reiter „Filme“            | `/profile`                                                        | Tab „Mein Profil“                                 | Avatar (Stift), alle Reiter, Profil bearbeiten         | fertig                                                                              |
| Reiter „Statistik“                     | `/profile/stats`                                                  | Mein Profil                                       | Rückblick, Fortschritt                                 | Platzhalter mit Filtern (M5, M9)                                                    |
| Reiter „Geschmack“                     | `/profile/taste`                                                  | Mein Profil                                       | Startseite (Suche nach Personen), Mein Profil          | fertig aus der Filmliste; Swipes M6                                                 |
| Reiter „Fortschritt und Abzeichen“     | `/profile/progress`                                               | Mein Profil (Reiter, Level, angepinnte Abzeichen) | Avatar                                                 | Level, XP, Spielfeld und Abzeichen (bis zu drei anpinnen) fertig                    |
| Reiter „Rückblick“                     | `/profile/recap`, `/profile/recap/2026-11`, `/profile/recap/2026` | Mein Profil, Statistik                            | Statistik                                              | Platzhalter (M9); ohne Zeitraum der letzte Monat                                    |
| Reiter „Import und Export“             | `/profile/import`                                                 | Mein Profil, Onboarding                           | Mein Profil                                            | Platzhalter (M4)                                                                    |
| Reiter „Dies oder das“                 | `/profile/this-or-that`                                           | Mein Profil, Startseite                           | Tierlist                                               | Platzhalter (M6)                                                                    |
| Reiter „Tierlist“                      | `/profile/tier-list`                                              | Mein Profil, Dies oder das                        | Dies oder das                                          | Platzhalter (M6)                                                                    |
| Meine Avatare                          | `/avatars`                                                        | Stift am Avatar in Mein Profil, Fortschritt       | Editor eines Avatars, neuer Avatar („+“)               | fertig: höchstens 20, der aktive ist das Profilbild                                 |
| Avatar ändern                          | `/avatar`                                                         | Meine Avatare (`?id=`, `?new`), Onboarding        | Alle Avatare, zurück zum Onboarding                    | fertig                                                                              |
| Profil bearbeiten, Reiter „Stammdaten“ | `/profile/edit`                                                   | Profilmenü, Knopf in Mein Profil                  | Privatsphäre, App-Einstellungen, zurück zu Mein Profil | fertig: E-Mail (nur lesen), Name, Geburtsdatum, Nutzername, Land, Dienste, Passwort |
| Reiter „Privatsphäre“                  | `/profile/edit/privacy`                                           | Profil bearbeiten                                 | –                                                      | fertig                                                                              |
| Reiter „App-Einstellungen“             | `/profile/edit/app`                                               | Profil bearbeiten                                 | –                                                      | fertig                                                                              |
| Gruppen                                | `/groups`, `/groups/:id`                                          | Tab „Gruppen“                                     | Filmdetails, Großbild-Raum                             | fertig, Karte „Bald in eurer Gruppe“ als Gerüst                                     |
| Großbild-Raum                          | `/screen/:code`                                                   | Gruppe                                            | Fernbedienung (QR-Code), Gruppen                       | Platzhalter (M7, M8)                                                                |
| Fernbedienung                          | `/join/:code`                                                     | QR-Code, Link mit Code (auch Gäste)               | Startseite                                             | Platzhalter (M7, M8)                                                                |
