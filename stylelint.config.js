/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard', 'stylelint-config-recommended-vue'],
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
    // Vue-Komponenten verwenden PascalCase-/BEM-artige Klassen nicht zwingend kebab-case
    'selector-class-pattern': null,
  },
}
