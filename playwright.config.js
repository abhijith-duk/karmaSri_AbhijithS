// @ts-check
import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for KARMASRI Service Details automated test suite.
 */
export default defineConfig({
  testDir: './tests',
  /* Maximum time one test can run for (20 minutes to comfortably update all 32+ tiles) */
  timeout: 1200000,
  expect: {
    timeout: 15000,
  },
  /* Run tests sequentially to prevent session conflicts */
  fullyParallel: false,
  workers: 1,
  /* Reporter to use */
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright', { outputFolder: 'allure-results', detail: true, suiteTitle: true }],
  ],
  use: {
    baseURL: process.env.BASE_URL || 'https://qaaas.cdipd.in',
    actionTimeout: 20000,
    navigationTimeout: 30000,
    /* Collect trace when retrying */
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    /* Ensure headless mode can be overridden with --headed flag */
    headless: true,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
