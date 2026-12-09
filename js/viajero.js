/* El logo es la mascota del sitio: sigue el cursor, mira con su punto naranja, brinca con los clics,
   recorre las secciones al ritmo del scroll y se asoma por la orilla cuando no tiene sitio.
   También se puede agarrar y soltar donde se quiera (ahí se queda hasta tocarla dos veces), lanzar
   para que rebote en los bordes, guía hacia el botón que sigue en el cotizador, duerme si nadie la
   toca y festeja cuando llega un pedido.
   Es decorativo (no recibe clics ni lo anuncian los lectores de pantalla). */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { return t * t * (3 - 2 * t); };

  var root = document.documentElement;
  var t = (window.BHC && window.BHC.t) || function (k) { return k; };
  var metric = (window.BHC && window.BHC.track) || function () {};
  var hero = $('[data-hero]'), mark = $('[data-core]'), headLogo = $('.top__logo img'), header = $('[data-top]');
  var track = $('[data-track]'), quote = $('.quote'), summary = $('.summary'), orbit = $('.summary .orbit');
  var faq = $('.faq'), faqSide = $('.faq__side'), closing = $('.close');
  if (!hero || !mark || !headLogo || !track || !summary || !faqSide || !closing) return;

  var calmQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wideQ = window.matchMedia('(min-width: 961px)');
  var paused = false;
  var calm = function () { return calmQ.matches || paused; };

  /* ---------- El logo y su estela ---------- */
  var BASE = 560;
  var brackets = '<path d="M33 27.8 A42 42 0 0 0 18.6 52.7 L10 60 L18.6 67.3 A42 42 0 0 0 33 92.2"/><path d="M87 27.8 A42 42 0 0 1 101.4 52.7 L110 60 L101.4 67.3 A42 42 0 0 1 87 92.2"/>';
  // Las dos versiones oficiales del isotipo: para fondo oscuro y para fondo claro
  function iso(name, line, accent, core) {
    return '<svg class="viajero__' + name + '" viewBox="0 0 120 120" focusable="false">' +
      '<circle cx="60" cy="60" r="' + core + '" fill="#08070D"/>' +
      '<g fill="none" stroke="' + line + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' + brackets + '</g>' +
      '<g class="viajero__mira" transform="rotate(-26 60 60)"><circle cx="60" cy="60" r="26" fill="none" stroke="' + accent + '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="142 21.4"/>' +
      '<circle cx="84.6" cy="51.4" r="3.4" fill="' + accent + '"/></g></svg>';
  }
  function make(tag, className, html) {
    var el = document.createElement(tag);
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = html || '';
    document.body.appendChild(el);
    return el;
  }
  var trail = make('div', 'estela', '<svg focusable="false"><path/></svg>');
  var trailPath = $('path', trail);
  var ring = make('div', 'pulso');
  var logo = make('div', 'viajero', iso('oscuro', '#F3F0FA', '#FF6B35', 24.4) + iso('claro', '#08070D', '#E2531C', 19));
  var asa = make('div', 'viajero__asa');   // lo único que recibe el puntero: un círculo del tamaño de la mascota
  var note = make('p', 'viajero__nota');
  note.removeAttribute('aria-hidden');
  note.setAttribute('role', 'status');
  var zzz = make('div', 'zzz', '<span>z</span><span>z</span><span>Z</span>');
  var burst = make('div', 'festejo');
  root.classList.add('con-viajero');

  /* ---------- Proceso: saltos atados al scroll ---------- */
  var steps = $$('.steps li', track);
  var processSection = track.closest('section');
  var processWrap = processSection.querySelector('.wrap');
  var pinned = false;
  function processState(vh) {
    var t = track.getBoundingClientRect();
    var nums = steps.map(function (li) {
      var r = $('.steps__n', li).getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    var last = nums.length - 1, k = 0, f = 0, wide = wideQ.matches;
    if (wide) {
      var p;
      if (pinned) {
        var s = processSection.getBoundingClientRect();
        p = clamp((-s.top / Math.max(1, s.height - vh) - 0.05) / 0.84, 0, 1);
      } else p = clamp((vh * 0.72 - t.top) / (vh * 0.5), 0, 1);
      k = Math.min(last - 1, Math.floor(p * last));
      f = p * last - k;
    } else {
      var read = clamp(vh * 0.5, nums[0].y, nums[last].y);
      while (k < last - 1 && read > nums[k + 1].y) k++;
      f = clamp((read - nums[k].y) / Math.max(1, nums[k + 1].y - nums[k].y), 0, 1);
    }
    // se queda un momento en cada paso y luego brinca al siguiente
    var g = calm() ? (f < 0.5 ? 0 : 1) : smooth(clamp((f - 0.2) / 0.6, 0, 1));
    var arc = calm() ? 0 : Math.sin(Math.PI * g);
    var at = k + g;
    var size = wide ? 104 : 54;
    var x = wide ? lerp(nums[k].x, nums[k + 1].x, g) : nums[0].x - 8 * arc;
    var y = wide ? nums[0].y - 21 - size / 2 - 6 - 62 * arc : lerp(nums[k].y, nums[k + 1].y, g);
    var fill = at > last - 0.02 ? 1 : wide ? (x - t.left) / t.width : (y - t.top) / t.height;
    return { top: t.top, x: x, y: y, s: size, at: at, here: Math.round(at), fill: clamp(fill, 0, 1) };
  }
  var process = null, processKey = '';
  function paintProcess(vh, current) {
    var started = process.top < vh * 0.82;
    var here = current === 'proceso' ? process.here : -1;
    var fill = started ? process.fill.toFixed(4) : '0';
    var key = fill + '|' + here + '|' + (started ? Math.floor(process.at + 0.05) : -1);
    if (key === processKey) return;
    processKey = key;
    track.style.setProperty('--p', fill);
    steps.forEach(function (li, i) {
      li.classList.toggle('is-on', started && i <= process.at + 0.05);
      li.classList.toggle('is-here', i === here);
    });
  }

  /* ---------- Paradas, en el orden de la página ---------- */
  function box(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width };
  }
  function perch(id, zone, at, spot, lit) {
    return { id: id, zone: function () { return zone; }, at: function () { return at; }, target: function () { return box(spot); }, lit: lit };
  }
  var openQuestion = null, chosen = null;
  var stations = [perch('servicios', $('.services .head'), 0.8, $('.services .perch'))]
    .concat($$('.row').map(function (row, i) { return perch('fila' + i, row, 0.6, $('.perch', row), row); }))
    .concat([
      { id: 'proceso', zone: function () { return track; }, at: function () { return 0.82; }, scrub: true, target: function () { return { x: process.x, y: process.y, s: process.s }; } },
      perch('cotizar', $('.quote .head'), 0.75, $('.quote .perch')),
      {
        // en computadora el resumen acompaña todo el formulario; en celular está debajo
        id: 'pedido',
        zone: function () { return wideQ.matches ? $('.quote__grid') : summary; },
        at: function () { return wideQ.matches ? 0.42 : 0.72; },
        target: function () { var b = box(orbit); b.s *= 0.42; return b; },
        lit: summary
      },
      {
        id: 'preguntas',
        zone: function () { return faq; },
        at: function () { return 0.6; },
        target: function () {
          if (!wideQ.matches || !openQuestion || !openQuestion.open) return box($('.perch', faqSide));
          var q = $('summary', openQuestion).getBoundingClientRect();
          var side = faqSide.getBoundingClientRect();
          return { x: (side.right + q.left) / 2, y: q.top + q.height / 2, s: 92, sub: ':' + $$('details', faq).indexOf(openQuestion) };
        }
      },
      {
        id: 'contacto',
        zone: function () { return closing; },
        at: function () { return 0.64; },
        target: function () {
          if (!wideQ.matches || !chosen) return box($('.perch', closing));
          var r = chosen.getBoundingClientRect();
          return { x: r.right - 52, y: r.top + r.height / 2, s: 76, sub: ':' + $$('.direct a', closing).indexOf(chosen) };
        }
      }
    ]);

  function pick(vh) {
    var found = null;
    for (var i = 0; i < stations.length; i++) {
      if (stations[i].zone().getBoundingClientRect().top < vh * stations[i].at()) found = stations[i];
    }
    return found;
  }

  /* ---------- Movimiento y carácter ---------- */
  var key = null, jump = null, pos = { x: 0, y: 0, s: 0 }, lastTarget = null, drift = { x: 0, y: 0 };
  var samples = [], litEl = null, raf = 0, lastTime = 0, awakeUntil = 0, wasLight = null;

  var FOLLOW = 2400, ROLL = 900;          // cuánto dura la atención al cursor y al scroll
  var REST = -26, DOT = -19.27;           // giro oficial del anillo y ángulo del punto dentro de él
  var lenses = [$('.iso > g[transform]', mark)].concat($$('.viajero__mira', logo)).filter(Boolean);
  var mouse = { x: 0, y: 0, vx: 0, vy: 0, at: -1e9, t: 0, over: false };
  var roll = { at: -1e9, y: window.scrollY, dir: 1, push: 0 };
  var tap = { x: 0, y: 0, at: -1e9 };
  var vel = { x: 0, y: 0 }, tail = { x: 0.75, y: 0.66 };
  var gaze = REST, spinAt = -1e9, hopAt = -1e9;
  var drag = null, fixedAt = null, hovered = false, lastTap = -1e9, notes = 0, noteTimer = 0;
  var flight = null, lastBounce = -1e9;           // vuelo después de lanzarla
  var asleep = false, lastAct = performance.now(); // se duerme si nadie la toca
  var guide = { ready: false, el: null };          // botón que sigue en el cotizador

  function setLit(el) {
    if (el === litEl) return;
    if (litEl) litEl.classList.remove('is-here');
    litEl = el;
    if (litEl) litEl.classList.add('is-here');
  }
  function pulse() {
    if (calm() || !ring.animate || pos.s < 40 || key === 'inicio' || key === 'cabecera' || key === 'sigue' || key === 'asoma') return;
    ring.style.width = ring.style.height = pos.s + 'px';
    ring.style.left = (pos.x - pos.s / 2) + 'px';
    ring.style.top = (pos.y - pos.s / 2) + 'px';
    ring.classList.toggle('is-light', !!wasLight);
    ring.animate([{ transform: 'scale(.7)', opacity: 0.75 }, { transform: 'scale(1.45)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  function startJump(to, now) {
    var dx = to.x - pos.x, dy = to.y - pos.y, dist = Math.hypot(dx, dy) || 1;
    var nx = -dy / dist, ny = dx / dist;
    // el arco sube; en saltos casi verticales se abre hacia el borde más cercano
    var flipArc = Math.abs(ny) > 0.35 ? ny > 0 : (pos.x < window.innerWidth / 2 ? nx > 0 : nx < 0);
    if (flipArc) { nx = -nx; ny = -ny; }
    var lift = Math.min(130, dist * 0.22);
    jump = { x: pos.x, y: pos.y, s: pos.s, nx: nx * lift, ny: ny * lift, t0: now, dur: clamp(0.56 + dist / 3200, 0.56, 0.92), chained: !!jump };
  }

  // Va detrás del cursor, a una distancia que no estorba lo que se quiere pulsar
  function beside(vh) {
    var s = wideQ.matches ? 68 : 60, vw = root.clientWidth, reach = mouse.over ? 118 : 80;
    var speed = Math.hypot(mouse.vx, mouse.vy);
    var wx = mouse.x > vw - 190 ? -0.75 : 0.75, wy = mouse.y > vh - 170 ? -0.66 : 0.66;
    if (speed > 220) { wx = -mouse.vx / speed; wy = -mouse.vy / speed; }
    tail.x = lerp(tail.x, wx, 0.08); tail.y = lerp(tail.y, wy, 0.08);
    var len = Math.hypot(tail.x, tail.y) || 1, ux = tail.x / len, uy = tail.y / len;
    var low = header.offsetHeight + s / 2;
    var x = clamp(mouse.x + ux * reach, s / 2, vw - s / 2), y = clamp(mouse.y + uy * reach, low, vh - s / 2);
    if (Math.hypot(x - mouse.x, y - mouse.y) < reach * 0.7) {
      x = clamp(mouse.x - ux * reach, s / 2, vw - s / 2); y = clamp(mouse.y - uy * reach, low, vh - s / 2);
    }
    return { x: x, y: y, s: s };
  }
  // Sin sitio a la vista: se asoma por el borde de abajo; mientras el visitante baja, sube a acompañarlo
  function peek(now, vh) {
    var moving = now - roll.at < ROLL, s = wideQ.matches ? 76 : 58;
    return { x: s * 0.5 + (wideQ.matches ? 22 : 10), y: moving ? vh - s / 2 - 16 - roll.push : vh - s * 0.07, s: s };
  }
  // Cuando ya se puede dar el siguiente paso del cotizador, se pone sobre el botón que sigue
  function guideSpot(vh) {
    if (!guide.ready || !guide.el || !guide.el.offsetParent) return null;
    var r = guide.el.getBoundingClientRect(), s = wideQ.matches ? 56 : 50, y = r.top - s / 2 - 4;
    if (y - s / 2 < header.offsetHeight + 6 || r.bottom > vh - 6) return null;
    return { x: clamp(r.left + r.width / 2, s / 2 + 6, root.clientWidth - s / 2 - 6), y: y, s: s };
  }
  function typing() {
    var a = document.activeElement;
    return !!a && !!a.matches && a.matches('textarea, select, input:not([type=radio]):not([type=checkbox])');
  }

  // El punto naranja es su ojo: mira al cursor, al dedo o hacia donde avanza la página
  function look(now, dt, writing) {
    var from = key === 'inicio' && !jump ? box(mark) : pos, eye = null;
    if (!calm() && !(key === 'inicio' && !jump)) { // en la portada el punto se queda quieto
      if (writing) eye = box(document.activeElement);
      else if (now - mouse.at < FOLLOW * 1.5) eye = mouse;
      else if (now - tap.at < 1600) eye = tap;
      else if (now - roll.at < ROLL) eye = { x: from.x + 70, y: from.y + roll.dir * 100 };
      else if (key === 'asoma') eye = { x: from.x + 100, y: from.y - 70 };
    }
    var want = eye ? Math.atan2(eye.y - from.y, eye.x - from.x) * 180 / Math.PI - DOT : REST;
    var diff = (((want - gaze) % 360) + 540) % 360 - 180;
    gaze = calm() ? REST : gaze + diff * (1 - Math.exp(-dt / 0.11));
    var u = (now - spinAt) / 700;
    var angle = (gaze + (u >= 0 && u < 1 ? 360 * smooth(u) : 0)).toFixed(1);
    lenses.forEach(function (g) { g.setAttribute('transform', 'rotate(' + angle + ' 60 60)'); });
    return (!calm() && Math.abs(diff) > 0.4) || (u >= 0 && u < 1);
  }
  function hop() {
    if (calm()) return;
    var now = performance.now();
    if (now - hopAt > 460) hopAt = now;
    wake(false, 500);
  }

  function inLight(p) {
    var q = quote.getBoundingClientRect(), s = summary.getBoundingClientRect();
    var inside = function (r) { return p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom; };
    return inside(q) && !inside(s);
  }

  function frame(now) {
    raf = 0;
    var dt = clamp((now - lastTime) / 1000 || 0, 0, 0.05);
    lastTime = now;
    var vh = window.innerHeight;
    var top = headLogo.getBoundingClientRect();
    var den = { x: top.left + top.height / 2, y: top.top + top.height / 2, s: top.height };
    process = processState(vh);
    var calmed = Math.exp(-dt / 0.14);
    mouse.vx *= calmed; mouse.vy *= calmed; roll.push *= calmed;

    var station = pick(vh);
    var target = station ? station.target() : box(mark);
    var next = station ? station.id + (target.sub || '') : 'inicio';
    var writing = typing();
    var gt = station && !writing && (station.id === 'pedido' || station.id === 'cotizar') ? guideSpot(vh) : null;
    if (gt) { target = gt; next = 'guia'; }
    var onScreen = true;
    if (station) {
      var edge = key === 'cabecera' || key === 'asoma' ? 0.45 : 0.2;
      onScreen = target.y >= header.offsetHeight + target.s * edge && target.y <= vh - target.s * (edge > 0.3 ? 0.4 : 0.2);
      var chasing = !calm() && !writing && !hovered && mouse.at > roll.at && now - mouse.at < FOLLOW;
      // en el centro de su pedido, o señalando el contacto elegido, se queda en su puesto
      var busy = onScreen && (station.id === 'pedido' || !!gt || (station.id === 'contacto' && !!chosen));
      if (chasing && !busy) { next = 'sigue'; target = beside(vh); }
      else if (!onScreen) {
        // mientras escriben (o sin movimiento) descansa en la cabecera, sin distraer
        if (calm() || writing) { next = 'cabecera'; target = den; }
        else { next = 'asoma'; target = peek(now, vh); }
      }
    }
    if (!station && !drag) fixedAt = null; // al volver a la portada regresa a casa
    // si el cursor llega despacio hasta ella, se queda quieta para poder agarrarla
    var steady = key === 'sigue' && !calm() && mouse.at > roll.at && now - mouse.at < FOLLOW && Math.hypot(mouse.x - pos.x, mouse.y - pos.y) < 130 && Math.hypot(mouse.vx, mouse.vy) < 160 && Math.hypot(vel.x, vel.y) < 140;
    if ((hovered || steady) && (key === 'sigue' || key === 'asoma') && !fixedAt && !drag) { next = key; target = { x: pos.x, y: pos.y, s: pos.s }; }
    if (fixedAt && !drag) {
      var edge2 = fixedAt.s / 2 + 4;
      fixedAt.x = clamp(fixedAt.x, edge2, root.clientWidth - edge2);
      fixedAt.y = clamp(fixedAt.y, edge2, vh - edge2);
      next = 'fijo'; target = { x: fixedAt.x, y: fixedAt.y, s: fixedAt.s };
    }
    if (flight && !drag) { next = 'lanzada'; target = { x: pos.x, y: pos.y, s: pos.s }; }
    if (drag) { next = 'agarrado'; target = { x: drag.x + drag.dx, y: drag.y + drag.dy, s: drag.s * 1.1 }; }

    if (next !== key) {
      if (key === null) {
        pos = { x: target.x, y: target.y, s: target.s };
      } else {
        if (key === 'inicio' && !jump) pos = box(mark);
        if (key === 'cabecera' && !jump) pos = { x: den.x, y: den.y, s: den.s };
        // si venía muy lejos (un enlace del menú), entra desde el borde de la pantalla
        pos.y = clamp(pos.y, -pos.s * 0.6, vh + pos.s * 0.6);
        if (calm()) { jump = null; pos = { x: target.x, y: target.y, s: target.s }; }
        else if (next === 'sigue') { jump = null; vel.x = 0; vel.y = -260; } // arranca con un brinco
        else if (next === 'lanzada') { jump = null; }
        else if (next === 'agarrado' || next === 'fijo') { jump = null; vel.x = vel.y = 0; }
        else { startJump(target, now); vel.x = vel.y = 0; }
      }
      key = next;
      lastTarget = null;
      drift.x = drift.y = 0;
    }
    setLit(station && station.lit && onScreen && (station.lit !== summary || key === 'pedido') ? station.lit : null);
    paintProcess(vh, key); // el paso solo se marca como ocupado si la mascota está allí

    var loose = key === 'sigue' || key === 'asoma' || key === 'agarrado';
    if (jump) {
      var u = clamp((now - jump.t0) / 1000 / jump.dur, 0, 1);
      var e = jump.chained ? 1 - Math.pow(1 - u, 3) : u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      var arc = 4 * u * (1 - u);
      pos.x = lerp(jump.x, target.x, e) + jump.nx * arc;
      pos.y = lerp(jump.y, target.y, e) + jump.ny * arc;
      pos.s = lerp(jump.s, target.s, e) * (1 + 0.16 * Math.sin(Math.PI * u));
      samples.push({ x: pos.x, y: pos.y });
      if (samples.length > 16) samples.shift();
      if (u === 1) { jump = null; pos.s = target.s; pulse(); }
    } else if (key === 'lanzada') {
      // flota por el espacio: rebota en los bordes de la pantalla y poco a poco se detiene
      var edge3 = pos.s / 2 + 2, wall = root.clientWidth, ceil = header.offsetHeight + edge3, hit = 0;
      var air = Math.exp(-dt * 0.8);
      vel.x *= air; vel.y *= air;
      pos.x += vel.x * dt; pos.y += vel.y * dt;
      pos.s += (flight.s - pos.s) * (1 - Math.exp(-dt / 0.12));
      if (pos.x < edge3) { pos.x = edge3; hit = Math.max(hit, -vel.x); vel.x = Math.abs(vel.x) * 0.76; }
      if (pos.x > wall - edge3) { pos.x = wall - edge3; hit = Math.max(hit, vel.x); vel.x = -Math.abs(vel.x) * 0.76; }
      if (pos.y < ceil) { pos.y = ceil; hit = Math.max(hit, -vel.y); vel.y = Math.abs(vel.y) * 0.76; }
      if (pos.y > vh - edge3) { pos.y = vh - edge3; hit = Math.max(hit, vel.y); vel.y = -Math.abs(vel.y) * 0.76; }
      if (hit > 260 && now - lastBounce > 220) { lastBounce = now; pulse(); }
      samples.push({ x: pos.x, y: pos.y });
      if (samples.length > 14) samples.shift();
      if (Math.hypot(vel.x, vel.y) < 30) land();
    } else if (loose) {
      // resorte: persigue con un pequeño rebote, como algo vivo
      var stiff = key === 'agarrado';
      var k = stiff ? 320 : key === 'sigue' ? 70 : 90, c = stiff ? 30 : key === 'sigue' ? 12.5 : 17;
      vel.x += ((target.x - pos.x) * k - vel.x * c) * dt;
      vel.y += ((target.y - pos.y) * k - vel.y * c) * dt;
      pos.x += vel.x * dt; pos.y += vel.y * dt;
      pos.s += (target.s - pos.s) * (1 - Math.exp(-dt / 0.12));
      samples.splice(0, 2);
    } else {
      // acompaña el scroll con una leve inercia, sin salirse de su sitio
      if (lastTarget && !calm() && !(station && station.scrub) && key !== 'inicio' && key !== 'cabecera' && key !== 'fijo') {
        drift.x = clamp(drift.x - (target.x - lastTarget.x) * 0.3, -18, 18);
        drift.y = clamp(drift.y - (target.y - lastTarget.y) * 0.3, -18, 18);
      }
      var decay = Math.exp(-dt / 0.11);
      drift.x *= decay; drift.y *= decay;
      pos.x = target.x + drift.x; pos.y = target.y + drift.y; pos.s = target.s;
      samples.splice(0, 2);
    }
    lastTarget = { x: target.x, y: target.y };

    var parked = !jump && (key === 'inicio' || key === 'cabecera');
    hero.classList.toggle('logo-fuera', !(key === 'inicio' && !jump));
    logo.classList.toggle('is-parked', parked);
    logo.classList.toggle('is-over', key === 'cabecera' || (!!jump && jump.y < header.offsetHeight));
    logo.setAttribute('data-modo', jump ? 'salto' : key);
    logo.classList.toggle('is-asido', key === 'agarrado' || key === 'fijo');
    var light = !parked && inLight(pos);
    if (light !== wasLight) {
      wasLight = light;
      logo.classList.toggle('is-light', light);
      trail.classList.toggle('is-light', light);
    }
    var napping = asleep && !calm() && !jump && !parked && key !== 'lanzada' && key !== 'agarrado';
    logo.classList.toggle('is-dormido', napping);
    zzz.classList.toggle('is-on', napping);
    if (napping) {
      zzz.classList.toggle('is-light', light);
      zzz.style.setProperty('--s', pos.s.toFixed(0) + 'px');
      zzz.style.transform = 'translate3d(' + (pos.x + pos.s * 0.14).toFixed(1) + 'px,' + (pos.y - pos.s * 0.46).toFixed(1) + 'px,0)';
    }
    var h = (now - hopAt) / 420, up = h >= 0 && h < 1 && !parked ? Math.sin(Math.PI * h) : 0;
    var size = pos.s * (1 + 0.07 * up);
    logo.style.transform = 'translate3d(' + (pos.x - size / 2).toFixed(2) + 'px,' + (pos.y - size / 2 - up * pos.s * 0.3).toFixed(2) + 'px,0) scale(' + (size / BASE).toFixed(4) + ')';
    trailPath.setAttribute('d', samples.length > 2 ? 'M' + samples.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L') : '');

    var hs = Math.max(44, pos.s);
    asa.style.display = parked ? 'none' : 'block';
    asa.style.width = asa.style.height = hs.toFixed(0) + 'px';
    asa.style.transform = 'translate3d(' + (pos.x - hs / 2).toFixed(1) + 'px,' + (pos.y - hs / 2 - up * pos.s * 0.3).toFixed(1) + 'px,0)';
    asa.style.cursor = drag ? 'grabbing' : 'grab';

    var looking = look(now, dt, writing);
    var settling = loose && (Math.hypot(vel.x, vel.y) > 3 || Math.hypot(target.x - pos.x, target.y - pos.y) > 0.6);
    if (jump || samples.length || settling || looking || up || key === 'lanzada' || Math.abs(drift.x) + Math.abs(drift.y) > 0.4 || now < awakeUntil) wake(true);
  }

  function wake(running, ms) {
    if (!running) awakeUntil = Math.max(awakeUntil, performance.now() + (ms || 220));
    if (raf) return;
    if (!running) lastTime = performance.now();
    raf = requestAnimationFrame(frame);
  }
  var nudge = function () { wake(); };

  function measure() {
    pinned = getComputedStyle(processWrap).position === 'sticky';
    processKey = '';
    wake();
  }

  /* ---------- Cuando el visitante hace algo, el logo responde ---------- */
  var CONTROL = 'a, button, input, textarea, select, label, summary';
  function near(el) { return el && el.closest ? el.closest(CONTROL) : null; }
  window.addEventListener('pointermove', function (e) {
    rouse();
    if (e.pointerType === 'touch') return;
    var now = performance.now(), gap = clamp((now - mouse.t) / 1000, 0.008, 0.2);
    if (now - mouse.at < 200) {
      mouse.vx = lerp(mouse.vx, (e.clientX - mouse.x) / gap, 0.35);
      mouse.vy = lerp(mouse.vy, (e.clientY - mouse.y) / gap, 0.35);
    }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = mouse.t = now;
    mouse.over = !!near(e.target);
    wake(false, FOLLOW * 1.5 + 400); // hasta que el ojo vuelva a su sitio
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { mouse.at = -1e9; wake(); });
  window.addEventListener('pointerdown', function (e) {
    rouse();
    if (e.target === asa) return;
    if (e.pointerType !== 'mouse') { tap.x = e.clientX; tap.y = e.clientY; tap.at = performance.now(); wake(false, 1800); return; }
    // un clic encima de la mascota la hace girar; en cualquier otro sitio, brinca
    if (Math.hypot(e.clientX - pos.x, e.clientY - pos.y) < pos.s * 0.6) spinAt = performance.now();
    hop();
  }, { passive: true });
  window.addEventListener('click', function (e) { if (near(e.target) && performance.now() - tap.at < 900) hop(); });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || !e.target.closest) return;
    var b = e.target.closest('.btn--primary, [data-quote]');
    if (b && !b.contains(e.relatedTarget)) hop();
  });
  /* Agarrarla y soltarla donde se quiera */
  function say(text) {
    var vw = root.clientWidth, x = fixedAt ? fixedAt.x : pos.x, y = fixedAt ? fixedAt.y : pos.y, s = fixedAt ? fixedAt.s : pos.s;
    var above = y - s / 2 - 84;
    note.style.left = clamp(x - 110, 8, vw - 228) + 'px';
    note.style.top = (above < 8 ? y + s / 2 + 12 : above) + 'px';
    note.textContent = text;
    note.classList.add('is-on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { note.classList.remove('is-on'); note.textContent = ''; }, 4600);
  }
  function unpin() {
    if (!fixedAt) return;
    fixedAt = null;
    note.classList.remove('is-on');
    hop();
    wake();
  }
  asa.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovered = true; wake(); } });
  asa.addEventListener('pointerleave', function () { hovered = false; wake(); });
  asa.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    asa.setPointerCapture(e.pointerId);
    flight = null;
    drag = { id: e.pointerId, dx: pos.x - e.clientX, dy: pos.y - e.clientY, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, s: pos.s, moved: false, hist: [] };
    wake(false, 400);
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX; drag.y = e.clientY;
    var stamp = performance.now();
    drag.hist.push({ x: e.clientX, y: e.clientY, t: stamp });
    while (drag.hist.length > 2 && stamp - drag.hist[0].t > 140) drag.hist.shift();
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    wake(false, 400);
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag, now = performance.now();
    drag = null;
    if (d.moved) {
      // si la soltó con impulso, sale volando; si no, se queda donde está
      var h0 = d.hist[0], h1 = d.hist[d.hist.length - 1], span = h1 && h0 ? (h1.t - h0.t) / 1000 : 0;
      var vx = span > 0.02 ? (h1.x - h0.x) / span : 0, vy = span > 0.02 ? (h1.y - h0.y) / span : 0;
      var fast = Math.hypot(vx, vy);
      if (!calm() && h1 && now - h1.t < 90 && fast > 420) {
        var cap = Math.min(1, 2600 / fast);
        vel.x = vx * cap; vel.y = vy * cap;
        flight = { s: d.s };
        fixedAt = null;
        metric('Mascota: lanzada');
      } else {
        fixedAt = { x: d.x + d.dx, y: d.y + d.dy, s: d.s };
        hop();
        if (notes++ < 2) say(t('pet.pinned'));
        metric('Mascota: soltada');
      }
    } else if (fixedAt && now - lastTap < 380) {
      unpin();
    } else {
      spinAt = now;
      hop();
    }
    lastTap = now;
    wake(false, 800);
  }
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
  asa.addEventListener('lostpointercapture', drop);
  asa.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('keydown', function (e) { rouse(); if (e.key === 'Escape' && fixedAt) unpin(); });
  // Al detenerse tras el lanzamiento, se queda donde quedó
  function land() {
    var s = flight ? flight.s : pos.s;
    flight = null; vel.x = vel.y = 0;
    fixedAt = { x: pos.x, y: pos.y, s: s };
    if (notes++ < 2) say(t('pet.pinned'));
  }

  /* Duerme si nadie la toca: unas zzz suben sobre ella hasta que el visitante vuelve */
  function rouse() {
    lastAct = performance.now();
    if (!asleep) return;
    asleep = false;
    hop();
    wake();
  }
  setInterval(function () {
    var after = (window.BHC && window.BHC.dormirMs) || 20000;
    if (!asleep && !document.hidden && !calm() && performance.now() - lastAct > after) { asleep = true; wake(false, 400); }
  }, 1000);

  /* Festeja cuando llega un pedido: gira, lanza anillos y suelta una constelación de puntos */
  function celebrate(confirmed) {
    if (calm()) return;
    spinAt = performance.now();
    hop();
    pulse(); setTimeout(pulse, 240); setTimeout(pulse, 480);
    if (!confirmed || !burst.animate) return;
    var ink = wasLight ? '#08070D' : '#F3F0FA', n = 16;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.3, dist = 70 + Math.random() * 90;
      var dot = document.createElement('i'), size = i % 4 === 0 ? 7 : 4;
      dot.style.cssText = 'left:' + pos.x.toFixed(0) + 'px;top:' + pos.y.toFixed(0) + 'px;width:' + size + 'px;height:' + size + 'px;background:' + ink;
      burst.appendChild(dot);
      var run = dot.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + (Math.cos(a) * dist).toFixed(0) + 'px),calc(-50% + ' + (Math.sin(a) * dist).toFixed(0) + 'px)) scale(.3)', opacity: 0 }
      ], { duration: 900 + Math.random() * 400, delay: 80, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      run.onfinish = (function (el) { return function () { el.remove(); }; })(dot);
    }
  }
  // Mientras el botón que sigue está listo, la mascota lo señala con un brinquito de vez en cuando
  setInterval(function () {
    if (key === 'guia' && !jump && !asleep && !document.hidden && !calm() && !typing()) hop();
  }, 3400);

  $$('details', faq).forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) openQuestion = d;
      else if (openQuestion === d) openQuestion = $('details[open]', faq);
      wake();
    });
  });
  $$('.direct a', closing).forEach(function (a) {
    function take() { chosen = a; wake(); }
    function drop() { if (chosen === a) { chosen = null; wake(); } }
    a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') take(); });
    a.addEventListener('pointerleave', drop);
    a.addEventListener('focus', take);
    a.addEventListener('blur', drop);
  });
  var form = $('[data-form]');
  if (form) form.addEventListener('bhc:paso', function (e) { guide = e.detail; wake(false, 600); });
  if (form) form.addEventListener('bhc:enviado', function (e) { celebrate(!!(e.detail && e.detail.confirmed)); });
  if (form) form.addEventListener('change', function () { if (key === 'pedido' && !jump) { pulse(); spinAt = performance.now(); wake(false, 800); } });
  document.addEventListener('focusin', nudge);
  document.addEventListener('focusout', nudge);

  window.addEventListener('scroll', function () {
    rouse();
    var y = window.scrollY, d = y - roll.y;
    roll.y = y;
    if (d) { roll.at = performance.now(); roll.dir = d > 0 ? 1 : -1; roll.push = clamp(d * 0.7, -26, 26); }
    wake(false, ROLL + 400);
  }, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  hero.addEventListener('bhc:orbit', nudge);
  hero.addEventListener('bhc:motion', function (e) { paused = e.detail.paused; wake(); });
  if (calmQ.addEventListener) calmQ.addEventListener('change', measure);
  if ('ResizeObserver' in window) new ResizeObserver(nudge).observe(document.body);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });

  measure();
})();
