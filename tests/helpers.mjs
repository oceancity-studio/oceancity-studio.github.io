// Shared helpers for the screenshot script and the E2E suite.

// Third-party requests are never allowed to reach the network during a test
// run: GitHub avatars are answered with a deterministic placeholder drawn in
// the site palette, and any other external request is aborted. This keeps
// tests and screenshots fast and reproducible offline.
const AVATAR = /^https:\/\/github\.com\/([\w-]+)\.png/;

const SHADES = ['#111111', '#E8431F', '#3A474B', '#B02D0C'];

function avatarSvg(handle) {
  const shade = SHADES[[...handle].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % SHADES.length];
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="200" height="200">',
    `<rect width="64" height="64" fill="${shade}"/>`,
    '<circle cx="32" cy="24" r="11" fill="#F3EFE4"/>',
    '<path d="M10 58c4-13 14-19 22-19s18 6 22 19z" fill="#F3EFE4"/>',
    '</svg>',
  ].join('');
}

export async function stubExternalAssets(page) {
  await page.route(/^https?:\/\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();

    const handle = AVATAR.exec(url.href)?.[1];
    if (handle) {
      return route.fulfill({ contentType: 'image/svg+xml', body: avatarSvg(handle) });
    }
    return route.abort();
  });
}

// Wait until web fonts are ready and entrance motion has settled.
export async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
}
