import { defineConfig } from '@playwright/test';

/**
 * Runnable E2E gate (D-36): expo web export + admin console against the real API on :3200.
 * Prereqs: API running (seed:ref, seed:admin), `npm run build:mobile`, `npm run build:admin`.
 */
export const API = process.env.KV_API ?? 'http://localhost:3200/v1';
export default defineConfig({
  testDir: './tests', timeout: 120_000, expect: { timeout: 15_000 }, workers: 1, retries: 0, reporter: [['list']],
  use: { channel: 'chrome', headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'mobile', testMatch: /mobile-.*\.spec\.ts/, use: { baseURL: process.env.MOBILE_URL ?? 'http://localhost:4330', viewport: { width: 390, height: 844 } } },
    { name: 'admin', testMatch: /admin-.*\.spec\.ts/, use: { baseURL: 'http://localhost:3100', viewport: { width: 1280, height: 800 } } },
    { name: 'journey', testMatch: /journey-.*\.spec\.ts/, use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: [
    { command: 'npx serve -s .mobile-web -l 4330', url: 'http://localhost:4330', reuseExistingServer: true, timeout: 60_000 },
    { command: 'npm run start -w @kv/admin', url: 'http://localhost:3100/login', reuseExistingServer: true, timeout: 90_000, cwd: '..' },
  ],
});
