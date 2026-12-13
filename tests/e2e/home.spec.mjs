import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { settle, stubExternalAssets } from '../helpers.mjs';

const ORG = 'https://github.com/oceancity-studio';
const WIDTHS = [320, 390, 768, 1024, 1440, 1920];

// Every check that depends on language runs once per page. Instrument
// checks that cannot differ (contour field, gauge ticks, top-bar theming)
// stay on the English page only, to keep the whole suite quick.
const LOCALES = [
  {
    name: 'en',
    path: '/',
    lang: 'en',
    title: 'OceanCity Studio — Open-source tools with depth',
    description: 'OceanCity Studio is a three-person team building free, open-source software.',
    h1: 'Open-source tools with depth.',
    h1Fragment: 'depth.',
    headings: ['Open-source tools with depth.', 'First releases.', 'Three developers.', 'Say hello.'],
    nav: ['Projects', 'People', 'Contact'],
    anchors: ['projects', 'people', 'contact'],
    unit: 'M',
    image: '/og.png',
    icon: 'favicon.svg',
    touchIcon: 'apple-touch-icon.png',
    stretch: '125%',
    // The English headline is edge-to-edge; the Chinese one sits at ~80% so
    // its glyphs do not overwhelm the page.
    heroFill: { min: 0.97, max: 1 },
    fontChecks: ['800 16px Archivo', '500 16px "JetBrains Mono"'],
    displayFamilies: ['Archivo', 'JetBrains Mono'],
    ships: [
      {
        href: `${ORG}/vulcan-lcd`,
        name: 'vulcan-lcd',
        tag: 'Library',
        desc: 'Unofficial Python driver for the side LCD of Colorful iGame Vulcan (RTX 50 series) GPUs.',
      },
      {
        href: `${ORG}/vulcan-fishtank`,
        name: 'vulcan-fishtank',
        tag: 'Game',
        desc: 'A desktop aquarium living on the LCD of Colorful iGame Vulcan GPUs.',
      },
    ],
  },
  {
    name: 'zh',
    path: '/zh/',
    lang: 'zh-CN',
    title: 'OceanCity Studio — 开源工具，自有深度',
    description: 'OceanCity Studio 是三人小团队，做免费、开源的软件。',
    h1: '开源工具 自有深度。',
    h1Fragment: '深度',
    headings: ['开源工具 自有深度。', '首批发布。', '三个开发者。', '打个招呼。'],
    nav: ['项目', '成员', '联系'],
    anchors: ['projects', 'people', 'contact'],
    unit: '米',
    image: '/zh/og.png',
    icon: '../favicon.svg',
    touchIcon: '../apple-touch-icon.png',
    stretch: '100%',
    heroFill: { min: 0.77, max: 0.83 },
    fontChecks: ['800 16px Archivo', '500 16px "JetBrains Mono"', '800 16px "OC Display SC"'],
    displayFamilies: ['Archivo', 'JetBrains Mono', 'OC Display SC'],
    ships: [
      {
        href: `${ORG}/vulcan-lcd`,
        name: 'vulcan-lcd',
        tag: '驱动',
        desc: '非官方 Python 驱动，控制七彩虹 iGame 火神显卡（RTX 50 系）侧面的 LCD 智屏。',
      },
      {
        href: `${ORG}/vulcan-fishtank`,
        name: 'vulcan-fishtank',
        tag: '游戏',
        desc: '把七彩虹 iGame 火神显卡侧面的 LCD 智屏变成电子鱼缸。',
      },
    ],
  },
];

// Let the scroll-driven instruments catch up before reading the page.
const nextFrame = (page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

async function open(page, options = {}) {
  await stubExternalAssets(page);
  const problems = [];
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('console', (message) => message.type() === 'error' && problems.push(`console: ${message.text()}`));
  page.on('requestfailed', (request) => problems.push(`requestfailed: ${request.url()}`));
  page.on('response', (response) => response.status() >= 400 && problems.push(`http ${response.status()}: ${response.url()}`));
  await page.goto(options.path ?? '/', { waitUntil: 'load' });
  await settle(page);
  if (options.walk) await walk(page);
  return () => expect(problems, 'console errors, failed requests or 4xx/5xx responses').toEqual([]);
}

// Wait until every reveal has fired and its fade has finished: contrast has to
// be measured on settled content, not on text that is still fading in.
const settled = (page) =>
  page.waitForFunction(() =>
    [...document.querySelectorAll('.reveal')].every(
      (el) => el.classList.contains('is-in') && !el.getAnimations().some((animation) => animation.playState === 'running'),
    ),
  );

// Step through the page so every scroll reveal has fired, then return to top.
// Scrolls are instant: the page itself scrolls smoothly, and an animated
// scroll would leave every position-dependent assertion approximate.
async function walk(page) {
  await page.evaluate(async () => {
    const jump = (y) => window.scrollTo({ top: y, behavior: 'instant' });
    for (let y = 0; y <= document.documentElement.scrollHeight; y += window.innerHeight / 2) {
      jump(y);
      await new Promise((done) => setTimeout(done, 90));
    }
    jump(0);
  });
  await settle(page);
  await settled(page);
}

const scrollTo = async (page, y) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await nextFrame(page);
};

/* --- Document ------------------------------------------------------------- */

for (const locale of LOCALES) {
  test(`[${locale.name}] document metadata`, async ({ page }) => {
    await open(page, { path: locale.path });
    await expect(page).toHaveTitle(locale.title);
    await expect(page.locator('html')).toHaveAttribute('lang', locale.lang);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', locale.description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://oceancity-studio.github.io${locale.path}`,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `https://oceancity-studio.github.io${locale.image}`,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', locale.icon);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', locale.touchIcon);
    // Both pages advertise each other and themselves to search engines.
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="zh-CN"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] the four zones descend in order, each with its own heading`, async ({ page }) => {
    await open(page, { path: locale.path });
    const ids = await page.locator('main > section, .ticker').evaluateAll((els) => els.map((el) => el.id || 'ticker'));
    expect(ids).toEqual(['top', 'ticker', 'projects', 'people', 'contact']);

    const headings = await page.locator('h1, h2').allTextContents();
    expect(headings.map((text) => text.replace(/\s+/g, ' ').trim())).toEqual(locale.headings);
    await expect(page.locator('h1')).toHaveCount(1);

    for (const id of ['top', 'projects', 'people', 'contact']) {
      const label = await page.locator(`#${id}`).getAttribute('aria-labelledby');
      expect(await page.locator(`#${label}`).count(), `${id} is labelled by an existing heading`).toBe(1);
    }
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] the page loads without console errors or failed requests`, async ({ page }) => {
    const check = await open(page, { path: locale.path, walk: true });
    check();
  });
}

/* --- Links ---------------------------------------------------------------- */

for (const locale of LOCALES) {
  test(`[${locale.name}] every link resolves`, async ({ page }) => {
    await open(page, { path: locale.path });
    const links = await page.locator('a[href]').evaluateAll((els) =>
      els.map((el) => ({
        href: el.getAttribute('href'),
        blank: el.target === '_blank',
        rel: el.rel,
      })),
    );
    expect(links.length).toBeGreaterThan(8);

    for (const { href, blank, rel } of links) {
      expect(href, 'no empty href').not.toMatch(/^#?$/);
      if (href.startsWith('#')) expect(await page.locator(href).count(), `anchor ${href} exists`).toBe(1);
      if (blank) expect(rel.split(/\s+/), `${href} opens in a tab without exposing window.opener`).toContain('noopener');
    }

    const crew = await page.locator('.crew__row').evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    expect(crew).toEqual([
      'https://github.com/wushengjie',
      'https://github.com/scottypenguin',
      'https://github.com/David-185',
    ]);
    await expect(page.locator('.contact__mail')).toHaveAttribute('href', 'mailto:oceancitystudio.oss@gmail.com');
  });
}

test('external links are an explicit allowlist and answer 200', async ({ page, playwright }) => {
  test.skip(process.env.LIVE_LINKS === '0', 'live link check disabled by LIVE_LINKS=0');
  await open(page);
  const external = [...new Set(await page.locator('a[href^="http"]').evaluateAll((els) => els.map((el) => el.href)))];
  // The org, this site's repository, the two released tools, plus the three
  // members' own profiles. Anything else leaving the site has to be added
  // here on purpose.
  expect(external.sort()).toEqual(
    [
      `${ORG}`,
      `${ORG}/oceancity-studio.github.io`,
      `${ORG}/vulcan-fishtank`,
      `${ORG}/vulcan-lcd`,
      'https://github.com/David-185',
      'https://github.com/scottypenguin',
      'https://github.com/wushengjie',
    ].sort(),
  );

  // Playwright's HTTP client does not read proxy environment variables itself.
  const proxy = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.all_proxy;
  const api = await playwright.request.newContext({ ...(proxy ? { proxy: { server: proxy } } : {}) });
  for (const url of external) {
    let status;
    try {
      status = (await api.get(url, { maxRedirects: 5, timeout: 20_000 })).status();
    } catch (error) {
      // An unreachable network says nothing about the link: skip, do not fail.
      test.skip(true, `could not reach ${url}: ${String(error.message).split('\n')[0]}`);
    }
    expect(status, `${url} answers`).toBeLessThan(400);
  }
  await api.dispose();
});

for (const locale of LOCALES) {
  test(`[${locale.name}] avatars are decorative images with intrinsic size`, async ({ page }) => {
    await open(page, { path: locale.path, walk: true });
    const avatars = page.locator('.crew__avatar');
    await expect(avatars).toHaveCount(3);
    for (const avatar of await avatars.all()) {
      await expect(avatar).toHaveAttribute('alt', '');
      expect(await avatar.evaluate((img) => img.complete && img.naturalWidth > 0), 'avatar loaded').toBe(true);
      expect(await avatar.evaluate((img) => img.getAttribute('width') === '56' && img.getAttribute('height') === '56')).toBe(true);
    }
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] the projects zone lists the shipped tools`, async ({ page }) => {
    await open(page, { path: locale.path });
    const rows = await page.locator('.ship__row').evaluateAll((els) =>
      els.map((el) => ({
        href: el.getAttribute('href'),
        rel: el.rel.split(/\s+/),
        name: el.querySelector('.ship__name').textContent.trim(),
        tag: el.querySelector('.ship__tag').textContent.trim(),
        desc: el.querySelector('.ship__desc').textContent.replace(/\s+/g, ' ').trim(),
      })),
    );
    expect(rows).toEqual(
      locale.ships.map(({ href, name, tag, desc }) => ({ href, name, tag, desc, rel: expect.arrayContaining(['noopener']) })),
    );
  });
}

/* --- Type and layout ------------------------------------------------------ */

for (const locale of LOCALES) {
  test(`[${locale.name}] nothing overflows the viewport at any width`, async ({ page }) => {
    await open(page, { path: locale.path });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await settle(page);
      const size = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(size[0], `no horizontal scroll at ${width}px`).toBeLessThanOrEqual(size[1]);
    }
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] the headline fills its box with one line each`, async ({ page }) => {
    await open(page, { path: locale.path });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await settle(page);
      const fit = await page.evaluate(() => {
        const hero = document.querySelector('.hero');
        const style = getComputedStyle(hero);
        const box = hero.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const lines = [...document.querySelectorAll('.hero__line > span')];
        const text = (el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getBoundingClientRect().width;
        };
        const heights = lines.map((el) => el.getBoundingClientRect().height);
        return { box, widest: Math.max(...lines.map(text)), singleLine: heights.every((h) => h === heights[0]) };
      });
      expect(fit.singleLine, `each headline line stays on one line at ${width}px`).toBe(true);
      expect(fit.widest / fit.box, `headline fills its band at ${width}px`).toBeGreaterThanOrEqual(locale.heroFill.min);
      expect(fit.widest / fit.box, `headline stays inside its band at ${width}px`).toBeLessThanOrEqual(locale.heroFill.max);
      expect(fit.widest / fit.box, `headline does not overflow at ${width}px`).toBeLessThanOrEqual(1);
    }
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] the email address stays on one line`, async ({ page }) => {
    await open(page, { path: locale.path });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await settle(page);
      const lines = await page.locator('.contact__mail').evaluate((el) => {
        const style = getComputedStyle(el);
        return Math.round(el.getBoundingClientRect().height / parseFloat(style.lineHeight));
      });
      expect(lines, `email wraps at ${width}px`).toBe(1);
    }
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] self-hosted fonts are in use and nothing loads from a font CDN`, async ({ page }) => {
    const check = await open(page, { path: locale.path });
    // The font shorthand does not take a stretch percentage, so the family
    // and the stretch axis are checked separately.
    await expect
      .poll(() =>
        page.evaluate((probes) => probes.every((probe) => document.fonts.check(probe)), locale.fontChecks),
      )
      .toBe(true);
    expect(
      await page.locator('.hero__title').evaluate((el) => getComputedStyle(el).fontStretch),
      `[${locale.name}] headline uses its intended width axis`,
    ).toBe(locale.stretch);
    expect(
      await page.locator('.zone__rule').first().evaluate((el) => getComputedStyle(el).fontFamily),
      'labels use the mono family',
    ).toContain('JetBrains Mono');
    const families = await page.evaluate(() => [...document.fonts].map((face) => face.family));
    expect(families).toEqual(expect.arrayContaining(locale.displayFamilies));
    check();
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] the first load stays inside the page-weight budget`, async ({ page }) => {
    await stubExternalAssets(page);
    const bytes = {};
    page.on('response', async (response) => {
      if (response.request().resourceType() === 'image' && !response.url().includes('127.0.0.1')) return;
      try {
        bytes[response.url()] = (await response.body()).length;
      } catch {
        // Responses that are no longer available are not part of the budget.
      }
    });
    await page.goto(locale.path, { waitUntil: 'load' });
    await settle(page);
    const total = Object.entries(bytes)
      .filter(([url]) => url.startsWith('http://127.0.0.1'))
      .reduce((sum, [, size]) => sum + size, 0);
    expect(Object.keys(bytes).length, 'the page loads its own files').toBeGreaterThan(4);
    expect(total, `[${locale.name}] document + stylesheet + script + fonts in bytes`).toBeLessThan(250 * 1024);
  });
}

/* --- Instruments ---------------------------------------------------------- */

for (const locale of LOCALES) {
  test(`[${locale.name}] the canvas covers the hero at the device pixel ratio`, async ({ page }) => {
    await open(page, { path: locale.path });
    const fit = await page.evaluate(() => {
      const canvas = document.querySelector('.hero__field');
      const a = canvas.getBoundingClientRect();
      const b = document.querySelector('.hero').getBoundingClientRect();
      const dpr = window.devicePixelRatio;
      return {
        css: [a.left - b.left, a.top - b.top, a.width - b.width, a.height - b.height].map((v) => Math.abs(v)),
        backing: [canvas.width - Math.round(b.width * Math.min(dpr, 2)), canvas.height - Math.round(b.height * Math.min(dpr, 2))],
      };
    });
    expect(fit.css.every((v) => v < 1), 'canvas box equals the hero box').toBe(true);
    expect(fit.backing.every((v) => Math.abs(v) <= 1), 'backing store matches the hero at the pixel ratio').toBe(true);
  });
}

test('the contour field animates, and holds still under reduced motion', async ({ page, browser }) => {
  await open(page);
  // Two captures a moment apart: a living field differs, a still one does not.
  const frames = (target) =>
    target.evaluate(async () => {
      const canvas = document.querySelector('.hero__field');
      return [canvas.toDataURL(), await new Promise((done) => setTimeout(() => done(canvas.toDataURL()), 350))];
    });

  const live = await frames(page);
  expect(live[0].length, 'the field is painted').toBeGreaterThan(5000);
  expect(live[0], 'the field moves').not.toBe(live[1]);

  const calm = await browser.newContext({ reducedMotion: 'reduce', viewport: page.viewportSize() });
  const still = await calm.newPage();
  await open(still);
  const frozen = await frames(still);
  expect(frozen[0].length, 'the field is painted under reduced motion').toBeGreaterThan(5000);
  expect(frozen[0], 'the field holds still under reduced motion').toBe(frozen[1]);
  await calm.close();
});

test('the depth gauge has ticks in both of its layers', async ({ page }) => {
  await open(page);
  if (test.info().project.name === 'mobile') {
    await expect(page.locator('.gauge')).toBeHidden();
  } else {
    await expect(page.locator('.gauge')).toBeVisible();
    for (const layer of await page.locator('.gauge__layer').all()) {
      expect(await layer.locator('i').count(), 'every layer owns its ticks').toBe(24);
    }
  }
});

for (const locale of LOCALES) {
  test(`[${locale.name}] the readout climbs from 0000 to 4000 in the page's unit`, async ({ page }) => {
    await open(page, { path: locale.path });
    const readout = () => page.locator('[data-depth]').first();

    await expect(readout()).toHaveText(`0000 ${locale.unit}`);

    // The probe sits exactly on the zone edge here, so sub-pixel scroll
    // snapping (half a CSS pixel on a 2x screen) can put the reading a metre
    // either side of 200.
    const peopleTop = await page.evaluate(() => document.querySelector('#people').getBoundingClientRect().top + window.scrollY);
    await scrollTo(page, peopleTop - page.viewportSize().height);
    const atEdge = parseInt((await readout().textContent()).replace(/\D/g, ''), 10);
    expect(atEdge, 'the twilight boundary reads 200 m (±1 for pixel snapping)').toBeGreaterThanOrEqual(199);
    expect(atEdge).toBeLessThanOrEqual(201);

    await scrollTo(page, 1e6);
    await expect(readout()).toHaveText(`4000 ${locale.unit}`);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
}

test('the top bar always matches the zone directly beneath it', async ({ page }) => {
  await open(page);
  // The contact zone is shorter than a tall screen, so on a tall screen the
  // bar never travels into the midnight zone.
  expect([...(await sampleBar(page))].sort()).toEqual(['strip', 'sunlight', 'surface', 'twilight']);

  await page.setViewportSize({ width: 1280, height: 400 });
  await settle(page);
  expect((await sampleBar(page)).has('midnight'), 'the bar reaches the midnight zone on a short screen').toBe(true);
});

// Scrolls through the page and checks, at every stop, that the top bar's
// background equals the background of the zone under it. Stops are placed a
// few pixels either side of every zone boundary (the instants the bar has to
// change colour) as well as in a plain sweep. Returns the zones encountered.
async function sampleBar(page) {
  const probe = await page.evaluate(() => document.querySelector('.topbar').getBoundingClientRect().bottom + 1);
  const positions = await page.evaluate(
    (y) => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const edges = [...document.querySelectorAll('[data-chrome]')].map((el) => el.getBoundingClientRect().top + scrollY - y);
      const stops = edges.flatMap((top) => [top - 3, top, top + 3, top + 30]);
      const sweep = Array.from({ length: Math.ceil(max / 120) + 1 }, (_, i) => i * 120);
      return [...new Set([0, max, ...stops, ...sweep])].map((top) => Math.max(0, Math.min(max, Math.round(top)))).sort((a, b) => a - b);
    },
    probe,
  );

  const seen = new Set();
  for (const top of positions) {
    await scrollTo(page, top);
    const state = await page.evaluate(() => {
      const bar = document.querySelector('.topbar');
      const zone = document.elementFromPoint(window.innerWidth / 2, bar.getBoundingClientRect().bottom + 1)?.closest('[data-chrome]');
      return {
        bar: getComputedStyle(bar).backgroundColor,
        zone: zone ? getComputedStyle(zone).backgroundColor : null,
        name: zone?.dataset.chrome,
      };
    });
    expect(state.zone, `a zone sits under the bar at scroll ${top}`).not.toBeNull();
    expect(state.bar, `bar matches its zone at scroll ${top}`).toBe(state.zone);
    seen.add(state.name);
  }
  return seen;
}

for (const locale of LOCALES) {
  test(`[${locale.name}] anchor links land their section below the top bar`, async ({ page }) => {
    await open(page, { path: locale.path });
    for (const [label, anchor] of locale.nav.map((name, i) => [name, locale.anchors[i]])) {
      await page.locator('.topbar__nav').getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`#${anchor}$`));
      await page.waitForTimeout(900);
      const clear = await page.evaluate((id) => {
        const heading = document.getElementById(`${id}-title`).getBoundingClientRect();
        return heading.top - document.querySelector('.topbar').getBoundingClientRect().bottom;
      }, anchor);
      expect(clear, `${label} heading is not hidden under the bar`).toBeGreaterThan(0);
    }
  });
}

/* --- Accessibility and fallbacks ------------------------------------------ */

for (const locale of LOCALES) {
  test(`[${locale.name}] axe finds no WCAG A or AA violations`, async ({ page }) => {
    await open(page, { path: locale.path, walk: true });
    for (const top of [0, await page.evaluate(() => document.documentElement.scrollHeight / 2)]) {
      await scrollTo(page, top);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const found = results.violations.flatMap(({ id, impact, nodes }) =>
        nodes.map((node) => `${id} (${impact}) on ${node.target.join(' ')}: ${(node.failureSummary || '').replace(/\s+/g, ' ').slice(0, 200)}`),
      );
      expect(found, `axe violations at scroll ${top}`).toEqual([]);
    }
  });
}

// Relative luminance and contrast ratio as defined by WCAG 2.1.
function luminance(rgb) {
  const [r, g, b] = rgb.match(/\d+(\.\d+)?/g).map(Number).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('every colour pair the design uses meets its WCAG contrast floor', async ({ page }) => {
  await open(page);
  // Read the palette from the page itself, so a token edit is caught here.
  const token = await page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const read = (name) => {
      probe.style.color = `var(--${name})`;
      return getComputedStyle(probe).color;
    };
    const out = {};
    for (const name of ['paper', 'paper-deep', 'ink', 'ink-soft', 'twilight', 'midnight', 'mist', 'orange', 'orange-text', 'orange-dark']) out[name] = read(name);
    probe.remove();
    return out;
  });

  const text = [
    ['ink', 'paper'], // headline, top bar over the surface
    ['ink', 'paper-deep'], // sunlight zone
    ['ink', 'orange'], // ticker and the top bar over it
    ['ink-soft', 'paper'], // facts row
    ['ink-soft', 'paper-deep'], // body copy in the sunlight zone
    ['paper', 'twilight'], // twilight zone
    ['paper', 'midnight'], // midnight zone and footer
    ['mist', 'twilight'], // roles and labels in the twilight zone
    ['mist', 'midnight'], // contact lede, footer note
    ['orange-text', 'paper'], // small accent on paper (link arrows' peers)
    ['orange-text', 'paper-deep'],
  ];
  const large = [
    ['orange', 'paper'], // "DEPTH." and the cursor bar
    ['orange-dark', 'twilight'], // accent on dark zones
    ['orange-dark', 'midnight'], // the sonar ping
  ];

  for (const [fg, bg] of text) {
    expect(contrast(token[fg], token[bg]), `${fg} on ${bg} (body text needs 4.5:1)`).toBeGreaterThanOrEqual(4.5);
  }
  for (const [fg, bg] of large) {
    expect(contrast(token[fg], token[bg]), `${fg} on ${bg} (large type and graphics need 3:1)`).toBeGreaterThanOrEqual(3);
  }
});

for (const locale of LOCALES) {
  test(`[${locale.name}] reduced motion shows everything and runs no animation`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, { path: locale.path });
    const state = await page.evaluate(() => ({
      running: document.getAnimations().filter((animation) => animation.playState === 'running').length,
      hidden: [...document.querySelectorAll('.reveal')].filter((el) => getComputedStyle(el).opacity !== '1').length,
      headline: [...document.querySelectorAll('.hero__line > span')].filter((el) => getComputedStyle(el).transform !== 'none').length,
    }));
    expect(state.running, 'no animation is running').toBe(0);
    expect(state.hidden, 'reveal blocks are visible without scrolling').toBe(0);
    expect(state.headline, 'headline lines are in place').toBe(0);

    await scrollTo(page, 1e6);
    await expect(page.locator('[data-depth]').first()).toHaveText(`4000 ${locale.unit}`);
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] the keyboard reaches a skip link before anything else`, async ({ page }) => {
    await open(page, { path: locale.path });
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip')).toBeFocused();
    const box = await page.locator('.skip').boundingBox();
    expect(box.y, 'the skip link is on screen once focused').toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    // The target is not focusable itself, so the browser moves the focus
    // starting point there: the next Tab lands on the first link of the
    // content, not back in the top bar.
    await page.keyboard.press('Tab');
    await expect(page.locator('.hero__dive')).toBeFocused();
  });
}

for (const locale of LOCALES) {
  test(`[${locale.name}] without JavaScript the page is still complete and readable`, async ({ browser }) => {
    const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await plain.newPage();
    await stubExternalAssets(page);
    await page.goto(locale.path, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText(locale.h1Fragment);
    await expect(page.locator('#projects-title')).toBeVisible();
    await expect(page.locator('.crew__row')).toHaveCount(3);
    await expect(page.locator('.contact__mail')).toBeVisible();
    await expect(page.locator('.gauge')).toBeHidden();
    const hidden = await page.locator('.reveal').evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== '1'));
    expect(hidden, 'nothing waits for a reveal that cannot come').toEqual([]);
    await plain.close();
  });
}

/* --- Visual record -------------------------------------------------------- */

for (const locale of LOCALES) {
  test(`[${locale.name}] screenshots of every zone for review`, async ({ page }, testInfo) => {
    await open(page, { path: locale.path, walk: true });
    const project = `${testInfo.project.name}-${locale.name}`;
    const shots = [['surface', 0], ['sunlight', '#projects'], ['twilight', '#people'], ['midnight', '#contact'], ['seabed', 1e6]];
    for (const [name, target] of shots) {
      const top = typeof target === 'string' ? await page.locator(target).evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 56) : target;
      await scrollTo(page, top);
      await page.waitForTimeout(600);
      await page.screenshot({ path: testInfo.outputPath(`${project}-${name}.png`) });
    }
    await testInfo.attach(`${project}-zones`, { body: `${shots.length} screenshots written to ${testInfo.outputDir}`, contentType: 'text/plain' });
  });
}
