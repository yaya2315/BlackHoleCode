/* Cotizador por pasos: arma el pedido y lo envía por WhatsApp o por correo */
(function () {
  'use strict';
  var form = document.querySelector('[data-form]');
  if (!form) return;
  var cfg = window.BHC || {};
  var t = cfg.t || function (k) { return k; }, track = cfg.track || function () {};
  var $ = function (s, c) { return (c || form).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || form).querySelectorAll(s)); };

  var KEY = 'bhc-cotizacion';
  var steps = $$('[data-step]');
  var gotos = $$('[data-goto]');
  var prev = $('[data-prev]'), next = $('[data-next]'), send = $('[data-send]');
  var result = $('[data-result]'), resultLink = $('[data-result-link]');
  var current = 0, reached = 0, ref = '', sending = false, lastMessage = '';
  var TEXT_FIELDS = ['negocio', 'rubro', 'web', 'detalles', 'nombre', 'telefono', 'correo'];

  /* ---------- Datos ---------- */
  function field(name) { return form.elements[name]; }
  function data() {
    var tipo = $('input[name="tipo"]:checked');
    var plazo = $('input[name="plazo"]:checked');
    var out = {
      tipo: tipo ? tipo.value : '',
      tipoTexto: tipo ? tipo.dataset.label : '',
      funciones: $$('input[name="funciones"]:checked').map(function (i) { return i.value; }),
      plazo: plazo ? plazo.value : '',
      ref: ref
    };
    TEXT_FIELDS.forEach(function (n) { out[n] = field(n).value.trim(); });
    return out;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data())); } catch (e) { /* modo privado */ }
  }
  function restore() {
    var d;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    if (!d) return;
    TEXT_FIELDS.forEach(function (n) { if (typeof d[n] === 'string') field(n).value = d[n]; });
    $$('input[name="tipo"], input[name="plazo"]').forEach(function (i) { i.checked = i.value === d[i.name]; });
    var marked = Array.isArray(d.funciones) ? d.funciones : [];
    $$('input[name="funciones"]').forEach(function (i) { i.checked = marked.indexOf(i.value) > -1; });
    ref = typeof d.ref === 'string' ? d.ref : '';
  }

  /* ---------- Resumen y órbita ---------- */
  var sats = document.querySelector('[data-sats]');
  function renderOrbit(list) {
    var NS = 'http://www.w3.org/2000/svg';
    var existing = {};
    Array.prototype.slice.call(sats.children).forEach(function (g) { existing[g.dataset.f] = g; });
    list.forEach(function (name) {
      if (existing[name]) { delete existing[name]; return; }
      var i = $$('input[name="funciones"]').map(function (x) { return x.value; }).indexOf(name);
      var ring = [62, 102, 142][i % 3];
      var angle = (i * 137.5) % 360;
      var dur = [26, 40, 58][i % 3];
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'sat');
      g.dataset.f = name;
      g.style.setProperty('--dur', dur + 's');
      g.style.setProperty('--delay', (-(angle / 360) * dur).toFixed(2) + 's');
      g.style.setProperty('--rest', angle + 'deg');
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', 160 + ring); c.setAttribute('cy', 160); c.setAttribute('r', 7);
      g.appendChild(c); sats.appendChild(g);
    });
    Object.keys(existing).forEach(function (k) { existing[k].remove(); });
    document.querySelector('.orbit__core').style.transform = 'scale(' + (1 + Math.min(list.length, 12) / 30).toFixed(3) + ')';
    var n = list.length;
    document.querySelector('[data-orbit-count]').textContent =
      n === 0 ? t('orbit.none') : n === 1 ? t('orbit.one') : t('orbit.many', { n: n });
  }

  function renderSummary() {
    var d = data();
    var set = function (k, v) { document.querySelector('[data-s="' + k + '"]').textContent = v; };
    set('tipo', d.tipoTexto || t('sum.tipo'));
    set('funciones', d.funciones.join(', ') || t('sum.funciones'));
    set('negocio', d.negocio || t('sum.negocio'));
    set('plazo', d.plazo || t('sum.plazo'));
    set('ref', d.ref);
    document.querySelector('[data-s-ref]').hidden = !d.ref;
    $('[data-ref-note]').hidden = !d.ref;
    $('[data-ref-name]').textContent = d.ref;
    $('[data-count]').textContent = field('detalles').value.length;
    renderOrbit(d.funciones);
    announce();
  }

  // Avisa a la mascota si ya se puede dar el siguiente paso y cuál es el botón que sigue
  function announce() {
    var d = data(), ok = false;
    if (!form.classList.contains('is-done') && !sending) {
      ok = [!!d.tipo, d.funciones.length > 0, !!d.negocio, !!d.nombre && !RULES.telefono(d) && !RULES.correo(d)][current];
    }
    var el = current < steps.length - 1 ? next : $('button[value="whatsapp"]');
    form.dispatchEvent(new CustomEvent('bhc:paso', { detail: { step: current, ready: !!ok, el: ok ? el : null } }));
  }

  /* ---------- Validación ---------- */
  function fail(name, msg) {
    var p = $('[data-error="' + name + '"]');
    p.textContent = msg || '';
    p.hidden = !msg;
    var input = form.elements[name];
    if (input && input.setAttribute) {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    return !msg;
  }
  var RULES = {
    tipo: function (d) { return d.tipo ? '' : t('err.tipo'); },
    negocio: function (d) { return d.negocio ? '' : t('err.negocio'); },
    nombre: function (d) { return d.nombre ? '' : t('err.nombre'); },
    telefono: function (d) {
      if (!d.telefono && !d.correo) return t('err.contacto');
      return d.telefono && d.telefono.replace(/\D/g, '').length < 8 ? t('err.tel') : '';
    },
    correo: function (d) {
      return d.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo) ? t('err.mail') : '';
    }
  };
  var STEP_RULES = { 0: ['tipo'], 2: ['negocio'], 3: ['nombre', 'telefono', 'correo'] };
  function validate(step) {
    var d = data(), bad = [];
    (STEP_RULES[step] || []).forEach(function (name) { if (!fail(name, RULES[name](d))) bad.push(name); });
    if (bad.length) {
      var el = bad[0] === 'tipo' ? $('input[name="tipo"]') : field(bad[0]);
      el.focus();
    }
    return !bad.length;
  }

  /* ---------- Pasos ---------- */
  function show(i, focus) {
    current = i;
    if (i > reached && i > 0) track('Cotizador: paso ' + (i + 1));
    reached = Math.max(reached, i);
    steps.forEach(function (s, n) { s.classList.toggle('is-active', n === i); });
    gotos.forEach(function (b, n) {
      if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-done', n < i);
    });
    prev.hidden = i === 0;
    next.hidden = i === steps.length - 1;
    send.hidden = i !== steps.length - 1;
    if (focus) {
      $('legend', steps[i]).focus({ preventScroll: true });
      if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start' });
    }
    announce();
  }
  // Avanzar exige que los pasos anteriores estén completos
  function goTo(target) {
    if (target > current) {
      for (var s = current; s < target; s++) {
        if (s !== current) show(s, false);
        if (!validate(s)) return;
      }
    }
    show(target, true);
  }

  /* ---------- Envío ---------- */
  function message(d) {
    var lines = [t('msg.hola'), '', t('msg.proyecto') + d.tipoTexto];
    if (d.funciones.length) lines.push(t('msg.funciones') + d.funciones.join(', '));
    lines.push(t('msg.negocio') + d.negocio + (d.rubro ? ' (' + d.rubro + ')' : ''));
    if (d.web) lines.push(t('msg.web') + d.web);
    if (d.plazo) lines.push(t('msg.plazo') + d.plazo);
    if (d.ref) lines.push(t('msg.ref') + d.ref);
    if (d.detalles) lines.push(t('msg.detalles') + d.detalles);
    lines.push('', t('msg.nombre') + d.nombre);
    if (d.telefono) lines.push(t('msg.wa') + d.telefono);
    if (d.correo) lines.push(t('msg.correo') + d.correo);
    return lines.join('\n');
  }
  function mailtoHref(d) {
    return 'mailto:' + cfg.email + '?subject=' + encodeURIComponent(t('mail.subject') + d.negocio) +
      '&body=' + encodeURIComponent(lastMessage);
  }
  function finish(title, text, link) {
    form.classList.add('is-done');
    result.hidden = false;
    $('[data-result-title]').textContent = title;
    $('[data-result-text]').textContent = text;
    $('[data-copied]').textContent = '';
    resultLink.hidden = !link;
    if (link) { resultLink.href = link.href; resultLink.textContent = link.label; }
    result.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'start' });
    announce();
  }

  function sendWhatsApp(d) {
    var url = 'https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(lastMessage);
    window.open(url, '_blank', 'noopener');
    finish(t('wa.title'), t('wa.text'), { href: url, label: t('wa.link') });
    form.dispatchEvent(new CustomEvent('bhc:enviado', { detail: { confirmed: false } }));
    track('Cotizador: enviado por WhatsApp');
  }

  function sendMail(d) {
    var button = $('button[value="correo"]'), label = $('[data-mail-label]'), idle = label.textContent;
    var failed = function () {
      finish(t('mail.failTitle'), t('mail.failText'), { href: mailtoHref(d), label: t('mail.failLink') });
    };
    if ($('input[name="_honey"]').value) return;
    sending = true; button.disabled = true; label.textContent = t('mail.sending'); announce();
    var controller = 'AbortController' in window ? new AbortController() : null;
    var timeout = setTimeout(function () { if (controller) controller.abort(); }, 15000);
    var body = {
      _subject: t('mail.owner') + d.negocio,
      Idioma: cfg.lang === 'en' ? 'English' : 'Español',
      _template: 'table',
      Nombre: d.nombre,
      WhatsApp: d.telefono || 'No indicado',
      Proyecto: d.tipoTexto,
      Funciones: d.funciones.join(', ') || 'Ninguna marcada',
      Negocio: d.negocio,
      Rubro: d.rubro || 'No indicado',
      'Web actual': d.web || 'No indicada',
      Plazo: d.plazo || 'Sin definir',
      Referencia: d.ref || 'Ninguna',
      Detalles: d.detalles || 'Sin detalles'
    };
    if (d.correo) body.email = d.correo;
    fetch(cfg.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller ? controller.signal : undefined
    })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (r) {
        if (String(r.success) !== 'true') throw new Error(r.message || 'sin confirmación');
        try { localStorage.removeItem(KEY); } catch (e) { /* nada */ }
        finish(t('mail.okTitle'), t('mail.okText', { via: t(d.telefono ? 'via.wa' : 'via.mail') }), null);
        form.dispatchEvent(new CustomEvent('bhc:enviado', { detail: { confirmed: true } }));
        track('Cotizador: enviado por correo');
      })
      .catch(function (err) { console.warn('Envío por correo:', err.message); failed(); })
      .then(function () {
        clearTimeout(timeout);
        sending = false; button.disabled = false; label.textContent = idle; announce();
      });
  }

  /* ---------- Eventos ---------- */
  var started = false;
  function begin() { if (!started) { started = true; track('Cotizador: empezó'); } }
  form.addEventListener('change', begin);
  form.addEventListener('input', function (e) {
    begin();
    var name = e.target.name;
    if (name && $('[data-error="' + name + '"]')) fail(name, '');
    if (name === 'correo' && field('telefono').value === '') fail('telefono', '');
    renderSummary(); save();
  });
  // Al salir de un campo ya escrito se revisa su formato
  form.addEventListener('focusout', function (e) {
    var name = e.target.name;
    if (name !== 'tipo' && RULES.hasOwnProperty(name) && e.target.value.trim()) fail(name, RULES[name](data()));
  });
  next.addEventListener('click', function () { goTo(current + 1); });
  prev.addEventListener('click', function () { show(current - 1, true); });
  gotos.forEach(function (b) { b.addEventListener('click', function () { goTo(Number(b.dataset.goto)); }); });

  // Enter en un campo de texto avanza de paso en vez de enviar
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && current < steps.length - 1) {
      e.preventDefault(); goTo(current + 1);
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    if (current < steps.length - 1) { goTo(current + 1); return; }
    var order = [0, 2, 3];
    for (var i = 0; i < order.length; i++) {
      var s = order[i];
      if (s !== current) show(s, false);
      if (!validate(s)) return;
    }
    show(3, false);
    var d = data();
    lastMessage = message(d);
    if (e.submitter && e.submitter.value === 'correo') sendMail(d); else sendWhatsApp(d);
  });

  $('[data-copy]').addEventListener('click', function () {
    var note = $('[data-copied]');
    var no = function () { note.textContent = t('copy.fail', { email: cfg.email }); };
    if (!navigator.clipboard) return no();
    navigator.clipboard.writeText(lastMessage).then(function () { note.textContent = t('copy.ok'); }, no);
  });
  // Borrar el pedido pide un segundo clic de confirmación
  var resetButton = $('[data-reset]'), resetLabel = resetButton.textContent, resetTimer = 0;
  function disarm() { clearTimeout(resetTimer); resetButton.removeAttribute('data-armed'); resetButton.textContent = resetLabel; }
  function reopen() { form.classList.remove('is-done'); result.hidden = true; disarm(); announce(); }
  $('[data-back]').addEventListener('click', function () { reopen(); show(3, true); });
  resetButton.addEventListener('click', function () {
    if (!resetButton.hasAttribute('data-armed')) {
      resetButton.setAttribute('data-armed', '');
      resetButton.textContent = t('reset.confirm');
      resetTimer = setTimeout(disarm, 6000);
      return;
    }
    reopen(); form.reset(); ref = ''; reached = 0;
    try { localStorage.removeItem(KEY); } catch (e) { /* nada */ }
    $$('[data-error]').forEach(function (p) { fail(p.dataset.error, ''); });
    renderSummary(); show(0, true);
  });
  $('[data-ref-clear]').addEventListener('click', function () { ref = ''; renderSummary(); save(); $('legend', steps[0]).focus(); });

  // Botones "Cotizar…" y "Quiero algo así" del resto de la página
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-quote]');
    if (!b) return;
    reopen();
    if (b.dataset.tipo) {
      var radio = $('input[name="tipo"][value="' + b.dataset.tipo + '"]');
      if (radio) { radio.checked = true; fail('tipo', ''); }
    }
    if (b.dataset.ref) ref = b.dataset.ref;
    renderSummary(); save(); show(0, false);
    document.getElementById('cotizar').scrollIntoView({ block: 'start' });
    $('legend', steps[0]).focus({ preventScroll: true });
  });

  restore();
  renderSummary();
  show(0, false);
})();
