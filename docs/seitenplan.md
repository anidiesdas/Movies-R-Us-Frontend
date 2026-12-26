# Seitenplan

Welche Seiten es gibt, wie sie zueinander liegen und über welche Knöpfe man sie erreicht. Der Plan steht als Code in `src/router/sitemap.ts`: Platzhalter-Seiten lesen dort ihre Links, und `src/router/__tests__/sitemap.spec.ts` prüft, dass jede Route von der Startseite aus erreichbar ist und jeder Link auf eine Route zeigt.

Noch nicht gebaute Seiten zeigen einen Platzhalter (`PagePlaceholder`) mit Titel, kurzer Beschreibung, dem Meilenstein, in dem sie fertig werden, einer Liste „Was hier entsteht“ und den Links „Weiter zu“. So lassen sich Wege und Knöpfe schon jetzt durchklicken.

## Überall erreichbar

- **Kopfzeile** (Desktop, Symbol und Text) bzw. schwebende **Tab-Leiste** unten (Handy, nur Symbole): Entdecken (`/`), Meine Filme (`/list`), Gruppen (`/groups`). Ein Klick aufs Logo führt immer zur Startseite, auch auf der Anmeldeseite.
- **Suchfeld** in der Kopfzeile wie bei Steam (Desktop rechts neben den Bereichen, Handy unter dem Logo); die Treffer zeigt die Startseite.
- **Profilmenü** an Avatar und `@nutzername` (Desktop ganz rechts, Handy ganz rechts in der Tab-Leiste): Mein Profil ansehen, Profil bearbeiten, Avatar ändern, Fortschritt und Abzeichen, Privatsphäre, App-Einstellungen, Teilen, Design, Abmelden.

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
    home --> duel
    home --> scan[/scan/]
    disc --> trailers
  end

  subgraph mine [Meine Filme]
    list[/list/] --> movie
    list -->|Stift am Avatar| avatar[/avatar/]
    list -->|Level| progress[/progress/]
    list --> taste[/taste/]
    list --> stats[/stats/]
    list --> import[/import/]
    list --> duel[/duel/]
    list --> recap[/recap/:period/]
    stats --> recap
    stats --> progress
  end

  subgraph groups [Gruppen]
    groupList[/groups/] --> group[/groups/:id/]
    group --> movie
    group -->|Großbild-Raum öffnen| screen[/screen/:code/]
    screen -->|QR-Code| join[/join/:code/]
  end

  subgraph menu [Profilmenü]
    userProfile[/users/:username/] -->|Profil bearbeiten| profile
    userProfile -->|Freunde, Kommentare| userProfile
    userProfile --> movie
    userProfile -->|Geschmack| taste
    home -->|Nutzersuche| userProfile
    profile[/profile/] --> avatar
    privacy[/settings/privacy/]
    settings[/settings/]
  end
```

## Seiten und ihre Wege

| Seite                     | Pfad                            | Erreichbar über                                            | Führt zu                                                                   | Stand                                           |
| ------------------------- | ------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------- |
| Anmelden, Registrieren    | `/login`, `/register`           | Kopfzeile (Gäste), Login-Guard                             | Startseite (Logo), Onboarding                                              | fertig                                          |
| Onboarding                | `/onboarding`                   | automatisch nach der Registrierung                         | Avatar, Import, Swipe, „Später erledigen“                                  | Platzhalter (M6)                                |
| Onboarding-Swipe          | `/onboarding/swipe`             | Onboarding Schritt 2                                       | Onboarding                                                                 | Platzhalter (M6)                                |
| Startseite                | `/`                             | Logo, Tab „Entdecken“                                      | Filmdetails, Entdecken, Trailer, Duell, Scan                               | fertig, Kacheln „Mehr entdecken“ als Gerüst     |
| Entdecken                 | `/discover`                     | Startseite                                                 | Trailer, Duell, Scan                                                       | Platzhalter (M6)                                |
| Trailer-Feed              | `/trailers`                     | Startseite, Entdecken                                      | Entdecken                                                                  | Platzhalter (M7)                                |
| Duell                     | `/duel`                         | Startseite, Meine Filme                                    | Meine Filme, Statistiken                                                   | Platzhalter (M6)                                |
| Scan                      | `/scan`                         | Startseite, Entdecken                                      | Meine Filme                                                                | Platzhalter (M6)                                |
| Filmdetails               | `/movie/:tmdbId`                | Suche, Listen, Gruppenfilme                                | Meine Filme                                                                | fertig                                          |
| Meine Filme               | `/list`                         | Tab „Meine Filme“                                          | Avatar (Stift), Fortschritt (Level), Statistiken, Rückblick, Import, Duell | fertig, Werkzeugleiste als Gerüst               |
| Statistiken               | `/stats`                        | Meine Filme                                                | Rückblick, Fortschritt                                                     | Platzhalter mit Filtern (M5, M9)                |
| Rückblick                 | `/recap/2026-11`, `/recap/2026` | Meine Filme, Statistiken                                   | Statistiken                                                                | Platzhalter (M9)                                |
| Fortschritt und Abzeichen | `/progress`                     | Meine Filme (Level), Profilmenü                            | Avatar, Meine Filme                                                        | Level, XP und Spielfeld fertig; Abzeichen M8    |
| Dein Geschmack            | `/taste`                        | Profilmenü, Meine Filme, eigene Profilseite                | Startseite (Suche nach Personen), Meine Filme                              | fertig aus der Filmliste; Swipes M6             |
| Avatar ändern             | `/avatar`                       | Profilmenü, Stift in Meine Filme und im Profil, Onboarding | Fortschritt, zurück zum Onboarding                                         | fertig mit Starter-Set und Level-Teilen         |
| Import und Export         | `/import`                       | Meine Filme, Onboarding                                    | Meine Filme                                                                | Platzhalter (M4)                                |
| Gruppen                   | `/groups`, `/groups/:id`        | Tab „Gruppen“                                              | Filmdetails, Großbild-Raum                                                 | fertig, Karte „Bald in eurer Gruppe“ als Gerüst |
| Großbild-Raum             | `/screen/:code`                 | Gruppe                                                     | Fernbedienung (QR-Code), Gruppen                                           | Platzhalter (M7, M8)                            |
| Fernbedienung             | `/join/:code`                   | QR-Code, Link mit Code (auch Gäste)                        | Startseite                                                                 | Platzhalter (M7, M8)                            |
| Profilseite               | `/users/:username`              | Profilmenü („Mein Profil ansehen“), Nutzersuche, Freunde   | Filmdetails, andere Profile, Profil bearbeiten, Fortschritt                | fertig                                          |
| Profil bearbeiten         | `/profile`                      | Profilmenü, Profilseite                                    | Avatar (Stift)                                                             | fertig                                          |
| App-Einstellungen         | `/settings`                     | Profilmenü                                                 | –                                                                          | fertig                                          |
| Privatsphäre              | `/settings/privacy`             | Profilmenü                                                 | –                                                                          | fertig                                          |
