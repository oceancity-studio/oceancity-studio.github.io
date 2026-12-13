// Renders og.png (1200×630 link-preview card) and apple-touch-icon.png
// (180×180) from the site's own fonts and palette, so the brand lives in one
// place. Run with Node after changing the mark, the palette or the headline:
//   node social.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { startServer } from './serve.mjs';

const SITE = fileURLToPath(new URL('..', import.meta.url));

const MARK = `
  <circle cx="32" cy="21" r="8" fill="#e8431f"/>
  <path d="M12 40c6.7-7 13.3 7 20 0s13.3 7 20 0M12 51c6.7-7 13.3 7 20 0s13.3 7 20 0"
        fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"/>`;

// A still frame of the hero's contour field, drawn as plain SVG paths.
// Rows `tintFrom`..`tintTo` carry the accent where the pointer would rest.
function contours(width, top, bottom, rows, tintFrom, tintTo) {
  const defs = [];
  const paths = [];
  for (let i = 0; i < rows; i++) {
    const f = i / (rows - 1);
    const base = top + f ** 1.2 * (bottom - top);
    const amp = 2.5 + f * 20;
    const ink = `rgba(17,17,17,${(0.34 + 0.46 * f).toFixed(2)})`;
    const points = [];
    for (let x = -20; x <= width + 20; x += 8) {
      const u = x / width;
      const wave =
        amp * (0.62 * Math.sin(u * 13.8 + i * 0.1) + 0.38 * Math.sin(u * 40.8 + i * 0.2 + 1.7)) +
        6 * (0.5 + f) * Math.sin(u * 8.2 + i * 0.07);
      points.push(`${x},${(base + wave).toFixed(1)}`);
    }
    let stroke = ink;
    if (i >= tintFrom && i <= tintTo) {
      stroke = `url(#tint${i})`;
      defs.push(
        `<linearGradient id="tint${i}" x1="0" x2="1">`,
        `<stop offset="0" stop-color="${ink}"/>`,
        `<stop offset=".58" stop-color="${ink}"/>`,
        `<stop offset=".76" stop-color="rgba(232,67,31,${(0.55 + 0.45 * f).toFixed(2)})"/>`,
        `<stop offset=".9" stop-color="${ink}"/>`,
        `<stop offset="1" stop-color="${ink}"/>`,
        `</linearGradient>`,
      );
    }
    paths.push(`<path d="M${points.join('L')}" fill="none" stroke="${stroke}" stroke-width="${(1 + f * 0.5).toFixed(2)}"/>`);
  }
  return `<defs>${defs.join('')}</defs>${paths.join('')}`;
}

const CARD = `<!doctype html><html><head><meta charset="utf-8"><base href="{base}">
<style>
  @font-face { font-family: Archivo; src: url(fonts/archivo-latin.woff2) format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
  @font-face { font-family: Mono; src: url(fonts/jetbrains-mono-latin.woff2) format("woff2"); font-weight: 100 800; }
  @font-face { font-family: SCDisplay; src: url(fonts/noto-sans-sc-display.woff2) format("woff2"); font-weight: 100 900; }
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body { position: relative; background: #f3efe4; color: #111; font-family: Archivo, Arial, sans-serif; }
  .bar { position: absolute; inset: 44px 56px auto; display: flex; justify-content: space-between; align-items: center;
         font-weight: 700; font-stretch: 118%; font-size: 17px; letter-spacing: .01em; text-transform: uppercase; }
  .bar svg { display: inline-block; width: 26px; height: 26px; margin-right: 10px; vertical-align: -7px; }
  .bar span { font: 500 13px Mono, Menlo, monospace; letter-spacing: .08em; text-transform: none; }
  h1 { position: absolute; left: 56px; top: 150px; margin: 0; font-size: 115.8px; font-weight: 800; font-stretch: 125%;
       line-height: .86; letter-spacing: -.035em; text-transform: uppercase; white-space: nowrap; }
  h1 b { color: #e8431f; font-weight: 800; }
  .sea { position: absolute; inset: 0;
         -webkit-mask-image: linear-gradient(to bottom, #0000 0, #0000 300px, #000 410px, #000 556px, #0000 588px); }
  .facts { position: absolute; inset: auto 56px 36px; padding-top: 12px; border-top: 1px solid rgba(17,17,17,.26);
           font: 500 13px Mono, Menlo, monospace; letter-spacing: .08em; text-transform: uppercase; color: #5c5850; }
</style></head><body>
  <div class="bar"><div><svg viewBox="0 0 64 64">${MARK}</svg>OceanCity Studio</div><span>github.com/oceancity-studio</span></div>
  {headline}
  <svg class="sea" viewBox="0 0 1200 630" width="1200" height="630">${contours(1200, 300, 600, 22, 6, 13)}</svg>
  <div class="facts">{facts}</div>
</body></html>`;

const EN_CARD = CARD.replace('{headline}', '<h1>Open-source<br>tools with<br><b>depth.</b></h1>').replace(
  '{facts}',
  'Est. 2026 &middot; Three people &middot; Free &amp; open-source',
);

// The Chinese card sets its headline in the subset black weight, sized from
// its measured width: "自有深度。" is five glyphs wide.
const ZH_CARD = CARD
  .replace('{headline}', `<h1 style="font-family: SCDisplay, 'PingFang SC', 'Microsoft YaHei', sans-serif;
       font-size: 170px; font-weight: 800; font-stretch: normal; letter-spacing: .01em; line-height: 1.04; top: 130px;
       text-transform: none; white-space: nowrap;">开源工具<br><b>自有深度。</b></h1>`)
  .replace('{facts}', '2026 年成立 &middot; 三个成员 &middot; 免费开源');

// Full-bleed square: iOS applies its own corner mask, so none is baked in.
const ICON = `<!doctype html><html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 180px; height: 180px; overflow: hidden; background: #f3efe4; }
  svg { display: block; width: 190px; height: 190px; margin: -5px; }
</style></head><body><svg viewBox="-2 4 68 68">${MARK}</svg></body></html>`;

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

await page.setContent(EN_CARD.replace('{base}', base));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${SITE}/og.png` });

await page.setContent(ZH_CARD.replace('{base}', base));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${SITE}/zh/og.png` });

await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(ICON);
await page.screenshot({ path: `${SITE}/apple-touch-icon.png` });

await browser.close();
server.closeAllConnections();
server.close();
console.log('Wrote og.png and apple-touch-icon.png');
