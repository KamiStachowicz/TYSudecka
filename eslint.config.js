// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Funkcja na Vercel i skrypty pomocnicze działają w Node, nie w aplikacji.
    files: ['api/**', 'scripts/**'],
    languageOptions: { globals: globals.node },
  },
]);
