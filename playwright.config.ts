import fs from 'fs';
import { defineConfig, devices } from '@playwright/test';

const useSystemChrome =
  !process.env.CI &&
  process.platform === 'darwin' &&
  fs.existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

export default defineConfig({
  testDir: './tests/system',
  fullyParallel: false, // Run E2E tests sequentially to avoid database conflicts
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1, // Single worker avoids database collisions during tests
  reporter: 'line',
  timeout: 60000,
  use: {
    baseURL: 'http://localhost:3099',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(useSystemChrome ? { channel: 'chrome' } : {}),
      },
    },
  ],
  webServer: {
    command: 'node tests/system/e2e-server.mjs',
    url: 'http://localhost:3099',
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'pipe',
    timeout: 120000,
    env: {
      PORT: '3099',
      NEXTAUTH_SECRET: 'test_secret_for_jwt_signing_purposes',
      NEXTAUTH_URL: 'http://localhost:3099',
    },
  },
});
