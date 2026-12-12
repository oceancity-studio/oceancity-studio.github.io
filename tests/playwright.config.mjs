import { defineConfig } from '@playwright/test';

const PORT = 4173;

// Run with Node, not Bun: Bun cannot hand Playwright the stdio pipes it needs
// to talk to the browser.   Usage (from this folder): npm test
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Kept apart from the manual screenshots in test-results/, which Playwright
  // would otherwise wipe at the start of every run.
  outputDir: './test-results/e2e',
  reporter: [['list']],
  // Every page runs an animated canvas, and headless Chromium rasterises it
  // in software. The default worker count (half the cores) oversubscribes
  // the CPU on a 20-thread machine and makes whole runs time out.
  workers: 4,
  timeout: 60_000,
  retries: 1,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Tracing screenshots every frame of an always-animating canvas costs
    // more than the tests themselves. Record only the retry of a test that
    // failed once, which is the only run whose trace is worth reading.
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'node serve.mjs',
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: true,
    timeout: 20_000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    },
  ],
});
