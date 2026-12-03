/* Campo de gravedad de la portada: la materia cae en espiral hacia el isotipo,
   se acelera cuando se abre la órbita y el puntero la desvía.
   Monocromo: el único punto naranja es el del logo. */
(function () {
  'use strict';
  var canvas = document.querySelector('[data-field]');
  var core = document.querySelector('[data-core]');
  var hero = document.querySelector('[data-hero]');
  if (!canvas || !core || !hero) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var GLYPHS = ['{', '}', '<', '>', '/', ';', '(', ')'];
  var w = 0, h = 0, cx = 0, cy = 0, hole = 100, reach = 600;
  var parts = [], visible = true, paused = false, raf = 0, last = 0;
  var base = 100, size = 1, wanted = 1, kick = 0; // el agujero se encoge junto con el logo
  var pointer = { x: -9999, y: -9999, k: 0, target: 0 };

  function spawn(p, anywhere) {
    p.r = anywhere ? hole + Math.random() * (reach - hole) : reach * (0.75 + Math.random() * 0.25);
    p.a = Math.random() * Math.PI * 2;
    p.size = 0.6 + Math.random() * 1.4;
    p.glyph = Math.random() < 0.1 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : '';
    p.light = 0.25 + Math.random() * 0.6;
    return p;
  }

  function resize() {
    var box = hero.getBoundingClientRect(), c = core.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = box.width; h = box.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = c.left - box.left + c.width / 2;
    cy = c.top - box.top + c.height / 2;
    base = core.offsetWidth * 0.58;
    wanted = size = hero.getAttribute('data-state') === 'orbita' ? recede() : 1;
    hole = base * size;
    reach = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, h - cy), hole * 2);
    var count = w < 700 ? 130 : 300;
    parts = [];
    for (var i = 0; i < count; i++) parts.push(spawn({}, true));
    draw(0);
  }

  function recede() { return parseFloat(getComputedStyle(core).getPropertyValue('--recede')) || 0.56; }

  function place(r, a) {
    var x = cx + Math.cos(a) * r;
    var y = cy + Math.sin(a) * r * 0.86;
    if (pointer.k > 0.01) {
      var dx = pointer.x - x, dy = pointer.y - y, d = Math.hypot(dx, dy);
      if (d < 190 && d > 1) {
        var pull = Math.pow(1 - d / 190, 2) * 46 * pointer.k;
        x += (dx / d) * Math.min(pull, d); y += (dy / d) * Math.min(pull, d);
      }
    }
    return [x, y];
  }

  function draw(dt) {
    ctx.clearRect(0, 0, w, h);
    size += (wanted - size) * Math.min(1, dt * 3.5);
    hole = base * size;
    kick *= Math.exp(-dt * 2.2);
    // Anillos de órbita, como en la portada de la marca
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(243,240,250,.075)';
    [1, 1.55, 2.35].forEach(function (m) {
      ctx.beginPath(); ctx.ellipse(cx, cy, hole * m, hole * m * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
    });
    pointer.k += (pointer.target - pointer.k) * Math.min(1, dt * 6);
    var depth = Math.max(0, Math.min(1, window.scrollY / Math.max(1, h)));
    var boost = 1 + depth * 5 + kick;
    ctx.lineCap = 'round';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var spin = 16 / Math.pow(p.r, 0.9);          // más cerca, más rápido
      p.a += spin * dt * boost;
      p.r -= (5 + 900 / p.r) * dt * boost;
      if (p.r <= hole) spawn(p, false);
      var near = (p.r - hole) / (hole * 0.5);       // se desvanece en el horizonte
      var alpha = p.light * Math.max(0, Math.min(1, near)) * Math.max(0.15, 1 - p.r / (reach * 1.15));
      var head = place(p.r, p.a);
      if (p.glyph) {
        ctx.fillStyle = 'rgba(201,196,218,' + (alpha * 0.85).toFixed(3) + ')';
        ctx.fillText(p.glyph, head[0], head[1]);
        continue;
      }
      var trail = Math.min(0.5, (10 + 2600 / p.r) / p.r);
      var mid = place(p.r + 0.6, p.a - trail / 2), tail = place(p.r + 1.2, p.a - trail);
      ctx.strokeStyle = 'rgba(243,240,250,' + alpha.toFixed(3) + ')';
      ctx.lineWidth = p.size;
      ctx.beginPath(); ctx.moveTo(tail[0], tail[1]); ctx.quadraticCurveTo(mid[0], mid[1], head[0], head[1]); ctx.stroke();
    }
  }

  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    draw(dt);
    raf = requestAnimationFrame(loop);
  }
  function sync() {
    var run = visible && !paused && !calm.matches && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  hero.addEventListener('bhc:motion', function (e) { paused = e.detail.paused; sync(); });
  hero.addEventListener('bhc:orbit', function (e) {
    wanted = e.detail.open ? recede() : 1;
    if (calm.matches || paused) { size = wanted; draw(0); return; }
    kick = e.detail.open ? 7 : 3;
  });
  hero.addEventListener('pointermove', function (e) {
    var b = hero.getBoundingClientRect();
    pointer.x = e.clientX - b.left; pointer.y = e.clientY - b.top; pointer.target = 1;
  }, { passive: true });
  hero.addEventListener('pointerleave', function () { pointer.target = 0; });
  hero.addEventListener('pointercancel', function () { pointer.target = 0; });
  hero.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') pointer.target = 0; });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[en.length - 1].isIntersecting; sync(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', sync);
  calm.addEventListener('change', function () { draw(0); sync(); });

  var timer = 0;
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () { clearTimeout(timer); timer = setTimeout(resize, 120); }).observe(hero);
  } else {
    window.addEventListener('resize', resize);
  }
  resize();
  sync();
})();
