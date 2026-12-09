/* Órbita de trabajos: el logo retrocede y los trabajos salen a girar a su
   alrededor como un disco de acreción. Cada uno abre su "cómo se hizo".
   Direcciones: #trabajos abre la órbita y #trabajo-nombre abre un trabajo. */
(function () {
  'use strict';
  var t = (window.BHC && window.BHC.t) || function (k) { return k; };
  var track = (window.BHC && window.BHC.track) || function () {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var hero = $('[data-hero]');
  var stage = hero && $('[data-stage]', hero);
  if (!stage) return;
  var list = $('[data-works]', stage);
  var mark = $('[data-core]', stage);
  var orbs = $$('[data-orb]', list);
  var trail = $('[data-path] path', stage);
  var toggle = $('[data-motion-toggle]', hero);
  var status = $('[data-orbit-status]', hero);
  var cases = $$('[data-case]');
  if (!orbs.length) return;

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TAU = Math.PI * 2;
  var STEP = TAU / orbs.length;
  var SPEED = TAU / 40;           // una vuelta cada 40 segundos
  var OPEN = 1.5, CLOSE = 0.55;   // segundos que tarda en salir y en volver
  var CARD = 1.15, STAGGER = 0.14;

  var geo = { rx: 0, ry: 0, tilt: 0, min: 0.64, back: 0.6 };
  var open = false, progress = 0, phase = 0, speed = 0, goal = null, holdUntil = 0;
  var userPaused = false, hovering = false, focused = false, drag = null, swallowClick = false;
  var inView = true, raf = 0, last = 0;
  var current = null, pushed = false;

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { return t >= 1 ? 1 : (1 - Math.pow(2, -8 * t)) / (1 - Math.pow(2, -8)); };

  /* Punto de la órbita inclinada. d: 1 al frente, -1 al fondo.
     geo.back acorta el arco del fondo para que los trabajos crucen por detrás del logo. */
  function at(angle, rx, ry) {
    var d = Math.sin(angle), k = geo.back;
    var x = Math.cos(angle) * rx, y = ry * (d * (1 + k) / 2 + d * d * (1 - k) / 2);
    var c = Math.cos(geo.tilt), s = Math.sin(geo.tilt);
    return { x: x * c - y * s, y: x * s + y * c, d: d, scale: geo.min + (1 - geo.min) * (d + 1) / 2 };
  }

  /* La órbita más grande en la que ningún trabajo se sale de la pantalla */
  function measure() {
    var W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return;
    var narrow = W < 700;
    var byHeight = (H * (narrow ? 0.34 : 0.39) - 56) * 1.6;
    var cw = Math.round(clamp(Math.min(narrow ? W * 0.5 : W * 0.28, byHeight), 132, 370));
    list.style.setProperty('--orb-w', cw + 'px');
    var ch = orbs[0].offsetHeight;
    geo.min = narrow ? 0.66 : 0.62;
    geo.tilt = (narrow ? -5 : -7) * Math.PI / 180;
    var margin = 8;
    var rx = Math.min(W / 2, narrow ? W / 2 : cw * 1.6);
    var ry = Math.min(H / 2, narrow ? H * 0.4 : rx * 0.5);
    // media altura que tendrá el dibujo del logo una vez que retroceda
    var logo = mark.offsetWidth * (parseFloat(getComputedStyle(mark).getPropertyValue('--recede')) || 0.56) * 0.268;
    // el trabajo del fondo baja hasta cubrirse con la mitad superior del logo
    var depth = logo * 0.25 + ch * geo.min / 2;
    for (var guard = 0; guard < 90; guard++) {
      geo.back = clamp(depth / (ry * Math.cos(geo.tilt)), 0.34, 1);
      var wide = false, tall = false;
      for (var i = 0; i < 72; i++) {
        var q = at(i / 72 * TAU, rx, ry);
        if (Math.abs(q.x) + cw * q.scale / 2 > W / 2 - margin) wide = true;
        if (Math.abs(q.y) + ch * q.scale / 2 > H / 2 - margin) tall = true;
      }
      if (!wide && !tall) break;
      if (wide) rx *= 0.97;
      if (tall) ry *= 0.97;
    }
    geo.rx = rx; geo.ry = ry;
    if (trail) {
      var points = [];
      for (var n = 0; n < 96; n++) {
        var o = at(n / 96 * TAU, rx, ry);
        points.push((W / 2 + o.x).toFixed(1) + ' ' + (H / 2 + o.y).toFixed(1));
      }
      trail.setAttribute('d', 'M' + points.join('L') + 'Z');
    }
  }

  function paint() {
    orbs.forEach(function (el, i) {
      var local = clamp((progress * OPEN - i * STAGGER) / CARD, 0, 1);
      var e = ease(local);
      // salen del centro en espiral hasta su lugar en la órbita
      var q = at(Math.PI / 2 + phase + i * STEP - (1 - e) * 2.6, geo.rx * e, geo.ry * e);
      var scale = q.scale * (0.3 + 0.7 * e);
      el.style.transform = 'translate3d(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px,0) scale(' + scale.toFixed(3) + ')';
      el.style.opacity = Math.min(1, local * 4).toFixed(3);
      // por delante o por detrás del logo (que está en la capa 10)
      el.style.zIndex = q.d >= -0.05 ? 12 + Math.round((q.d + 1) * 20) : 1 + Math.round((q.d + 1) * 8);
      el.style.setProperty('--shade', ((1 - q.d) / 2 * 0.4).toFixed(3));
    });
  }

  function targetSpeed(now) {
    var still = !open || userPaused || hovering || focused || drag || current || calm.matches || now < holdUntil;
    return still ? 0 : SPEED;
  }

  function loop(now) {
    var dt = clamp((now - last) / 1000 || 0, 0, 0.05);
    last = now;
    if (open && progress < 1) progress = Math.min(1, progress + dt / OPEN);
    if (!open && progress > 0) progress = Math.max(0, progress - dt / CLOSE);
    if (goal !== null) {
      phase += (goal - phase) * Math.min(1, dt * 8);
      speed = 0;
      if (Math.abs(goal - phase) < 0.003) { phase = goal; goal = null; }
    } else if (!drag) {
      speed += (targetSpeed(now) - speed) * Math.min(1, dt * (hovering || focused ? 9 : 2.4));
      phase += speed * dt;
    }
    paint();
    raf = 0;
    if (!open && progress === 0) { hero.classList.remove('is-live'); return; }
    var settled = progress === 1 && goal === null && !drag && Math.abs(speed) < 0.002 && (userPaused || calm.matches || current);
    if (!settled) wake(true);
  }

  function wake(keepClock) {
    if (raf || !inView || document.hidden) return;
    if (!keepClock) last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function sleep() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function setOpen(value, instant) {
    if (value === open) return;
    open = value;
    hero.setAttribute('data-state', value ? 'orbita' : 'reposo');
    goal = null; drag = null; holdUntil = 0; hovering = false; focused = false;
    if (value) {
      hero.classList.add('is-live');
      measure();
      phase = 0;
      speed = calm.matches ? 0 : SPEED * 5; // entra con impulso y se asienta
    }
    if (instant || calm.matches) {
      progress = value ? 1 : 0;
      if (!value) hero.classList.remove('is-live');
    }
    if (status) status.textContent = value ? t('orbit.status', { n: orbs.length }) : '';
    hero.dispatchEvent(new CustomEvent('bhc:orbit', { detail: { open: value } }));
    paint();
    wake();
  }

  /* ---------- Girar a mano ---------- */
  function turn(dir) {
    var k = Math.round((goal !== null ? goal : phase) / STEP);
    var next = (k - dir) * STEP;
    holdUntil = performance.now() + 6000;
    if (calm.matches) { phase = next; goal = null; } else goal = next;
    var front = ((-(k - dir)) % orbs.length + orbs.length) % orbs.length;
    if (status) status.textContent = t('orbit.front', { name: $('.orb__name', orbs[front]).textContent });
    paint();
    wake();
  }
  $$('[data-turn]', hero).forEach(function (b) {
    b.addEventListener('click', function () { turn(Number(b.getAttribute('data-turn'))); });
  });

  function bringToFront(i) {
    var base = -i * STEP;
    var next = base + Math.round((phase - base) / TAU) * TAU;
    if (calm.matches) { phase = next; goal = null; paint(); } else goal = next;
    wake();
  }

  orbs.forEach(function (el, i) {
    var link = $('a', el);
    link.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; wake(); } });
    link.addEventListener('pointerleave', function () { hovering = false; wake(); });
    link.addEventListener('focus', function () {
      var visible = false;
      try { visible = link.matches(':focus-visible'); } catch (err) { visible = true; }
      if (open && visible) { focused = true; bringToFront(i); }
    });
    link.addEventListener('blur', function () { focused = false; wake(); });
  });

  stage.addEventListener('pointerdown', function (e) {
    if (!open || e.button !== 0) return;
    drag = { id: e.pointerId, start: e.clientX, x: e.clientX, t: e.timeStamp, v: 0, moved: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.abs(e.clientX - drag.start) > 8) { drag.moved = true; goal = null; stage.classList.add('is-dragging'); }
    if (!drag.moved) return;
    var step = -(e.clientX - drag.x) / Math.max(140, geo.rx * 1.2);
    var dt = (e.timeStamp - drag.t) / 1000;
    phase += step;
    if (dt > 0) drag.v = step / dt;
    drag.x = e.clientX; drag.t = e.timeStamp;
    paint();
    wake();
  }, { passive: true });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      // si el dedo se detuvo antes de soltar, no hay impulso
      speed = calm.matches || e.timeStamp - drag.t > 90 ? 0 : clamp(drag.v, -3, 3);
      swallowClick = true;
      setTimeout(function () { swallowClick = false; }, 60);
    }
    drag = null;
    stage.classList.remove('is-dragging');
    wake();
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  stage.addEventListener('click', function (e) {
    if (swallowClick) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  if (toggle) {
    toggle.hidden = calm.matches;
    toggle.addEventListener('click', function () {
      userPaused = !userPaused;
      if (userPaused) speed = 0;
      toggle.setAttribute('aria-pressed', String(userPaused));
      toggle.setAttribute('aria-label', t(userPaused ? 'motion.resume' : 'motion.pause'));
      hero.dispatchEvent(new CustomEvent('bhc:motion', { detail: { paused: userPaused } }));
      wake();
    });
  }

  /* ---------- Vista "cómo se hizo" ---------- */
  function orbFor(dlg) {
    return orbs.filter(function (o) { return o.getAttribute('data-orb') === dlg.getAttribute('data-case'); })[0];
  }
  function stopClosing(dlg) {
    if (!dlg.closing) return;
    dlg.closing.onfinish = null;
    dlg.closing.cancel();
    dlg.closing = null;
  }
  function closeCase(animate) {
    var dlg = current;
    if (!dlg) return;
    current = null;
    stopClosing(dlg);
    if (animate && !calm.matches && dlg.animate) {
      dlg.closing = dlg.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      dlg.closing.onfinish = function () { var a = dlg.closing; dlg.close(); if (a) a.cancel(); dlg.closing = null; };
    } else {
      dlg.close();
    }
    wake();
  }
  function openCase(dlg, animate) {
    if (current === dlg) return;
    if (current) closeCase(false);
    stopClosing(dlg);
    var orb = orbFor(dlg);
    var from = orb && $('a', orb).getBoundingClientRect();
    current = dlg;
    track('Trabajo abierto: ' + dlg.getAttribute('data-case'));
    if (typeof dlg.showModal !== 'function') dlg.setAttribute('open', '');
    else if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    var note = $('[data-shared]', dlg);
    if (note) note.textContent = '';
    // el trabajo se acerca desde su lugar en la órbita hasta llenar la pantalla
    if (animate && !calm.matches && dlg.animate) {
      var seen = from && from.width && from.bottom > 0 && from.top < window.innerHeight;
      var start = seen
        ? 'translate(' + (from.left + from.width / 2 - window.innerWidth / 2) + 'px,' + (from.top + from.height / 2 - window.innerHeight / 2) + 'px) scale(' + Math.max(0.24, from.width / window.innerWidth) + ')'
        : 'scale(.94)';
      dlg.animate([{ opacity: 0, transform: start }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
  }

  function leaveCase() {
    if (pushed) { history.back(); return; }
    history.replaceState(null, '', '#trabajos');
    route(false);
  }

  function route(first) {
    var hash = location.hash;
    var match = /^#trabajo-([a-z]+)$/.exec(hash);
    var dlg = match && document.getElementById('trabajo-' + match[1]);
    if (dlg) {
      if (!current && !first) pushed = true;
      var wasOpen = open;
      setOpen(true, true);
      openCase(dlg, !first && wasOpen);
      return;
    }
    pushed = false;
    closeCase(true);
    if (hash === '#trabajos') setOpen(true);
    else if (hash === '' || hash === '#inicio') setOpen(false);
  }
  window.addEventListener('popstate', function () { route(false); });
  window.addEventListener('hashchange', function () { route(false); });

  cases.forEach(function (dlg) {
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); leaveCase(); });
    // si el navegador la cierra por su cuenta, la dirección se pone al día
    dlg.addEventListener('close', function () {
      if (current === dlg && !dlg.open) { current = null; leaveCase(); }
    });
    $('[data-case-close]', dlg).addEventListener('click', leaveCase);
    var next = $('[data-case-go]', dlg);
    if (next) next.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      history.replaceState(null, '', next.getAttribute('href'));
      route(false);
    });
    var share = $('[data-share]', dlg), note = $('[data-shared]', dlg);
    if (share && note) share.addEventListener('click', function () {
      var url = location.href;
      var manual = function () { note.textContent = url; };
      if (!navigator.clipboard) { manual(); return; }
      navigator.clipboard.writeText(url).then(function () { note.textContent = t('share.copied'); }, manual);
    });
  });

  // "Quiero algo así": se cierra la vista antes de que el cotizador baje a su sección
  document.addEventListener('click', function (e) {
    if (!current || !e.target.closest('[data-case] [data-quote]')) return;
    pushed = false;
    history.replaceState(null, '', '#cotizar');
    closeCase(false);
  }, true);

  /* ---------- Abrir y volver ---------- */
  var openButton = $('[data-open-works]', hero), closeButton = $('[data-close-works]', hero);
  $$('a[href="#trabajos"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      setOpen(true);
      // con teclado, el foco pasa al primer trabajo porque el botón desaparece
      if (a === openButton && e.detail === 0) setTimeout(function () { $('a', orbs[0]).focus({ preventScroll: true }); }, 60);
    });
  });
  if (closeButton) closeButton.addEventListener('click', function (e) {
    setOpen(false);
    if (e.detail === 0) setTimeout(function () { openButton.focus({ preventScroll: true }); }, 300);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented || current || !open || !hero.contains(document.activeElement)) return;
    history.replaceState(null, '', '#inicio');
    setOpen(false);
    setTimeout(function () { openButton.focus({ preventScroll: true }); }, 300);
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      if (inView) wake(); else sleep();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) sleep(); else wake(); });
  calm.addEventListener('change', function () {
    if (toggle) toggle.hidden = calm.matches;
    if (calm.matches) { speed = 0; goal = null; if (open) progress = 1; paint(); } else wake();
  });
  var refit = function () { if (open) { measure(); paint(); } };
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(stage);
  else window.addEventListener('resize', refit);

  route(true);
})();
