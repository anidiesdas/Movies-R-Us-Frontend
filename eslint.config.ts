import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginCheckFile from 'eslint-plugin-check-file'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'
import globals from 'globals'

/*
 * Namenskonventionen
 *   Dateien:      Vue-Komponenten PascalCase (FilmCard.vue), TS-Dateien camelCase (useAuthStore.ts)
 *   Ordner:       kebab-case (src/components/film-card)
 *   Code:         Variablen/Funktionen camelCase, Konstanten UPPER_CASE, Typen PascalCase
 *   Vue:          Props camelCase, Events camelCase in defineEmits, kebab-case im Template
 *
 * Farben
 *   Farbwerte stehen nur in src/styles/corporate-identity.css (Stylelint prüft CSS).
 *   ESLint verhindert Farbwerte in TS/Templates und Tailwind-Klassen, die an den Tokens vorbeigehen.
 */

const CI_HINT = 'Farben nur als Token aus src/styles/corporate-identity.css verwenden.'

// Ein Hex-Wert als ganzer String ('#fff', '#ffffff80') oder eine Farbfunktion irgendwo im String
// ('rgb(0 0 0)', '0 0 4px hsl(...)')
const COLOR_LITERAL = String.raw`/^\s*#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\s*$|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i`

const TAILWIND_COLOR_UTILITIES =
  'bg|text|border|border-[trblxyse]|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|shadow|accent|caret|divide|placeholder|inset-shadow|inset-ring'
const TAILWIND_DEFAULT_PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'

// Prettier formatiert, ESLint prüft nur Code-Qualität (skipFormatting schaltet Stilregeln ab).
export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,tsx,vue}'],
  },

  globalIgnores(['**/dist/**', '**/dev-dist/**', '**/coverage/**', '**/playwright-report/**']),

  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,

  {
    name: 'app/rules',
    languageOptions: {
      globals: { ...globals.browser },
    },
    rules: {
      'vue/multi-word-component-names': 'error',
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/define-macros-order': ['error', { order: ['defineProps', 'defineEmits'] }],
      'vue/require-typed-ref': 'error',
      'vue/no-unused-refs': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'vue/eqeqeq': ['error', 'always'],
    },
  },

  {
    name: 'app/naming-conventions',
    files: ['src/**/*.{ts,vue}'],
    plugins: { 'check-file': pluginCheckFile },
    rules: {
      // Dateien und Ordner
      'check-file/filename-naming-convention': [
        'error',
        { 'src/**/*.vue': 'PASCAL_CASE', 'src/**/*.ts': 'CAMEL_CASE' },
        { ignoreMiddleExtensions: true }, // filmCard.spec.ts, env.d.ts
      ],
      'check-file/folder-naming-convention': ['error', { 'src/**/': 'KEBAB_CASE' }],

      // Bezeichner im Code
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'default', format: ['camelCase'], leadingUnderscore: 'allow' },
        { selector: 'import', format: ['camelCase', 'PascalCase'] },
        { selector: 'variable', format: ['camelCase', 'UPPER_CASE'], leadingUnderscore: 'allow' },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'enumMember', format: ['PascalCase'] },
        // Schlüssel in Anführungszeichen (z. B. HTTP-Header 'Content-Type') sind frei
        {
          selector: ['objectLiteralProperty', 'typeProperty'],
          modifiers: ['requiresQuotes'],
          format: null,
        },
      ],

      // Vue-Komponenten, Props und Events
      'vue/component-name-in-template-casing': [
        'error',
        'PascalCase',
        { registeredComponentsOnly: false },
      ],
      'vue/component-definition-name-casing': ['error', 'PascalCase'],
      'vue/prop-name-casing': ['error', 'camelCase'],
      'vue/custom-event-name-casing': ['error', 'camelCase'],
      'vue/attribute-hyphenation': ['error', 'always'],
      'vue/v-on-event-hyphenation': ['error', 'always', { autofix: true }],

      // Farben: keine Werte in TS und Templates, keine Inline-Styles
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=${COLOR_LITERAL}]`, message: CI_HINT },
        { selector: `TemplateElement[value.raw=${COLOR_LITERAL}]`, message: CI_HINT },
      ],
      'vue/no-restricted-syntax': [
        'error',
        { selector: `Literal[value=${COLOR_LITERAL}]`, message: CI_HINT },
      ],
      'vue/no-static-inline-styles': 'error',
      'vue/no-restricted-class': [
        'error',
        // Tailwind-Standardfarben (bg-red-500, hover:text-white ...): nur CI-Farben wie bg-brand-primary
        `/^([a-z0-9-]+:)*-?(${TAILWIND_COLOR_UTILITIES})-(black|white|(${TAILWIND_DEFAULT_PALETTE})-\\d{2,3})(\\/\\d+)?$/`,
        // Beliebige Farbwerte (bg-[#fff], text-[rgb(...)]): nur Tokens wie bg-[var(--color-...)]
        '/\\[(#|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\(|color:)/',
      ],
    },
  },

  {
    name: 'app/node-config-files',
    files: ['*.config.{js,ts,mjs,cjs}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  skipFormatting,
)
