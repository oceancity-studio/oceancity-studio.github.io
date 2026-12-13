// OceanCity Studio — progressive enhancement only.
// The page is complete and readable without this file. It adds the contour
// field, the depth gauge and top-bar theming, and the scroll reveals.

const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/* --- Contour field: ink lines that swell and part around the pointer ------ */

function contourField(canvas) {
  if (!canvas) return;
  const hero = canvas.closest('.hero');
  const ctx = canvas.getContext('2d');
  if (!hero || !ctx) return;

  let width = 0;
  let height = 0;
  let rows = 0;
  let bandTop = 0;
  let bandBottom = 0;
  let originX = 0;
  let originY = 0;
  let inView = true;
  let running = false;
  let frame = 0;
  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

  function render(time) {
    ctx.clearRect(0, 0, width, height);

    // The field trails the cursor slightly, which keeps the motion fluid.
    pointer.x += (pointer.tx - pointer.x) * 0.14;
    pointer.y += (pointer.ty - pointer.y) * 0.14;

    const span = bandBottom - bandTop;
    const narrow = width < 720; // narrow screens get a calmer, longer swell
    const sigma = Math.min(width, height) * 0.075; // half-height of the opening
    const spread = width * 0.14; // horizontal range of the opening
    const swell = (Math.PI * 2 * (narrow ? 1.4 : 2.2)) / width; // long wave
    const chop = (Math.PI * 2 * (narrow ? 3.6 : 6.5)) / width; // short wave
    const drift = (Math.PI * 2 * 1.3) / width; // whole-line lean
    const active = pointer.x > -spread && pointer.x < width + spread;

    for (let i = 0; i < rows; i++) {
      const f = i / (rows - 1); // 0 at the top line, 1 at the bottom
      const base = bandTop + f ** 1.2 * span;
      const amp = (2.5 + f * height * 0.022) * (narrow ? 0.62 : 1);
      const lean = height * 0.012 * (0.5 + f);

      // Under the pointer, lines part above and below it. The displacement
      // grows with depth (tanh), and the per-line phase offsets are small
      // enough that neither effect can ever make two lines cross.
      const dy = base - pointer.y;
      const open = Math.min(width, height) * 0.038 * Math.tanh(dy / sigma);
      const near = Math.exp(-(dy * dy) / (2 * (sigma * 1.2) ** 2));

      const ink = `rgba(17, 17, 17, ${(0.34 + 0.46 * f).toFixed(3)})`;
      const paint = ctx.createLinearGradient(0, 0, width, 0);
      paint.addColorStop(0, ink);
      // Lines beside the pointer take the accent colour.
      if (active && near > 0.02) {
        paint.addColorStop(clamp((pointer.x - spread * 1.3) / width, 0, 1), ink);
        paint.addColorStop(
          clamp(pointer.x / width, 0, 1),
          `rgba(232, 67, 31, ${((0.55 + 0.45 * f) * near).toFixed(3)})`,
        );
        paint.addColorStop(clamp((pointer.x + spread * 1.3) / width, 0, 1), ink);
      }
      paint.addColorStop(1, ink);
      ctx.strokeStyle = paint;
      ctx.lineWidth = 1 + f * 0.5;
      ctx.beginPath();

      const steps = Math.max(32, Math.round(width / 14));
      for (let s = 0; s <= steps; s++) {
        const x = (s / steps) * width;
        const dx = x - pointer.x;
        const wave =
          amp *
            (0.62 * Math.sin(x * swell + time * 0.55 + i * 0.1) +
              0.38 * Math.sin(x * chop - time * 0.37 + i * 0.2 + 1.7)) +
          lean * Math.sin(x * drift + time * 0.21 + i * 0.07);
        const y = base + wave + open * Math.exp(-(dx * dx) / (2 * spread * spread));
        if (s) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }

  function tick(now) {
    render(now / 1000);
    if (running) frame = requestAnimationFrame(tick);
  }

  function setRunning(on) {
    if (on === running) return;
    running = on;
    if (on) frame = requestAnimationFrame(tick);
    else cancelAnimationFrame(frame);
  }

  const sync = () => setRunning(!still && inView && !document.hidden);

  // The field is the water between the last headline line and the facts row:
  // the headline and the facts stay on clean paper, and only the last line
  // dips in. The English headline has three lines, the Chinese one two.
  function layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const heroBox = hero.getBoundingClientRect();
    const facts = hero.querySelector('.hero__meta').getBoundingClientRect();
    // Measure the real line box from the last headline line's inner span: the
    // clip padding on .hero__line inflates the title's own box.
    const lastLine = hero.querySelector('.hero__line:last-of-type > span').getBoundingClientRect();
    const line = lastLine.height;

    width = hero.clientWidth;
    height = hero.clientHeight;
    rows = width < 720 ? 16 : 26;
    originX = heroBox.left + window.scrollX;
    originY = heroBox.top + window.scrollY;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fade in a little above the last line's top, so the line above it only
    // catches the very edge of the water.
    bandTop = lastLine.bottom - heroBox.top - line * 1.15;
    bandBottom = facts.top - heroBox.top + 4;
    const full = lastLine.bottom - heroBox.top - line * 0.35;
    const till = facts.top - heroBox.top - 28;
    const mask = `linear-gradient(to bottom, #0000 0, #0000 ${bandTop}px, #000 ${full}px, #000 ${till}px, #0000 ${bandBottom}px)`;
    canvas.style.webkitMaskImage = mask;
    canvas.style.maskImage = mask;

    render(still ? 0 : performance.now() / 1000);
  }

  layout();
  window.addEventListener('resize', layout);
  // Web fonts change the headline's size, so measure again once they are in.
  document.fonts?.ready.then(layout);

  if (still) return; // reduced motion: one calm frame, nothing moves

  hero.addEventListener('pointermove', (event) => {
    pointer.tx = event.clientX + window.scrollX - originX;
    pointer.ty = event.clientY + window.scrollY - originY;
  });
  hero.addEventListener('pointerleave', () => {
    pointer.tx = -9999;
    pointer.ty = -9999;
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', sync);
  sync();
}

/* --- Depth gauge and chrome theming --------------------------------------- */
// The gauge is a miniature of the page: its orange segment is the part of the
// descent currently on screen, and the readout is the depth at the bottom of
// that segment. The top bar takes the colour of the zone directly under it.

function instruments() {
  const topbar = document.querySelector('.topbar');
  const gauge = document.querySelector('.gauge');
  const zones = [...document.querySelectorAll('[data-depth-start]')];
  if (!topbar || !gauge || !zones.length) return;

  const cursor = gauge.querySelector('.gauge__cursor');
  const layers = gauge.querySelectorAll('.gauge__layer');
  const readouts = document.querySelectorAll('[data-depth]');
  const unit = readouts[0]?.dataset.unit ?? 'M';
  let shown = '';
  let chrome = '';
  let ticksFor = '';
  let queued = false;

  function drawTicks(doc, starts) {
    // Each layer needs its own nodes: inserting the same node into a second
    // layer would just move it out of the first.
    const make = () => {
      const ticks = document.createDocumentFragment();
      for (let i = 0; i <= 20; i++) {
        const tick = document.createElement('i');
        tick.style.top = `${i * 5}%`;
        ticks.append(tick);
      }
      for (const from of starts) {
        const tick = document.createElement('i');
        tick.dataset.zone = '';
        tick.style.top = `${(from / doc) * 100}%`;
        ticks.append(tick);
      }
      return ticks;
    };
    for (const layer of layers) layer.replaceChildren(make());
  }

  function update() {
    const scrollY = window.scrollY;
    const viewH = window.innerHeight;
    const doc = document.documentElement.scrollHeight;
    const starts = zones.map((zone) => zone.getBoundingClientRect().top + scrollY);

    if (ticksFor !== `${doc}|${starts}`) {
      ticksFor = `${doc}|${starts}`;
      drawTicks(doc, starts);
    }

    // Depth under the lowest point of the page on screen.
    const probe = Math.min(doc, scrollY + viewH);
    let depth = 0;
    zones.forEach((zone, i) => {
      const from = starts[i];
      const to = starts[i + 1] ?? doc;
      if (probe <= from) return;
      const start = Number(zone.dataset.depthStart);
      const span = Number(zone.dataset.depthEnd) - start;
      depth = start + span * clamp((probe - from) / (to - from), 0, 1);
    });
    const text = `${String(Math.round(depth)).padStart(4, '0')} ${unit}`;
    if (text !== shown) {
      shown = text;
      for (const readout of readouts) readout.textContent = text;
    }

    // Chrome follows the zone sitting just under the top bar.
    const hit = document.elementFromPoint(window.innerWidth / 2, topbar.getBoundingClientRect().bottom + 1);
    const name = hit?.closest('[data-chrome]')?.dataset.chrome;
    if (name && name !== chrome) {
      chrome = name;
      root.dataset.chrome = name;
    }

    // The gauge turns from ink to paper exactly where the first dark zone begins.
    const box = gauge.getBoundingClientRect();
    const along = (probe / doc) * 100;
    const cut = zones[1] ? ((starts[1] - scrollY - box.top) / box.height) * 100 : 200;
    const at = clamp(cut, 0, 100);
    cursor.style.top = `${(scrollY / doc) * 100}%`;
    cursor.style.height = `${along - (scrollY / doc) * 100}%`;
    cursor.classList.toggle('is-paper', cut <= along);
    if (layers.length === 2) {
      layers[0].style.clipPath = `inset(0 0 ${100 - at}% 0)`;
      layers[1].style.clipPath = `inset(${at}% 0 0 0)`;
    }
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  document.fonts?.ready.then(schedule);
  update();
}

/* --- Scroll reveals -------------------------------------------------------- */

function reveals() {
  const items = document.querySelectorAll('.reveal');
  if (still) return; // reduced motion: the stylesheet shows everything at once

  if (!('IntersectionObserver' in window)) {
    for (const item of items) item.classList.add('is-in');
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );
  for (const item of items) io.observe(item);
}

contourField(document.querySelector('.hero__field'));
instruments();
reveals();
