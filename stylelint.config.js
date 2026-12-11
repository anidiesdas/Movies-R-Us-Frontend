/**
 * Stylelint für Movies "R" Us
 *
 * Farbregeln:
 * - Farbwerte stehen nur in src/styles/corporate-identity.css, und zwar als rgb() in moderner Schreibweise.
 * - Überall sonst werden Farben nur über Tokens referenziert: var(--color-...).
 *   Hex-Werte, Farbnamen (red, white ...) und Farbfunktionen (rgb, hsl ...) sind dort verboten.
 * - var(--color-...) muss auf ein Token verweisen, das in der CI-Datei existiert.
 *
 * Namensregeln:
 * - Klassen: BEM mit camelCase, z. B. filmCard, filmCard__posterImage, filmCard--isHighlighted
 * - IDs und Keyframes: camelCase, z. B. mainHeader, fadeIn
 * - Custom Properties: kebab-case, z. B. --color-brand-primary (Tailwind leitet daraus Klassen ab)
 */

const CORPORATE_IDENTITY = 'src/styles/corporate-identity.css'

const KEBAB_CASE = '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'
const CAMEL_CASE = '^[a-z][a-zA-Z0-9]*$'
// block, block__element, block--modifier, block__element--modifier; jeder Teil camelCase
const CAMEL_CASE_BEM = '^[a-z][a-zA-Z0-9]*(__[a-z][a-zA-Z0-9]*)?(--[a-z][a-zA-Z0-9]*)?$'

const COLOR_FUNCTIONS = [
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
]

/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard', 'stylelint-config-recommended-vue'],
  plugins: ['stylelint-value-no-unknown-custom-properties'],
  ignoreFiles: ['dist/**', 'dev-dist/**', 'coverage/**', 'node_modules/**'],
  rules: {
    // Tailwind-Direktiven (v3 und v4) erlauben
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'tailwind',
          'apply',
          'layer',
          'config',
          'theme',
          'source',
          'utility',
          'variant',
          'custom-variant',
          'plugin',
          'reference',
        ],
      },
    ],
    'at-rule-no-deprecated': [true, { ignoreAtRules: ['apply'] }],
    'function-no-unknown': [true, { ignoreFunctions: ['theme', '--alpha', '--spacing'] }],
    'import-notation': 'string',

    // --- Farben: nur Tokens ---
    'color-no-hex': [
      true,
      { message: 'Keine Hex-Farben. Nutze ein Token, z. B. var(--color-brand-primary).' },
    ],
    'color-named': [
      'never',
      { message: 'Keine Farbnamen. Nutze ein Token, z. B. var(--color-text).' },
    ],
    'function-disallowed-list': [
      COLOR_FUNCTIONS,
      {
        message: (fn) =>
          `Farbfunktion "${fn}" ist nur in ${CORPORATE_IDENTITY} erlaubt. Nutze hier ein Token: var(--color-...).`,
      },
    ],
    'csstools/value-no-unknown-custom-properties': [true, { importFrom: [CORPORATE_IDENTITY] }],

    // --- Namenskonventionen ---
    'selector-class-pattern': [
      CAMEL_CASE_BEM,
      {
        message: (name) =>
          `Klasse "${name}" muss BEM mit camelCase sein (z. B. filmCard, filmCard__posterImage, filmCard--isHighlighted).`,
      },
    ],
    'selector-id-pattern': [
      CAMEL_CASE,
      { message: (name) => `ID "${name}" muss camelCase sein (z. B. mainHeader).` },
    ],
    'keyframes-name-pattern': [
      CAMEL_CASE,
      { message: (name) => `Keyframes "${name}" müssen camelCase sein (z. B. fadeIn).` },
    ],
    'custom-property-pattern': [
      KEBAB_CASE,
      { message: (name) => `Custom Property "${name}" muss kebab-case sein.` },
    ],
    // Neue Farb-Tokens dürfen nur in der CI-Datei entstehen
    'property-disallowed-list': [
      ['/^--color-/'],
      { message: (prop) => `Farb-Token "${prop}" gehört nach ${CORPORATE_IDENTITY}.` },
    ],
  },
  overrides: [
    {
      files: [CORPORATE_IDENTITY],
      rules: {
        // Hier und nur hier: Farbwerte, ausschließlich als rgb()
        'function-disallowed-list': [
          COLOR_FUNCTIONS.filter((fn) => fn !== 'rgb'),
          {
            message: (fn) =>
              `"${fn}" ist nicht erlaubt. Farben werden einheitlich als rgb() angegeben.`,
          },
        ],
        'color-function-notation': 'modern',
        'alpha-value-notation': 'percentage',
        'property-disallowed-list': null,
        'custom-property-pattern': [
          '^[a-z][a-z0-9]*(-[a-z0-9]+)*(-\\*)?$',
          { message: (name) => `Token "${name}" muss kebab-case sein.` },
        ],
        // Jedes Farb-Token bekommt einen rgb()-Wert (initial nur zum Zurücksetzen der Tailwind-Palette)
        'declaration-property-value-allowed-list': [
          { '/^--color-/': ['/^rgb\\(/', 'initial'] },
          { message: (prop) => `Token "${prop}" braucht einen rgb()-Wert, z. B. rgb(229 9 20).` },
        ],
      },
    },
  ],
}
