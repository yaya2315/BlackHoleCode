/* Estadísticas de visitas sin cookies, con GoatCounter (goatcounter.com).
   Solo se activan si en config.js está el código de la cuenta (goatcounter) y el visitante
   no pidió "no rastrear". Sin código, este archivo no carga nada ni envía nada. */
(function () {
  'use strict';
  var cfg = window.BHC = window.BHC || {};
  var queue = [];

  function count(name) {
    window.goatcounter.count({ path: name, title: name, event: true });
  }
  // Cuenta un hecho concreto (por ejemplo, que alguien abrió un trabajo)
  cfg.track = function (name) {
    if (!cfg.goatcounter || !name) return;
    if (window.goatcounter && window.goatcounter.count) count(name); else queue.push(name);
  };

  var dnt = navigator.doNotTrack === '1' || window.doNotTrack === '1';
  if (!/^[a-z0-9-]+$/i.test(cfg.goatcounter || '') || dnt) { cfg.goatcounter = ''; return; }

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', 'https://' + cfg.goatcounter + '.goatcounter.com/count');
  s.onload = function () { queue.splice(0).forEach(count); };
  document.head.appendChild(s);

  // La página de privacidad solo menciona las estadísticas cuando están activas
  Array.prototype.forEach.call(document.querySelectorAll('[data-analytics-note]'), function (el) { el.hidden = false; });

  // Clics que interesan: WhatsApp, correo y los botones de cotizar
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me"], a[href^="mailto:"], [data-quote]');
    if (!a) return;
    cfg.track(a.matches('[data-quote]') ? 'Clic: cotizar' : a.href.indexOf('mailto:') === 0 ? 'Clic: correo' : 'Clic: WhatsApp');
  });
})();
