# Feedback-Modus

Vorschau der App mit Beispieldaten, in der man einzelne Elemente der Oberfläche markiert und Kommentare dazu schreibt. Sie läuft als Artifact auf claude.ai oder lokal mit `npm run feedback` (Port 5175). Der Code liegt unter `feedback/` und ist nicht Teil der App.

Die Vorschau zeigt eine volle App wie nach Monaten im Betrieb: 40 gesehene Filme mit Bewertungen, 15 auf der Watchlist, je 20 Filme in den Reihen der Startseite, fünf Gruppen, einen Avatar mit Outfits und alle Meilensteine aus dem Google Sheet. Diese Vorführdaten liegen in `src/mocks/demo/`; `npm run dev` mit `VITE_USE_MOCKS=true` nutzt sie auch. Poster und Fotos sind gezeichnet, Zahlen und Termine erfunden. Tests laufen weiter mit den wenigen festen Daten aus `src/mocks/data.ts`.

## Kommentieren

1. **Seite, Gerät und Design wählen:** oben in der Leiste. Die Formate sind fest, siehe „Geräte“.
2. **„Kommentieren“ einschalten** (oder Alt + K) und ein Element anklicken. Ein blauer Rahmen zeigt, was gemeint ist; „Größeren Bereich wählen“ nimmt das umgebende Element.
3. **Kommentar schreiben**, Art wählen (Ändern, Fehler, Idee, Gefällt mir) und speichern. An dem Element steht dann eine Nadel mit Nummer.
4. **Sammeln:** Gespeicherte Kommentare bleiben blau, bis man sie sendet. Man kann sie jederzeit löschen.
5. **„Alle an Claude senden“** schickt alle gesammelten Kommentare auf einmal in den Chat.

„Als JSON speichern“ lädt alle Kommentare als Datei herunter.

Ohne Kommentar-Modus lässt sich die App normal bedienen, z. B. um ein Menü zu öffnen und es danach zu kommentieren. Zu jedem Kommentar gehören Komponente, Datei, CSS-Pfad, Seite, Größe und Stile des Elements, damit man die Stelle im Code wiederfindet.

## Geräte

| Gerät       | Format in CSS-Pixeln                  |
| ----------- | ------------------------------------- |
| Monitor 24″ | 1920 × 1080                           |
| Monitor 28″ | 2560 × 1440 (4K bei 150 % Skalierung) |
| Fernseher   | 1920 × 1080                           |
| iPhone      | 402 × 874                             |

Das Format bleibt gleich, egal wie groß das Browserfenster ist. Passt es nicht hinein, wird nur die Darstellung verkleinert. Monitor 24″ und Fernseher haben dieselben Pixel; getrennt wählbar sind sie, damit am Kommentar steht, was gemeint ist. Weitere Formate kommen in `feedback/devices.ts` dazu.

## Zum Element springen

Ein Klick auf einen Kommentar öffnet seine Seite in der Ansicht, in der er geschrieben wurde (Gerät, hell oder dunkel), scrollt zum Element und umrahmt es. Ist es nicht zu sehen, sagt das die Leiste unten.

## Neue Fassung holen

Die Seite ist eine Momentaufnahme; unten steht, aus welchem Stand von `main` sie gebaut ist. „Seite aktualisieren“ schickt Claude den Auftrag, sie aus dem aktuellen `main` neu zu bauen. Selbst kann sie das nicht, weil sie weder GitHub erreicht noch bauen kann. Der Link bleibt gleich, und offene Seiten laden sich neu, sobald die neue Fassung da ist.

Gibt es offene Kommentare, fragt die Seite vorher: „Mitnehmen“ lässt sie stehen, „Verwerfen“ löscht alle offenen, auch die von anderen. Gelöscht wird erst, wenn der Auftrag angekommen ist. Den Knopf sieht nur, wer an Claude senden darf.

## Ampel

Claude antwortet nur mit einer Farbe, an der Nadel und in der Liste:

| Farbe | Bedeutung                                                                                      |
| ----- | ---------------------------------------------------------------------------------------------- |
| Blau  | gesammelt, noch nicht gesendet                                                                 |
| Rot   | noch nicht berücksichtigt, oder eine große Änderung, die erst eine Bestätigung im Chat braucht |
| Gelb  | notiert, im Backlog oder in Arbeit                                                             |
| Grün  | umgesetzt                                                                                      |

Nach dem Senden steht jeder Kommentar zuerst auf Rot. „Erledigt“ setzt das Team selbst, wenn es die Änderung geprüft hat; die Nadel verschwindet dann. Technisch setzt Claude das Feld `light` (`red`, `yellow`, `green`) in der Sammlung `feedback`.

## Teilen

Die Seite gehört der Person, die sie veröffentlicht hat, und ist zuerst privat. Geteilt wird sie dort im Menü „Teilen“:

| Person                                   | Nötiges Recht                 | Kann                |
| ---------------------------------------- | ----------------------------- | ------------------- |
| in derselben Organisation                | „Mitwirken“ oder „Bearbeiten“ | lesen, kommentieren |
| außerhalb, per E-Mail eingeladen         | „Bearbeiten“                  | lesen, kommentieren |
| mit öffentlichem Link oder nur Leserecht | –                             | nur lesen           |

Die Bezeichnungen im Menü können abweichen. Wer kommentiert, braucht ein Konto bei claude.ai. „Alle an Claude senden“ sehen nur Personen, denen claude.ai das erlaubt; Kommentare aller anderen gehen beim nächsten Senden mit.

## Veröffentlichen

`npm run feedback:build` baut nach `dist-feedback/`. Claude veröffentlicht den Ordner als Artifact und deklariert `db` (Kommentare), `user` mit `profile` (Namen), `comments` (Senden) und `downloads` (JSON). Eine neue Fassung ersetzt nur die Dateien, die Kommentare bleiben. Gespeichert wird die ID der Person, nicht ihr Name.

Die Vorschau läuft in einem abgeschotteten Rahmen, der auf claude.ai keine Dateien laden darf. Die Hülle lädt sie und reicht sie hinein; `npm run feedback` setzt dieselbe Sperre, damit Fehler schon im Test auffallen.

Lokal gibt es keine gemeinsame Datenbank: Kommentare bleiben im Browser und lassen sich als JSON speichern.
