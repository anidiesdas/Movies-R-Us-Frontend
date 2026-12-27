# Feedback-Modus

Vorschau der App mit Beispieldaten, in der man einzelne Elemente der Oberfläche markiert und Kommentare dazu schreibt. Sie läuft als Artifact auf claude.ai oder lokal mit `npm run feedback` (Port 5175). Der Code liegt unter `feedback/` und ist nicht Teil der App.

## Kommentieren

1. **Seite, Gerät und Design wählen:** oben in der Leiste. Am Desktop ist die Vorschau 1280 Pixel breit, als Handy 390.
2. **„Kommentieren“ einschalten** (oder Alt + K) und ein Element anklicken. Ein blauer Rahmen zeigt, was gemeint ist; „Größeren Bereich wählen“ nimmt das umgebende Element.
3. **Kommentar schreiben**, Art wählen (Ändern, Fehler, Idee, Gefällt mir) und speichern. An dem Element steht dann eine Nadel mit Nummer.
4. **Sammeln:** Gespeicherte Kommentare bleiben blau, bis man sie sendet. Man kann sie jederzeit löschen.
5. **„Alle an Claude senden“** schickt alle gesammelten Kommentare auf einmal in den Chat.

„Als JSON speichern“ lädt alle Kommentare als Datei herunter.

Ohne Kommentar-Modus lässt sich die App normal bedienen, z. B. um ein Menü zu öffnen und es danach zu kommentieren. Zu jedem Kommentar gehören Komponente, Datei, CSS-Pfad, Seite, Größe und Stile des Elements, damit man die Stelle im Code wiederfindet.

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
