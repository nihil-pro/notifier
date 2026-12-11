import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 900, height: 700 },
  },
  webServer: {
    command: 'node tests/server.mjs',
    port: 4173,
    reuseExistingServer: true,
  },
});
