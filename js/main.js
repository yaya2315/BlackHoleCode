/* Navegación, galerías de cada trabajo y efectos ligados al scroll */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var safe = function (fn) { try { fn(); } catch (e) { console.error(e); } };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function initMenu() {
    var top = $('[data-top]'), btn = $('[data-menu-btn]'), menu = $('[data-menu]');
    if (!top || !btn || !menu) return;
    function set(open) {
      btn.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
      top.classList.toggle('is-open', open);
    }
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) { if (!top.contains(e.target)) set(false); });
    top.addEventListener('focusout', function (e) { if (e.relatedTarget && !top.contains(e.relatedTarget)) set(false); });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function () { set(false); });
  }

  function initGalleries() {
    $$('[data-gallery]').forEach(function (g) {
      var main = $('[data-main]', g);
      var buttons = $$('.thumbs button', g);
      buttons.forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-pressed') === 'true') return;
          buttons.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          main.classList.add('is-swapping');
          var next = new Image();
          next.onload = next.onerror = function () {
            // si el usuario ya pidió otra pantalla, esta se descarta
            if (b.getAttribute('aria-pressed') !== 'true') return;
            main.src = b.dataset.src;
            main.alt = b.dataset.alt;
            main.classList.remove('is-swapping');
          };
          next.src = b.dataset.src;
        });
      });
    });
  }

  function initScroll() {
    var top = $('[data-top]');
    var track = $('[data-track]');
    var steps = track ? $$('.steps li', track) : [];
    var fab = $('[data-fab]');
    var quote = $('#cotizar'), closing = $('#contacto'), hero = $('[data-hero]');
    var ticking = false;
    var clamp = function (v) { return Math.max(0, Math.min(1, v)); };

    function frame() {
      ticking = false;
      var vh = window.innerHeight;
      var small = window.innerWidth <= 960;
      if (top) top.classList.toggle('is-solid', window.scrollY > 24);

      // Lectura primero, escritura después
      var t = track && track.getBoundingClientRect();
      var inView = function (el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.top < vh * 0.85 && r.bottom > vh * 0.15; };
      var hideFab = inView(quote) || inView(closing) || (hero && hero.getBoundingClientRect().bottom > vh * 0.6);

      if (t && !document.documentElement.classList.contains('con-viajero')) {
        var progress = small
          ? clamp((vh * 0.65 - t.top) / t.height)
          : clamp((vh * 0.82 - t.top) / (vh * 0.5));
        track.style.setProperty('--p', progress.toFixed(4));
        steps.forEach(function (li, i) { li.classList.toggle('is-on', progress >= (i / steps.length) + 0.02); });
      }
      if (fab) fab.classList.toggle('is-away', hideFab);
    }
    function ask() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    window.addEventListener('load', ask);
    frame();
  }

  function initSpy() {
    if (!('IntersectionObserver' in window)) return;
    var links = $$('.nav > a[href^="#"]:not(.btn)');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        links.forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) {
            if (en.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
          }
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) io.observe(s); });
  }

  function initExtras() {
    var y = $('[data-year]');
    if (y) y.textContent = new Date().getFullYear();
    var list = $('[data-social]');
    var redes = (window.BHC && window.BHC.redes) || {};
    var names = { instagram: 'Instagram', facebook: 'Facebook' };
    if (!list) return;
    Object.keys(names).forEach(function (k) {
      if (!redes[k]) return;
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = redes[k]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = names[k];
      li.appendChild(a); list.appendChild(li); list.hidden = false;
    });
  }

  [initMenu, initGalleries, initScroll, initSpy, initExtras].forEach(safe);
})();
