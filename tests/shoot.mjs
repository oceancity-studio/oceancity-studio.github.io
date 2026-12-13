// Screenshots for visual review during development: three widths, plus the
// scrolled states where the fixed chrome has to change colour.
// Run with Node, not Bun: Bun cannot hand Playwright the stdio pipes it needs
// to talk to the browser.   Usage: node shoot.mjs [outDir]
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { settle, stubExternalAssets } from './helpers.mjs';
import { startServer } from './serve.mjs';

const out = process.argv[2] ?? 'test-results/shots';
const sizes = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'tablet', viewport: { width: 768, height: 1024 } },
  {
    name: 'mobile',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
];
// Both language pages get the same treatment.
const paths = [
  ['', 'en'],
  ['/zh/', 'zh'],
];

// [label, element, offset] — scroll so the element sits `offset` px from the top.
const states = [
  ['ticker', '.ticker', -40],
  ['boundary', '.zone--twilight', -60],
  ['twilight', '.zone--twilight', 240],
  ['midnight', '.zone--midnight', 240],
];

await mkdir(out, { recursive: true });
const server = await startServer(0);
const { port } = server.address();
const browser = await chromium.launch();

for (const size of sizes) {
  const { name, ...options } = size;
  for (const [path, locale] of paths) {
    const browserContext = await browser.newContext(options);
    const page = await browserContext.newPage();
    await stubExternalAssets(page);
    await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: 'load' });
    await settle(page);

    // On hover-capable screens, rest the pointer in the hero so the contour
    // field's reaction to it is part of the capture.
    if (!options.isMobile) {
      await page.mouse.move(options.viewport.width * 0.2, options.viewport.height * 0.9);
      await page.mouse.move(options.viewport.width * 0.64, options.viewport.height * 0.74, { steps: 12 });
      await page.waitForTimeout(700);
    }
    await page.screenshot({ path: `${out}/${name}-${locale}-viewport.png` });

    if (name === 'desktop') {
      for (const [label, selector, offset] of states) {
        await page.evaluate(
          ([sel, off]) => {
            const el = document.querySelector(sel);
            window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + off);
          },
          [selector, offset],
        );
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${out}/${name}-${locale}-state-${label}.png` });
      }

      await page.evaluate(() => {
        const el = document.querySelector('#people');
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 200);
      });
      await page.locator('.crew__row').nth(1).hover();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/${name}-${locale}-state-crew-hover.png` });

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.mouse.move(0, 0);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/${name}-${locale}-state-bottom.png` });
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    // Walk the page once so scroll-triggered reveals end up in their final state.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
        window.scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 120));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${name}-${locale}-full.png`, fullPage: true });
    await browserContext.close();
  }
}

await browser.close();
server.closeAllConnections();
server.close();
console.log(`Screenshots written to ${out}`);
