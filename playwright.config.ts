import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4174';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL,
    actionTimeout: 6500,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    locale: 'ko-KR',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'python3 scripts/serve-web.py 4174',
    url: baseURL,
    stdout: 'ignore',
    stderr: 'ignore',
  },
  projects: [
    { name: 'mobile', use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
