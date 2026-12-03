// The background grid as large tiles that answer the cursor one at a time.
// The tile under the pointer lifts off the grid (fill, lit top edge, soft shadow) and settles back
// slowly, so a sweep leaves a short trail of raised tiles. On case-study heroes a tap or click also
// flips the tiles in a wave that spreads out from that point; the home page has that turned off.
// The tile size is the --tile custom property (css/style.css), shared with .grid-bg.
// Colours come from the --pixel-core / --pixel-trail / --pixel-hot custom properties on the canvas,
// so every page (or hero) can set its own.

function initPixels(hero, canvas, { tap = true } = {}) {
  if (!hero || !canvas) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);

  // read the token colours once (works for hex, rgb(), named: the canvas normalises them)
  const probe = document.createElement('canvas').getContext('2d');
  const cs = getComputedStyle(canvas);
  const token = (name, fallback) => {
    probe.fillStyle = fallback;
    const v = cs.getPropertyValue(name).trim();
    if (v) probe.fillStyle = v;
    const hex = probe.fillStyle;
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const core = token('--pixel-core', '#e8610c');
  const trail = token('--pixel-trail', '#d93a7e');
  const hot = token('--pixel-hot', '#ffffff');       // the small bright centre of the brightest pixels
  const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
  let CELL = 112;

  let w = 0, h = 0, cols = 0, rows = 0, lift = new Float32Array(0), flip = new Float32Array(0);
  const rings = [];
  let pointer = null, running = false;

  function resize() {
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CELL = parseFloat(cs.getPropertyValue('--tile')) || 112;
    cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL);
    lift = new Float32Array(cols * rows); flip = new Float32Array(cols * rows);
  }
  new ResizeObserver(resize).observe(hero);
  resize();

  const tileAt = (x, y) => {
    const c = Math.floor(x / CELL), r = Math.floor(y / CELL);
    return c >= 0 && c < cols && r >= 0 && r < rows ? r * cols + c : -1;
  };

  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

  hero.addEventListener('pointermove', (e) => {
    const rect = hero.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    // check points between samples so a fast sweep doesn't skip tiles
    if (pointer) {
      const steps = Math.ceil(Math.hypot(x - pointer.x, y - pointer.y) / (CELL / 2));
      for (let s = 1; s < steps; s++) {
        const i = tileAt(pointer.x + ((x - pointer.x) * s) / steps, pointer.y + ((y - pointer.y) * s) / steps);
        if (i >= 0) lift[i] = Math.max(lift[i], 0.6);
      }
    }
    pointer = { x, y };
    wake();
  });
  hero.addEventListener('pointerleave', () => { pointer = null; wake(); });
  if (tap) hero.addEventListener('pointerdown', (e) => {
    const rect = hero.getBoundingClientRect();
    rings.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, t: 0, done: new Set() });
    wake();
  });

  function tile(c, r, v, f) {
    const gap = 3, size = CELL - gap * 2;
    const sx = f > 0 ? Math.max(0.04, Math.abs(Math.cos((1 - f) * Math.PI))) : 1;   // flip: the tile turns edge-on and back
    const tw = size * sx, x = c * CELL + gap + (size - tw) / 2, y = r * CELL + gap;
    const a = Math.max(v, Math.sin(f * Math.PI));
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${0.22 * a})`; ctx.shadowBlur = 18 * a; ctx.shadowOffsetY = 10 * a;
    ctx.fillStyle = rgba(f > 0 && f < 0.5 ? trail : core, 0.5 * a);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y - 7 * a, tw, size, 10) : ctx.rect(x, y - 7 * a, tw, size); ctx.fill();
    ctx.restore();
    ctx.fillStyle = rgba(hot, 0.55 * a);
    ctx.fillRect(x + 10 * sx, y - 7 * a, Math.max(0, tw - 20 * sx), 1.5);            // light catching the top edge
  }

  let prev = 0;
  function frame(now) {
    const dt = Math.min((now - (prev || now)) / 1000, 0.05); prev = now;

    // click wave: each tile starts its flip as the wave reaches its centre
    for (let k = rings.length - 1; k >= 0; k--) {
      const ring = rings[k];
      ring.t += dt;
      const radius = ring.t * 700;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (!ring.done.has(i) && Math.hypot((c + 0.5) * CELL - ring.x, (r + 0.5) * CELL - ring.y) < radius) { ring.done.add(i); flip[i] = 1; }
        }
      }
      if (ring.done.size === cols * rows || ring.t > 4) rings.splice(k, 1);
    }

    ctx.clearRect(0, 0, w, h);
    const held = pointer ? tileAt(pointer.x, pointer.y) : -1;
    let alive = rings.length > 0;
    for (let i = 0; i < lift.length; i++) {
      if (i === held) lift[i] += (1 - lift[i]) * Math.min(1, dt * 14);              // quick to rise
      else lift[i] *= Math.pow(0.08, dt);                                           // slow to settle
      if (flip[i] > 0) flip[i] = Math.max(0, flip[i] - dt / 0.6);
      if (lift[i] < 0.01 && flip[i] === 0 && i !== held) { lift[i] = 0; continue; }
      if (flip[i] > 0 || i !== held || lift[i] < 0.995) alive = true;
      tile(i % cols, Math.floor(i / cols), lift[i], flip[i]);
    }

    if (alive) requestAnimationFrame(frame); else { running = false; prev = 0; }
  }
}

initPixels(document.getElementById('hero'), document.querySelector('#hero .grid-lit'), { tap: false });
initPixels(document.querySelector('.cs-hero-full'), document.querySelector('.cs-hero-full .grid-lit'));
