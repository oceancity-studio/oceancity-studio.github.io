# Design: the descent

The homepage is one idea carried all the way down: **scrolling is diving.** The page opens as a pale nautical chart at the surface and darkens zone by zone until it reaches the seabed, which is what the tagline "open-source tools with depth" promises. Every decision below exists to keep that idea legible. When a change is in doubt, ask whether it makes the descent clearer or merely louder.

## Zones

The page is cut into hard-edged zones. They do not fade into each other: the fixed top bar is a solid colour and can only ever match a solid background, so a gradient between zones would show a seam the moment it passed under the bar.

| Zone | Element | Background | Depth | `data-chrome` |
|---|---|---|---|---|
| Surface | `.hero` | `--paper` `#F3EFE4` | 0 m | `surface` |
| Ticker | `.ticker` | `--orange` `#E8431F` | — | `strip` |
| Sunlight | `#projects` | `--paper-deep` `#E4DFD1` | 0–200 m | `sunlight` |
| Twilight | `#people` | `--twilight` `#3A474B` | 200–1,000 m | `twilight` |
| Midnight | `#contact`, `.footer` | `--midnight` `#0B0D0E` | 1,000–4,000 m | `midnight` |

The depth figures are the real ocean zones (sunlight, twilight, midnight), which is why the readout can be trusted rather than decorative. Each zone sets its own `--bg`, `--fg`, `--muted`, `--accent`, `--link` and `--rule`, so text inside a zone never hard-codes a colour.

## Palette and contrast

Two neutrals (paper and ink) and one accent (signal orange), split into three tokens because one orange cannot be legible on every background. Ratios below are measured from the rendered page by the test suite, not estimated.

| Token | Hex | Use | Measured contrast |
|---|---|---|---|
| `--ink` | `#111111` | Text and headlines on light zones | 16.44 on paper, 14.18 on paper-deep, **4.72 on orange** |
| `--ink-soft` | `#5C5850` | Secondary text on light zones | 6.16 on paper, 5.32 on paper-deep |
| `--paper` | `#F3EFE4` | Text on dark zones | 8.37 on twilight, 16.95 on midnight |
| `--mist` | `#B9BDB6` | Secondary text on dark zones | 5.05 on twilight, 10.22 on midnight |
| `--orange` | `#E8431F` | Graphics and large type on paper only | 3.48 on paper (large text and graphics need 3:1) |
| `--orange-text` | `#B02D0C` | Small accent on light zones | 5.66 on paper, 4.89 on paper-deep |
| `--orange-dark` | `#FF5A1F` | Accent on dark zones | 3.09 on twilight (large only), 6.25 on midnight (any size) |

Rules that follow from the table:

- `--orange` is never used for text smaller than 24px. It is "DEPTH.", the ticker background, the gauge cursor and the sonar.
- On twilight, the accent is for graphics and large type only. Small links there are paper-coloured.
- Ink on orange (4.72) is the tightest text pair on the page: the ticker and the top bar while the ticker passes under it. Do not lighten the ink or the orange without re-measuring.

Changing any of these tokens is safe only because `every colour pair the design uses meets its WCAG contrast floor` reads the tokens from the page and asserts each pair. If you add a token or a pairing, add it to that test.

## Type

Two families, one job each. Both are self-hosted variable fonts under the SIL OFL; see the README for how the subsets are built.

**Archivo** (weight 100–900, width 62–125%) carries every size of text:

| Role | Weight | Width | Notes |
|---|---|---|---|
| Hero headline | 800 | 125% | Uppercase, line-height 0.86, tracking −0.035em |
| Section headings (`.display`) | 700 | 112% | Line-height 0.94, `text-wrap: balance` |
| Crew handles | 600 | 108% | |
| Body | 400 | 100% | |
| Wordmark and ticker | 700 | 118% | Uppercase |

**JetBrains Mono** is reserved for instrument language: the nav, the zone rules, the depth readout, roles and the footer note. 12px, weight 500, tracking 0.08em, uppercase; readouts use tabular numerals so they do not jitter.

### Fitting type to its box

Font sizes that must fill a line exactly are written in container units, because the content box is not proportional to the viewport (the gutter is clamped, and the gauge takes a rail on wide screens).

- The hero is a size container. "OPEN-SOURCE" at the hero settings measures **9.341em** wide, so the headline is `calc(99.5cqi / 9.341)` and fills the box edge to edge at every width.
- `.zone__inner` is a size container. The email address measures **16.05em**, so it is `calc((100cqi - var(--beside)) * 0.061)`, where `--beside` is the width of the sonar column next to it.

Each `cqi` declaration is preceded by a conservative `vw` fallback for browsers without container units. If the headline text, weight, width or tracking changes, measure the em width again and update the divisor; `the headline fills its box with one line each` fails outside a 97–100% fill, and `the email address stays on one line` does the same for the address.

## Layout

- `--gutter: clamp(16px, 4vw, 56px)` on both sides of everything.
- `--rail` reserves room for the fixed depth gauge on screens 900px and wider: `max(0px, 112px - var(--gutter))`.
- Content is capped at 1680px. The hero pads to the same cap so its left and right edges line up with the zones below it on very wide screens.
- Structure comes from hairlines and full-bleed rows, not from boxes. The row pattern is shared by People (`.crew__row`) and Projects (`.ship__row`): index, large name, small metadata and an arrow, with the row bleeding to the viewport edge. The hover inversion flips direction per zone — rows on dark zones invert to paper, rows on light zones invert to ink — so the band always reads as the strongest available contrast.
- Whitespace is a decision, not a gap to fill; do not pad quiet zones with placeholder content.

## Two languages

The site is two pages sharing one design system: `/` (English, the default) and `/zh/` (Chinese), linked from each top bar and advertised to search engines with `hreflang` links, their own canonical URLs, descriptions and Open Graph cards. There is no language-detection redirect: `/` stays English for everyone, by decision.

Chinese display type comes from `fonts/noto-sans-sc-display.woff2`, a subset of Noto Sans SC containing only the glyphs the Chinese page uses — regenerate it with `tests/subset-zh.mjs` whenever the Chinese copy changes. The `:lang(zh)` rules swap that family into the display sizes, drop `font-stretch` (CJK has no width axis) and relax the leading; the mono instrument labels fall through to the system CJK fonts, which is why `"PingFang SC", "Microsoft YaHei"` sit at the end of `--mono` — without them Windows renders Chinese labels in a serif fallback. Body text in Chinese needs no font file at all.

Each headline carries its own fit constant, measured rather than assumed: "OPEN-SOURCE" is 9.341em, 「自有深度。」 is 5.05em. The tests enforce the same 97–100% fill on both pages.

Two language-independent details worth remembering: the contour field's mask derives the headline's line height from the number of `.hero__line` elements (three in English, two in Chinese — a hardcoded ÷3 submerged the whole Chinese headline), and the depth readout takes its unit from `data-unit` (`M`, `米`).

## The three signature interactions

### 1. Contour field

Ink lines across the lower half of the hero, swelling slowly and parting around the pointer; the lines beside the pointer take the accent colour.

- **Where the water is.** `main.js` measures `.hero__title` and `.hero__meta` and confines the field to the band between the last headline line and the facts row, using a four-stop mask. The headline and the facts stay on clean paper; only "DEPTH." dips in. This is why the field survives any viewport height.
- **Lines never cross.** The pointer's displacement is `A · tanh(dy / σ)`, which increases monotonically with depth, and the per-line phase offsets are at most 0.2 rad. A "push lines away from the pointer" model was tried first and produced visible crossings: on the pointer's own side, nearer lines travel further and overtake their neighbours.
- **The canvas needs an explicit box.** `position: absolute; inset: 0` alone leaves a `<canvas>` at its intrinsic size in device pixels, so on any screen with a pixel ratio above 1 the field was drawn twice too large and off-screen. `.hero__field` sets `width: 100%; height: 100%`.
- It pauses when the hero is off screen or the tab is hidden, and under reduced motion it draws one still frame.

### 2. Depth gauge

A fixed ruler on the right edge (900px and wider): a miniature of the whole document on which an orange segment marks the part currently on screen. The readout is the depth at the bottom edge of the viewport, interpolated linearly inside each zone between its `data-depth-start` and `data-depth-end`. It runs from `0000 M` at the top of the page to `4000 M` at the bottom. On narrow screens the gauge is hidden and the readout moves into the top bar.

- Two identical layers, one ink and one paper, are clipped at the viewport position where the twilight zone begins, so the ruler is always the inverse of what is behind it.
- Each layer owns its own tick nodes. Inserting the same nodes into both layers silently moves them into the second one.
- The gauge box is 16px wide, not zero: its layers clip to their own box, and a zero-width box clips the ticks away with it.

### 3. Top bar theming

`main.js` asks which `[data-chrome]` element sits directly under the top bar and sets `html[data-chrome]`; the stylesheet maps each key to that zone's exact background, foreground and rule colour. The switch is instant, with no transition, so the bar matches its zone at every scroll position. `the top bar always matches the zone directly beneath it` samples a few pixels either side of every zone boundary to keep this true.

### The ticker

The only full-bleed block of colour on the page, and the only marquee. It is `aria-hidden`, its two groups are identical, and the track translates by −50%.

## Motion and accessibility

Motion is short, few things move, and all of it stops when asked.

- Entrance: the three headline lines rise in over 1.1s with an 80ms stagger; the facts row fades in.
- Reveals: `.reveal` blocks fade and rise 20px over 0.7–0.8s once they enter the viewport. They are hidden only when `html.js` is present, so the page cannot get stuck waiting for a script.
- Hover: a crew row inverts to paper and its avatar turns from greyscale to colour; arrows translate; the email grows an underline.
- `prefers-reduced-motion: reduce`: nothing animates, reveals are visible at once, the field is a still frame and the sonar ping is hidden.
- There is no smooth-scroll library. Anchors use CSS `scroll-behavior: smooth` with `scroll-padding-top` so headings land below the bar.

Structure: one `h1` that reads as the tagline, sections labelled by their headings, a skip link as the first tab stop, decorative SVG and canvas `aria-hidden`, avatars with empty `alt` because the handle is right beside them, and a visible `:focus-visible` outline in `currentColor`.

The suite runs axe with the WCAG 2.0 and 2.1 A/AA tags and requires zero violations. Expect axe to report about 23 `incomplete` contrast nodes, and know why before chasing them: the headline sits over the canvas, the facts row is overlapped by its own hairline and the mask, the readout sits beside the gauge cursor, and the root element's background is a gradient. Each of these was checked by hand against the palette table above. `incomplete` means "axe could not decide", never "passed", so a new entry in that list deserves a look.

## The contract with JavaScript-off

Without scripts the page is complete: all text and links are present and visible, the ticker still moves (it is pure CSS), the contour field and the gauge are absent rather than broken, and the readout is hidden. `without JavaScript the page is still complete and readable` holds this.

## Anti-slop checklist

The brief for this design was "cool, borrowed from the best, and not obviously machine-made". These are the rules that keep it that way; they are style rules, not preferences, and new work should follow them.

- No gradient text, no glow, no glass or backdrop blur, no decorative shadows. The only gradients are invisible: the root element's overscroll colour in `styles.css`, and the mask that frames the canvas, which `main.js` sets inline.
- No rounded card grids and no pill buttons. Hierarchy comes from type size, hairlines and full-bleed rows.
- No eyebrow label centred above a heading. The small caps on the page are functional readouts that sit on a rule.
- No emoji, no puns, no invented facts. There are no coordinates, counts or dates on the page that are not true.
- No Inter or Geist, no icon fonts. Arrows are inline SVG because Archivo has no ↗ and because strokes can follow `currentColor`.
- One accent colour. It appears on "DEPTH.", the ticker, the gauge cursor, the sonar and hover accents, and nowhere else.
- Empty space is a decision, not a gap to fill.

## Common changes

| To do this | Edit | Guarded by |
|---|---|---|
| Add a project | Copy a `<li>` inside the `.ships` list in `index.html` and fill in index, name, description and tag; the description must come from the project's own README or repository description | `the projects zone lists the shipped tools`, `every link resolves`, `external links are an explicit allowlist and answer 200` |
| Add or change a member | The `.crew` list in `index.html` | `every link resolves`, `external links are an explicit allowlist and answer 200` |
| Change a colour token | `:root` in `styles.css`; the placeholder shades in `tests/helpers.mjs` | `every colour pair the design uses meets its WCAG contrast floor` |
| Change the headline | Re-measure its em width and update the divisor on `.hero__title` — each language has its own | `the headline fills its box with one line each` |
| Change the Chinese copy | Edit `zh/index.html`, then run `node subset-zh.mjs <NotoSansSC.ttf>` from `tests/` | the `[zh]` tests |
| Change the contact layout | `--beside` and the font-size calc on `.contact__mail` | `the email address stays on one line` |
| Change the mark or the palette | Run `node social.mjs` from `tests/` | — |
