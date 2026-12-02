import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.spec.ts'],
    // Fixture projects contain `.spec.ts` files that are linted, not run.
    exclude: ['tests/fixtures/**'],
    testTimeout: 30_000,
  },
});
