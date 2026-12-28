/** Texte des Feedback-Modus. Er ist ein Werkzeug für das Team und deshalb nur deutsch. */
export const texts = {
  title: 'Feedback-Modus',
  page: 'Seite',
  device: 'Gerät',
  theme: { light: 'Hell', dark: 'Dunkel' },
  themeLabel: 'Design',
  pick: 'Kommentieren',
  picking: 'Element anklicken …',
  pickHint: 'Alt + K schaltet um, Escape beendet',
  preview: 'Vorschau der App',
  comments: 'Kommentare',
  empty:
    'Noch keine Kommentare. Schalte „Kommentieren“ ein und klicke in der Vorschau auf das, was dir auffällt.',
  emptyFilter: 'Hier ist gerade kein Kommentar.',
  filters: { page: 'Diese Seite', open: 'Offen', done: 'Erledigt' },
  filterLabel: 'Kommentare filtern',
  kinds: { change: 'Ändern', bug: 'Fehler', idea: 'Idee', praise: 'Gefällt mir' },
  kindLabel: 'Art',
  textLabel: 'Dein Kommentar',
  placeholder: 'Was soll hier anders sein?',
  widen: 'Größeren Bereich wählen',
  save: 'Speichern',
  cancel: 'Abbrechen',
  done: 'Erledigt',
  reopen: 'Wieder öffnen',
  remove: 'Löschen',
  removeSure: 'Wirklich löschen?',
  lights: {
    red: 'Noch nicht berücksichtigt oder braucht deine Bestätigung im Chat',
    yellow: 'Notiert: im Backlog oder in Arbeit',
    green: 'Umgesetzt',
  },
  collected: 'Gesammelt, noch nicht gesendet',
  send: (count: number) => `Alle an Claude senden (${String(count)})`,
  sending: 'Wird gesendet …',
  sendDone: 'Gesendet. Claude meldet sich im Chat.',
  sendFailed:
    'Claude ist gerade nicht direkt erreichbar. Deine Kommentare sind gespeichert: Schreib im Chat „Feedback lesen“.',
  exportJson: 'Als JSON speichern',
  exported: 'Als JSON gespeichert.',
  exportCopied: 'Speichern geht hier nicht, das JSON liegt in der Zwischenablage.',
  exportFailed: 'Das JSON wurde nicht gespeichert.',
  build: (commit: string, date: string) => `Stand: main ${commit} vom ${date}`,
  update: 'Seite aktualisieren',
  updateTitle: 'Seite aktualisieren?',
  updateQuestion: (count: number) =>
    count === 1
      ? 'Es gibt noch einen offenen Kommentar. Soll er in die neue Fassung mitkommen?'
      : `Es gibt noch ${String(count)} offene Kommentare. Sollen sie in die neue Fassung mitkommen?`,
  updateHint:
    'Verwerfen löscht alle offenen Kommentare endgültig, auch die von anderen. Erledigte bleiben.',
  updateKeep: 'Mitnehmen',
  updateDiscard: 'Verwerfen',
  updateDone:
    'Claude hat den Auftrag bekommen. Sobald die neue Fassung da ist, lädt sich diese Seite neu.',
  updateFailed:
    'Claude ist gerade nicht direkt erreichbar. Es wurde nichts geändert: Schreib im Chat „Feedback-Seite aktualisieren“.',
  discardFailed: 'Der Auftrag ist raus, aber nicht alle Kommentare ließen sich löschen.',
  updateMessage: (commit: string, comments: string) =>
    `Bitte den Feedback-Modus aus dem aktuellen main neu bauen und unter demselben Link aktualisieren (jetziger Stand: main ${commit}). Offene Kommentare: ${comments}.`,
  updateNone: 'keine',
  updateKept: (count: number) => `${String(count)}, bleiben erhalten`,
  updateDiscarded: (count: number) => `${String(count)}, werden verworfen`,
  jump: 'Zum Element springen',
  missing:
    'Das Element ist hier gerade nicht zu sehen. Vielleicht muss erst ein Menü offen sein, oder es hat sich geändert.',
  previewLoading: 'Vorschau wird geladen …',
  previewFailed: 'Die Vorschau konnte nicht geladen werden. Bitte lade die Seite neu.',
  loading: 'Kommentare werden geladen …',
  shared: 'Gespeichert und für alle sichtbar, mit denen diese Seite geteilt ist.',
  readOnly:
    'Du kannst mitlesen, aber nicht kommentieren. Bitte die Person, die geteilt hat, um das Recht „Bearbeiten“.',
  you: 'Du',
  someone: 'Jemand',
  nameLabel: 'Dein Name (steht bei deinen Kommentaren)',
  localOnly: 'Ohne Verbindung zu Claude: Kommentare bleiben nur in diesem Browser.',
  loadFailed: 'Die gespeicherten Kommentare sind gerade nicht erreichbar.',
  saveFailed:
    'Speichern hat nicht geklappt. Versuch es nochmal; bleibt es dabei, fehlt dir vielleicht das Recht „Bearbeiten“.',
  message: (count: number) =>
    `${String(count)} neue Kommentare aus dem Feedback-Modus (Sammlung „feedback“):`,
} as const

/** Seiten für die Auswahl; die Vorschau hat keine Adresszeile */
export const PAGES: { route: string; name: string }[] = [
  { route: '/', name: 'Startseite' },
  { route: '/movie/157336', name: 'Filmdetails' },
  { route: '/list', name: 'Meine Filme' },
  { route: '/groups', name: 'Gruppen' },
  { route: '/groups/3', name: 'Eine Gruppe' },
  { route: '/progress', name: 'Fortschritt und Abzeichen' },
  { route: '/avatar', name: 'Avatar' },
  { route: '/profile', name: 'Profil' },
  { route: '/settings', name: 'App-Einstellungen' },
  { route: '/settings/privacy', name: 'Privatsphäre' },
  { route: '/onboarding', name: 'Onboarding' },
  { route: '/discover', name: 'Entdecken (geplant)' },
  { route: '/stats', name: 'Statistiken (geplant)' },
  { route: '/admin/login', name: 'Verwaltung' },
]
