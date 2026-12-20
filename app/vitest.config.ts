import { defineConfig } from 'vitest/config';

// Unit tests for the pure parts (manual rules, clearances, wiring, state, dictionaries).
// The 3D scene is covered by the headless check (tools/check.mjs).
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/rules/**', 'src/config/state.ts'],
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage',
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
});
