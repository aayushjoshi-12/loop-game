import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'tmp', 'android', 'ios', 'src-tauri'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    // Core must stay pure and deterministic: no Phaser, no DOM, no clock, no randomness.
    files: ['src/core/**/*.ts'],
    languageOptions: { globals: {} },
    rules: {
      'no-restricted-imports': ['error', { patterns: ['phaser', '../render/*', '../scenes/*'] }],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'core must be deterministic' },
        { object: 'Date', property: 'now', message: 'core must not read the clock' },
        { object: 'performance', property: 'now', message: 'core must not read the clock' },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'setTimeout', 'setInterval'],
    },
  },
  prettier,
);
