// Case study v4 (css/case-study-v4.css): the hero's dot halo, the fixed contents list, and the scroll reveals.

// ---- the hero's dot halo: a grid of dots that swell into a soft ring around the screenshot ----
(function () {
  var cv = document.querySelector('.kb-hero__mosaic');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  function draw() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var step = 11, cx = w / 2, cy = h / 2, rx = w / 2, ry = h / 2;
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }   // the same dots on every visit
    for (var y = step / 2; y < h; y += step) {
      for (var x = step / 2; x < w; x += step) {
        var d = Math.sqrt(Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2));   // 0 centre … 1 edge
        var ring = Math.exp(-Math.pow((d - 0.5) / 0.2, 2));                            // strongest on the ring
        var k = ring * (0.45 + 0.55 * rnd());
        if (k < 0.08) continue;
        ctx.fillStyle = 'rgba(91, 63, 166, ' + (0.12 + 0.5 * k).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, 0.5 + 1.7 * k, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  draw();
  var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 150); });
})();

// ---- contents: shows once the chapters start, and marks the chapter you're reading ----
(function () {
  var toc = document.querySelector('.kb-toc');
  if (!toc) return;
  var links = [].slice.call(toc.querySelectorAll('a'));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var first = secs[0], end = document.querySelector('.kb-next');
  var queued = false;
  function update() {
    queued = false;
    var mid = innerHeight * 0.45;
    var on = first.getBoundingClientRect().top < innerHeight * 0.6 && (!end || end.getBoundingClientRect().top > mid);
    toc.classList.toggle('is-on', on);
    var cur = 0;
    secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < mid) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('is-active', i === cur); });
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  addEventListener('load', update);   // after the browser restores the scroll position
  update();
})();

// ---- scroll reveals: each kind of block arrives in its own way ----
// [selector, animation, stagger between siblings arriving together (ms), extra delay (ms)]
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var PLAN = [
    ['.kb-hero__media', 'soft', 0, 0],
    ['.kb-hero__client', 'rise', 0, 120],
    ['.kb-hero__summary, .kb-hero__title, .kb-hero__meta', 'rise', 110, 220],
    ['.kb-lead__statement', 'soft', 0, 0],                   // the lead line: a slow blur-in
    ['.kb-lead .kb-text', 'rise', 0, 200],
    ['.kb-collage', 'rise', 0, 150],                         // (the fan itself follows the scroll, below)
    ['.kb-label', 'rise', 0, 0],
    ['.kb-steps', 'rise', 0, 100],                           // (the cards spread with the scroll, below)
    ['.kb-title', 'rise', 0, 0],
    ['.kb-prose .kb-text', 'rise', 0, 120],
    ['.kb-subtitle', 'rise', 0, 80],
    ['.kb-sub .kb-text, .kb-sub .kb-chip', 'rise', 0, 180],
    ['.kb-grid--2 > .kb-cell', 'wipe', 140, 0],              // screenshots wipe up
    ['.kb-grid--3 > .kb-cell', 'lift', 120, 0],
    ['.kb-ba__tag', 'rise', 0, 0],
    ['.kb-ba__before, .kb-ba .kb-grid--fill > .kb-cell', 'lift', 140, 80],
    ['.kb-stat', 'lift', 120, 0],
    ['.kb-impact', 'grow', 0, 0],                            // the dark card grows in
    ['.kb-impact > *', 'rise', 140, 350],
    ['.kb-map', 'wipe', 0, 0],
    ['.kb-stage', 'lift', 110, 0],
    ['.kb-hyp', 'lift', 140, 0],
    ['.kb-rejected', 'lift', 0, 0],
    ['.kb-chip--center', 'rise', 0, 150],
    ['.kb-persona', 'grow', 0, 0],
    ['.kb-point', 'lift', 120, 0],
    ['.kb-tabs', 'rise', 0, 0],
    ['.kb-wf li', 'lift', 70, 0],
    ['.kb-set', 'lift', 0, 0],
    ['.kb-viewer', 'lift', 0, 0],
    ['.kb-feedback', 'rise', 0, 0],
    ['.kb-table-wrap, .kb-ph, .kb-note, .kb-text--center', 'rise', 0, 0],
    ['.kb-panels', 'lift', 0, 120],                             // hypotheses lift in, their highlights sweep
    ['.kb-learning__text', 'soft', 0, 100],
    ['.kb-learning .kb-text', 'rise', 0, 250],
    ['.kb-proj, .kb-next__actions', 'lift', 140, 0],
    ['.kb-home-chips li', 'pop', 50, 150],                  // home: skills pop in one by one
    ['.kb-home-cards .proj', 'lift', 160, 0],               // home: project cards
    ['.kb-home-lede', 'rise', 0, 120],
    ['.kb-fact', 'lift', 120, 0],
    ['.kb-fact li', 'slide', 60, 200],                      // home: each row slides in
    ['.kb-home-mail, .kb-home-socials', 'rise', 120, 250]
  ];
  var items = [];
  PLAN.forEach(function (p) {
    document.querySelectorAll(p[0]).forEach(function (el) {
      if (el.dataset.sa) return;
      el.dataset.sa = p[1];
      el.classList.add('sa-pre');
      items.push({ el: el, step: p[2], base: p[3] });
    });
  });
  // a position check rather than an observer, so fast scrolls and jump links never leave a block hidden
  var pending = items.slice();
  function check() {
    var line = innerHeight * 0.9, counts = new Map();
    pending = pending.filter(function (it) {
      if (it.el.getBoundingClientRect().top > line) return true;
      var g = it.el.parentElement, n = counts.get(g) || 0;
      counts.set(g, n + 1);
      it.el.style.setProperty('--sa-d', (it.base + Math.min(n, 5) * it.step) + 'ms');
      it.el.classList.remove('sa-pre');
      it.el.classList.add('sa-in');
      return false;
    });
  }
  var queued = false;
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; check(); }); } }, { passive: true });
  addEventListener('resize', check);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check); else check();
})();

// ---- scroll-linked motion: values that follow the scroll position, written as CSS custom properties ----
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  // 0 when the element's top is at `from` (a fraction of the window height), 1 when it reaches `to`
  function prog(el, from, to) { var t = el.getBoundingClientRect().top / innerHeight; return clamp((from - t) / (from - to)); }

  var bar = document.createElement('div'); bar.className = 'kb-progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  var hero = document.querySelector('.kb-hero');
  var lead = document.querySelector('.kb-lead__statement');
  var collage = document.querySelector('.kb-collage');
  var steps = document.querySelector('.kb-steps');
  var impacts = [].slice.call(document.querySelectorAll('.kb-impact'));
  var frames = [].slice.call(document.querySelectorAll('.kb-grid--2 .kb-frame, .kb-map .kb-frame, .kb-grid--fill .kb-frame, .kb-ba__before .kb-frame, .kb-set .kb-frame'));

  // split the solid titles into words, so they can light up one after another
  var titles = [].slice.call(document.querySelectorAll('.kb-title:not(.kb-grad), .kb-learning__text')).map(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map(function (w) { return '<span class="kb-w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    return { el: h, words: [].slice.call(h.querySelectorAll('.kb-w')) };
  });

  var queued = false;
  function frame() {
    queued = false;
    var max = root.scrollHeight - innerHeight;
    bar.style.setProperty('--rp', max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (hero) { var h = hero.getBoundingClientRect(); hero.style.setProperty('--hp', clamp(-h.top / h.height).toFixed(4)); }
    if (lead) lead.style.setProperty('--lp', prog(lead, 1, 0.1).toFixed(4));
    if (collage) collage.style.setProperty('--fan', prog(collage, 0.95, 0.5).toFixed(4));
    if (steps) steps.style.setProperty('--spread', prog(steps, 0.95, 0.55).toFixed(4));
    impacts.forEach(function (im) { im.style.setProperty('--ip', prog(im, 0.95, 0.35).toFixed(4)); });
    frames.forEach(function (f) { f.style.setProperty('--gp', prog(f, 1, 0.6).toFixed(4)); });
    titles.forEach(function (t) {
      var p = prog(t.el, 0.9, 0.5), n = t.words.length;
      t.words.forEach(function (w, i) { w.style.opacity = (0.16 + 0.84 * clamp(p * (n + 2) - i)).toFixed(3); });
    });
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  addEventListener('load', ask);
  frame();
})();

// ---- the page grid: big squares (about 3.5 across the window) with faint lines,
//      and a small plus on every other crossing, alternating along rows and columns ----
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'kb-bg-grid'); svg.setAttribute('aria-hidden', 'true');
  document.body.prepend(svg);
  function build() {
    var W = document.documentElement.clientWidth, H = document.documentElement.scrollHeight;
    var c = W / 3.5, t = 2 * c, a = 6;                       // c: one square; t: the repeating tile (2 × 2 squares); a: plus arm
    var x0 = (W / 2) % c;                                     // a line runs down the middle, so the grid sits centred
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.style.height = H + 'px';
    var p = [0.5 * c, 1.5 * c];                              // the two line positions inside the tile
    var plus = function (x, y) { return 'M' + (x - a) + ' ' + y + 'h' + (2 * a) + 'M' + x + ' ' + (y - a) + 'v' + (2 * a); };
    svg.innerHTML =
      '<defs><pattern id="kbGrid" patternUnits="userSpaceOnUse" width="' + t + '" height="' + t + '" x="' + (x0 - 0.5 * c) + '" y="' + (-0.5 * c) + '">' +
        '<path class="kb-bg-grid__line" d="M0 ' + p[0] + 'H' + t + 'M0 ' + p[1] + 'H' + t + 'M' + p[0] + ' 0V' + t + 'M' + p[1] + ' 0V' + t + '"/>' +
        '<path class="kb-bg-grid__plus" d="' + plus(p[0], p[0]) + plus(p[1], p[1]) + '"/>' +
      '</pattern></defs><rect width="100%" height="100%" fill="url(#kbGrid)"/>';
  }
  build();
  var t; function later() { clearTimeout(t); t = setTimeout(build, 120); }
  addEventListener('resize', later); addEventListener('load', build);
  if ('ResizeObserver' in window) new ResizeObserver(later).observe(document.body);   // the page grows as images load
})();

// ---- the bottom edge: content blurs and fades as it scrolls out under the window's bottom edge (css: .kb-edge) ----
(function () {
  var edge = document.createElement('div'); edge.className = 'kb-edge'; edge.setAttribute('aria-hidden', 'true');
  edge.innerHTML = '<i></i><i></i><i></i>';
  document.body.appendChild(edge);
})();

// ---- nav: a white thumb slides to the link you're on. On the home page it follows the section you're reading ----
(function () {
  var pill = document.querySelector('.kb-nav__pill');
  var thumb = pill && pill.querySelector('.kb-nav__thumb');
  if (!thumb) return;
  var links = [].slice.call(pill.querySelectorAll('a'));
  var spy = pill.hasAttribute('data-spy');
  var secs = spy ? links.map(function (a) { return document.querySelector(a.getAttribute('href')); }) : [];
  var current = null;
  function place(a) {
    if (a === current) return;
    current = a;
    links.forEach(function (l) { l.classList.toggle('is-active', l === a); });
    if (!a) { thumb.style.opacity = '0'; return; }
    thumb.style.opacity = '1';
    thumb.style.left = a.offsetLeft + 'px';
    thumb.style.width = a.offsetWidth + 'px';
  }
  function update() {
    if (!spy) { place(pill.querySelector('a.is-active')); return; }
    var on = null, line = innerHeight * 0.4;
    secs.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top < line) on = links[i]; });
    place(on);
  }
  var queued = false;
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; update(); }); } }, { passive: true });
  addEventListener('resize', function () { var c = current; current = null; place(c); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { var c = current; current = null; place(c); });
  update();
})();

// ---- home cards: tilt towards the cursor; the right-hand column floats up out of step with the scroll ----
(function () {
  var cards = [].slice.call(document.querySelectorAll('.kb-home-cards .proj'));
  if (!cards.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (matchMedia('(hover: hover)').matches) {
    cards.forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.classList.add('is-tilting');
        c.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
        c.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', function () {
        c.classList.remove('is-tilting');
        c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
      });
    });
  }
  var wide = matchMedia('(min-width: 761px)');
  var queued = false;
  var grid = cards[0].parentElement;
  // one offset for the whole right column (so the gap between its cards stays even). It starts 120px lower than
  // the left column and rises to 40px above it as the grid scrolls through the window, and it eases towards that
  // target instead of locking to the scroll, so it trails a little behind: an asynchronous, floaty column
  var cur = null, raf = 0;
  function target() {
    if (!wide.matches) return 0;
    var r = grid.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
    return 120 - p * 160;
  }
  function apply(v) { cards.forEach(function (c, i) { c.style.setProperty('--par', i % 2 ? v.toFixed(1) + 'px' : '0px'); }); }
  function step() {
    var t = target();
    cur = cur === null ? t : cur + (t - cur) * 0.1;
    apply(cur);
    raf = Math.abs(t - cur) > 0.3 ? requestAnimationFrame(step) : 0;
  }
  function frame() { queued = false; if (!raf) raf = requestAnimationFrame(step); }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame);
  frame();
})();

// ---- case study stage cards: the right-hand column drifts a little out of step with the scroll (a lighter version of the home cards) ----
(function () {
  var cards = [].slice.call(document.querySelectorAll('.kb-stages .kb-stage'));
  if (!cards.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var wide = matchMedia('(min-width: 641px)');
  var grid = cards[0].parentElement;
  var queued = false, cur = null, raf = 0;
  function target() {
    if (!wide.matches) return 0;
    var r = grid.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
    return 44 - p * 76;   // starts 44px lower than the left column, ends 32px higher
  }
  function apply(v) { cards.forEach(function (c, i) { c.style.setProperty('--par', i % 2 ? v.toFixed(1) + 'px' : '0px'); }); }
  function step() {
    var t = target();
    cur = cur === null ? t : cur + (t - cur) * 0.1;
    apply(cur);
    raf = Math.abs(t - cur) > 0.3 ? requestAnimationFrame(step) : 0;
  }
  function frame() { queued = false; if (!raf) raf = requestAnimationFrame(step); }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame);
  frame();
})();
