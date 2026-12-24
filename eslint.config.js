// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*', '.bundle-check/*', '.expo/*', 'node_modules/*', 'supabase/functions/*'],
  },
  {
    files: ['**/*.test.ts', '**/*.test.tsx', 'jest/**/*.ts', 'src/test-utils/**/*.ts'],
    languageOptions: {
      globals: { jest: 'readonly', describe: 'readonly', it: 'readonly', expect: 'readonly', beforeEach: 'readonly', afterEach: 'readonly', beforeAll: 'readonly', afterAll: 'readonly' },
    },
  },
]);
