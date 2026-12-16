// ESLint flat config. Architecture rules (feature boundaries) live here so they are
// enforced by CI rather than by convention. See docs/architecture.md §2.2.
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');
const boundaries = require('eslint-plugin-boundaries');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'node_modules/*', 'coverage/*']),
  expoConfig,
  prettierConfig,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/elements': [
        { type: 'route', pattern: 'src/app/**', partialMatch: false },
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'design-system', pattern: 'src/design-system/**', partialMatch: false },
        { type: 'core', pattern: 'src/core/**', partialMatch: false },
        { type: 'platform', pattern: 'src/platform/**', partialMatch: false },
        { type: 'shared', pattern: 'src/shared/**', partialMatch: false },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            // Routes are thin wiring: they may use everything below them.
            {
              from: { element: { type: 'route' } },
              allow: {
                to: {
                  element: {
                    type: ['route', 'feature', 'design-system', 'core', 'platform', 'shared'],
                  },
                },
              },
            },
            // Features use the layers below + other features.
            // TODO(Phase 1): once two features exist, add boundaries/entry-point so features
            // may only import each other through `index.ts`, and verify it with a probe.
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: {
                  element: { type: ['feature', 'design-system', 'core', 'platform', 'shared'] },
                },
              },
            },
            {
              from: { element: { type: 'design-system' } },
              allow: { to: { element: { type: ['design-system', 'shared'] } } },
            },
            {
              from: { element: { type: 'core' } },
              allow: { to: { element: { type: ['core', 'shared'] } } },
            },
            {
              from: { element: { type: 'platform' } },
              allow: { to: { element: { type: ['platform', 'core', 'shared'] } } },
            },
            {
              from: { element: { type: 'shared' } },
              allow: { to: { element: { type: ['shared'] } } },
            },
          ],
        },
      ],
    },
  },
]);
