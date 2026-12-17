import type { UserConfig } from '@commitlint/types'

// Standardpaket Conventional Commits, Texte auf Deutsch (KONVENTIONEN.md, Abschnitt 9)
const config: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Deutsche Beschreibungen beginnen oft mit einem Großbuchstaben
    'subject-case': [0],
    'body-max-line-length': [2, 'always', 100],
  },
}

export default config
