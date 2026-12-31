import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    name: 'edge',
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.ts'],
  },
});
