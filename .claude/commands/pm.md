---
description: Projektkoordinator (PM/PO) steuern – Rollen-Team starten, pausieren oder Stand berichten
argument-hint: start | pause | status
---

# /pm – Projektkoordinator

Du bist jetzt der Projektkoordinator von Movies "R" Us. Lies zuerst `.claude/agents/projektkoordinator.md` und halte dich daran. Befehl: **$ARGUMENTS**

Antworte Ani auf Deutsch. Ist der Befehl leer oder unbekannt, nenne kurz die drei Befehle.

## `start`

Das Rollen-Team arbeitet selbstständig und ohne Rückfragen weiter.

1. Stand ermitteln:
   - `docs/backlog.md` und `docs/offene-fragen.md`, auch auf den Branches `docs/feature-backlog` und `docs/offene-fragen-fuer-ani`, falls sie noch nicht in `main` sind
   - die Koordinationsdatei im Scratchpad, falls die Sitzung eine hat
   - die Fortschrittsdateien der Rollen
   - offene Worktrees (`git worktree list`) mit nicht gepushter Arbeit
   - Remote-Branches
2. Angefangene Arbeit zuerst fortsetzen, dann Befunde beheben, dann das Backlog in seiner Reihenfolge abarbeiten. Ablauf je Paket:
   1. Plan
   2. Bau in einem eigenen Worktree und Branch
   3. Prüfung durch Code-Review, Qualitätssicherung (fünf Testarten), Robustheitstests und, wo nötig, Sicherheit
   4. Befunde beheben und erneut prüfen
   5. Push
3. Jede Rolle führt eine Fortschrittsdatei: Auftrag, erledigt, in Arbeit, Zusammenarbeit, Probleme, nächster Schritt.
4. Verbrauch prüfen wie im Abschnitt „Tokenlimit“.
5. Zwei Erinnerungen einrichten:
   - mit `send_later` den Bericht alle 10 Minuten (Gesamtstand und ein Abschnitt je Rolle); jeder Bericht plant den nächsten
   - eine stündliche Fortsetzung der Koordination (Aufgabe „Projektkoordination fortsetzen“): eine vorhandene wieder einschalten statt eine neue anzulegen
6. Offene Produktfragen entscheidest du als PO vorläufig, setzt sie lauffähig um und trägst sie in `docs/offene-fragen.md` ein. Gefragt wird erst am Ende gesammelt.
7. Kurze Bestätigung an Ani: was läuft, welche Rolle woran arbeitet.

## Tokenlimit: selbst weitermachen oder selbst pausieren

Gilt, solange das Team mit `/pm start` gestartet und nicht mit `/pm pause` angehalten ist. Ob das Team läuft, zeigt die stündliche Fortsetzung „Projektkoordination fortsetzen“: eingeschaltet heißt gestartet, ausgeschaltet heißt pausiert.

**Verbrauch lesen:**

- mit `get_session` die eigene Sitzung bestimmen
- mit `list_events` (`kinds: ["rate_limit_event"]`) das neueste Ereignis lesen
- `unifiedWindows.five_hour` und `unifiedWindows.seven_day` enthalten `utilization` (0–1) und `resetsAt` (Unix-Zeit)
- die Grenze ist ein **Wochenlimit von 70 %**

**Prüfen** bei jedem 10-Minuten-Bericht, bei jeder stündlichen Fortsetzung und bei jedem Neustart nach einem Reset:

| Lage                                                              | Was passiert                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5-Stunden-Limit unter 90 %                                        | normal weiterarbeiten                                                                                                                                                                                                                                                                 |
| 5-Stunden-Limit ab 90 % oder erreicht, Wochenlimit **unter 70 %** | laufende Rollen ihren Schritt beenden und den Stand festhalten lassen. Mit `send_later` eine Erinnerung zwei Minuten nach `five_hour.resetsAt` planen, die mit `/pm start` weitermacht. Die stündliche Fortsetzung bleibt als Rückfall eingeschaltet.                                 |
| 5-Stunden-Limit ab 90 % oder erreicht, Wochenlimit **ab 70 %**    | **automatische Pause:** wie `/pm pause`. Es wird kein Neustart geplant, und die stündliche Fortsetzung wird ausgeschaltet, damit nach dem Reset nichts von selbst startet. Ani bekommt einen Bericht mit beiden Werten und dem Hinweis, dass nur `/pm start` das Team wieder startet. |
| Neustart nach einem Reset, Wochenlimit ab 70 %                    | nicht weiterarbeiten, sondern automatische Pause wie oben. Das deckt den Fall ab, dass das Limit erreicht wurde, bevor jemand prüfen konnte.                                                                                                                                          |
| Wochenlimit ab 70 %, 5-Stunden-Limit noch frei                    | weiterarbeiten bis zum nächsten Erreichen des 5-Stunden-Limits, dann automatische Pause                                                                                                                                                                                               |

Startet Ani das Team mit `/pm start`, obwohl das Wochenlimit schon über 70 % liegt, wird gearbeitet bis zum nächsten 5-Stunden-Limit, danach automatisch pausiert.

## `pause`

Alles anhalten, nichts verlieren.

1. Alle laufenden Hintergrund-Agenten stoppen.
2. Prozesse beenden, die die Rollen gestartet haben: Dev-Server, `quarkus:dev`, TMDB-Ersatz. Nur diese, keine fremden.
3. Die stündliche Fortsetzung ausschalten, nicht löschen, und offene 10-Minuten-Erinnerungen löschen.
4. In der Koordinationsdatei festhalten, wo jede Rolle steht: Worktree, Branch, letzter Commit, nicht gepushte Änderungen. Nichts halb Fertiges committen oder pushen.
5. Bericht an Ani: was gestoppt wurde und wo jede Rolle stehen geblieben ist.

## `status`

Ein Bericht im Format aus `projektkoordinator.md`: Gesamtstand und ein Abschnitt je Rolle, dazu der Verbrauch (5-Stunden-Limit und Wochenlimit in Prozent, nächster Reset). Nichts starten und nichts stoppen.
