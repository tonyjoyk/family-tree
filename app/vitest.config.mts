import { defineConfig } from 'vitest/config';

// Unit tests for the pure TypeScript core (model, kinship, store). No React Native here.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
