# OceanCity Studio

The homepage of [OceanCity Studio](https://oceancity-studio.github.io): a three-person team building free, open-source software.

It is one page written in plain HTML, CSS and JavaScript. There is no framework, no build step, no runtime dependency, no font CDN and no tracker. GitHub Pages serves the repository root, so a merge to `main` is a deploy, and everything committed here is public (dev dependencies in `tests/node_modules` are ignored and never committed).

## Layout

| Path | What it is |
|---|---|
| `index.html` | The page. Four zones that descend from the surface to the seabed. |
| `styles.css` | The whole design system: tokens, zones, layout, motion. |
| `main.js` | Progressive enhancement: contour field, depth gauge, top-bar theming, scroll reveals. The page is complete without it. |
| `favicon.svg`, `apple-touch-icon.png`, `og.png` | Icons and the link-preview card. |
| `fonts/` | Self-hosted Latin subsets of Archivo and JetBrains Mono, with their SIL OFL licence texts. |
| `docs/design.md` | The design system and the rules that keep it from drifting. Read it before changing how the page looks. |
| `tests/` | Playwright end-to-end suite, screenshot tools and a static file server. |

## Preview locally

```sh
cd tests
bun install          # once
bun run serve        # http://127.0.0.1:4173
```

## Test

```sh
cd tests
npm test                                   # the whole suite, desktop and mobile
LIVE_LINKS=0 npm test                      # same, without checking external links
node node_modules/playwright/cli.js test -g "headline"   # tests matching a name
```

The first run may need a browser: `npx playwright install chromium-headless-shell`.

**Run Playwright with Node, not Bun.** Bun is used for installing packages and for the static server, but on Windows Bun cannot hand Chromium the stdio pipes Playwright talks over, and the browser launch hangs. The `test` script already calls Node.

## Other tools

All run from `tests/`:

| Command | Does |
|---|---|
| `node shoot.mjs [outDir]` | Screenshots at desktop, tablet and mobile widths, plus the scrolled states where the fixed top bar changes colour. |
| `node social.mjs` | Re-renders `og.png` and `apple-touch-icon.png` from the site's fonts and palette. Run it after changing the mark, a colour or the headline. |

## Fonts

Both families are licensed under the SIL Open Font License (see `fonts/OFL-*.txt`) and are subset to Latin before being committed. To rebuild a subset, download the variable font from the [google/fonts](https://github.com/google/fonts/tree/main/ofl) repository and run:

```sh
uvx --from "fonttools[woff]" pyftsubset Archivo.ttf --output-file=fonts/archivo-latin.woff2 --flavor=woff2 \
  --unicodes="U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-201D,U+2026,U+20AC,U+2190-2193,U+2197" \
  --layout-features='*' --name-IDs=0,1,2,3,4,5,6,13,14
```

Keep the `name-IDs` list: it preserves the copyright and licence fields inside the font, which the OFL asks for. Archivo has no north-east arrow (↗), which is why every arrow on the page is an inline SVG.
