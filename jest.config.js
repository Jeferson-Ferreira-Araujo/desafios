const expoPreset = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  ...expoPreset,
  setupFilesAfterEnv: [...(expoPreset.setupFilesAfterEnv ?? []), '<rootDir>/jest/setup.ts'],
  moduleNameMapper: {
    ...expoPreset.moduleNameMapper,
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // extend the preset's ignore list so a few extra ESM packages still get transformed
  transformIgnorePatterns: (expoPreset.transformIgnorePatterns ?? []).map((p) =>
    typeof p === 'string' && p.includes('(?!(')
      ? p.replace('(?!(', '(?!(@supabase/.*|zustand|')
      : p,
  ),
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/data/database.types.ts',
    '!src/dev/**',
    '!src/test-utils/**',
  ],
  coverageThreshold: {
    // Guard the domain logic that must not regress. Raise as coverage grows.
    './src/lib/': { statements: 80, branches: 70, functions: 80, lines: 80 },
  },
};
