import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'site-e2e', fullyParallel: true, workers: 4, reporter: 'list',
  use: { baseURL: 'http://localhost:4180/FlatOff/' },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4180/FlatOff/', reuseExistingServer: true },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }, { name: 'desktop', use: { ...devices['Desktop Chrome'] } }, { name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
});
