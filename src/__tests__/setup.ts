import { beforeEach } from 'vitest'

import { setLocale } from '@/i18n'

// Tests prüfen die deutschen Texte, egal welche Sprache jsdom meldet; englische Tests stellen um
beforeEach(() => {
  setLocale('de')
})
