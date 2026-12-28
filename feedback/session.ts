import './storage'

import { issueRefreshToken } from '@/mocks/sessions'

/**
 * Startwerte der Vorschau. Eigenes Modul, weil Router, Sprache und Sitzung schon beim Import
 * lesen, was im Speicher steht.
 */

/**
 * Sitzung des Beispielkontos @ani aus den Mocks: Die Vorschau startet angemeldet. Das Token stellen
 * die Mocks selbst aus, weil sie wie das Backend nur Refresh-Tokens kennen, die sie vergeben haben.
 */
localStorage.setItem('moviesrus.refreshToken', issueRefreshToken(1))
/** Das Team prüft die deutschen Texte zuerst; umstellen geht in den App-Einstellungen */
localStorage.setItem('moviesrus.locale', 'de')
