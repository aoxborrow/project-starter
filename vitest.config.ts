import { defineConfig } from 'vitest/config';

// Root harness: runs every workspace's vitest project in one pass. Each package owns its own
// vitest settings (env, setup, includes).
export default defineConfig({
  test: {
    projects: ['packages/*'],
  },
});
