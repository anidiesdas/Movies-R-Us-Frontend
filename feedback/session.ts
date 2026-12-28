import './storage'

/**
 * Startwerte der Vorschau. Eigenes Modul, weil Router, Sprache und Sitzung schon beim Import
 * lesen, was im Speicher steht.
 */

/** Sitzung des Beispielkontos @ani aus den Mocks: Die Vorschau startet angemeldet */
localStorage.setItem('moviesrus.refreshToken', 'mock-refresh-1')
/** Das Team prüft die deutschen Texte zuerst; umstellen geht in den App-Einstellungen */
localStorage.setItem('moviesrus.locale', 'de')
