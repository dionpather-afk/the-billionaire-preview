/* The Billionaire — page-specific behaviour: intro film, allocation map, catalogue filters,
   product gallery, cart, 3-step checkout, order page and events. */
(function () {
  'use strict';
  var TB = window.TB, d = document, body = d.body;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =================== INTRO: press to enter, bottle, spray + sound =================== */
  var intro = $('[data-intro]');
  if (intro) (function () {
    var seen = false; try { seen = sessionStorage.getItem('tb_intro') === '1'; } catch (e) { /* ignore */ }
    if (location.hash === '#intro') seen = false;
    if (seen || TB.noIntro) return;
    intro.hidden = false; body.classList.add('intro-on');
    var timers = [], raf = null, audio = null;
    var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
    function end() {
      timers.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf);
      try { sessionStorage.setItem('tb_intro', '1'); } catch (e) { /* ignore */ }
      intro.classList.add('done'); body.classList.remove('intro-on');
      setTimeout(function () { intro.hidden = true; }, 1000);
      var film = $('[data-hero-film]'); if (film) { film.preload = 'auto'; film.play().catch(function () {}); }
    }
    function unlock() { try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) { audio = new AC(); if (audio.state === 'suspended') audio.resume(); } } catch (e) { audio = null; } }
    function spraySound(sec) {
      if (!audio) return;
      try {
        var c = audio, t = c.currentTime, len = Math.ceil(c.sampleRate * (sec + .6)), buf = c.createBuffer(1, len, c.sampleRate), dd = buf.getChannelData(0);
        for (var i = 0; i < len; i++) dd[i] = Math.random() * 2 - 1;
        var src = c.createBufferSource(); src.buffer = buf;
        var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
        var pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 6500; pk.Q.value = .8; pk.gain.value = 9;
        var env = c.createGain(), comp = c.createDynamicsCompressor(), m = c.createGain(); m.gain.value = 1.6;
        comp.threshold.value = -30; comp.ratio.value = 12;
        env.gain.setValueAtTime(.0001, t); env.gain.exponentialRampToValueAtTime(1, t + .03); env.gain.setValueAtTime(1, t + sec * .15);
        env.gain.linearRampToValueAtTime(.85, t + sec * .85); env.gain.exponentialRampToValueAtTime(.0001, t + sec + .45);
        src.connect(hp); hp.connect(pk); pk.connect(env); env.connect(comp); comp.connect(m); m.connect(c.destination);
        src.start(t); src.stop(t + sec + .6);
      } catch (e) { /* sound is a bonus */ }
    }
    function mist(sec) {
      var cv = $('[data-mist]'), b = $('.intro-bottle'); if (!cv || !cv.getContext) return;
      var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var puff = function (rgb) { var c = d.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(.4, 'rgba(' + rgb + ',.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; };
      var white = puff('255,255,255'), mint = puff('170,235,205');
      var r = b.getBoundingClientRect(), ox = r.left + r.width * .24, oy = r.top + r.height * .06, sc = Math.max(.6, r.height / 640);
      var parts = [], t0 = performance.now(), last = t0, emitFor = sec * 1000, cap = window.innerWidth < 700 ? 1100 : 2000;
      function emit(n, s) { for (var i = 0; i < n && parts.length < cap; i++) { var a = Math.PI * 1.1 + (Math.random() - .5) * .9, sp = (2 + Math.random() * 11) * sc * s, dr = Math.random() < .18;
        parts.push({ x: ox, y: oy, vx: Math.cos(a) * sp * (dr ? 1.4 : 1), vy: Math.sin(a) * sp * .7 - .4 * sc + (Math.random() - .5) * 1.2 * sc,
          r: (dr ? .8 + Math.random() * 1.4 : 4 + Math.random() * 9) * sc, g: dr ? .02 : .42, a: dr ? .4 + Math.random() * .3 : .03 + Math.random() * .045,
          life: 0, max: dr ? 700 + Math.random() * 700 : 2200 + Math.random() * 2800, img: Math.random() < .3 ? mint : white }); } }
      (function frame(now) {
        var t = now - t0, dt = Math.min(40, now - last); last = now;
        if (t < emitFor) emit(Math.round(26 * dt / 16), t < 200 ? 1.35 : 1);
        ctx.clearRect(0, 0, w, h);
        for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.life += dt; var k = 1 - p.life / p.max; if (k <= 0) { parts.splice(i, 1); continue; }
          p.x += p.vx * dt / 16; p.y += p.vy * dt / 16; p.vx *= .972; p.vy = p.vy * .972 - .012 * sc; p.vx += (Math.random() - .5) * .15 * sc; p.r += p.g * sc * dt / 16;
          ctx.globalAlpha = p.a * k; ctx.drawImage(p.img, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
        ctx.globalAlpha = 1;
        if (t < emitFor || parts.length) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, w, h);
      })(t0);
      spraySound(sec);
    }
    function play() {
      $('[data-intro-gate]').classList.add('gone'); $('.intro-skip').hidden = false;
      if (reduce) { intro.classList.add('s4', 's5'); at(2000, end); return; }
      at(250, function () { intro.classList.add('s1'); });
      at(2600, function () { mist(2.6); });
      at(2800, function () { intro.classList.add('s3'); });
      at(6800, function () { intro.classList.add('s4'); });
      at(8000, function () { intro.classList.add('s5'); });
      at(10000, end);
    }
    $('[data-intro-enter]').addEventListener('click', function () { unlock(); play(); });
    $$('[data-intro-skip]').forEach(function (b) { b.addEventListener('click', end); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !intro.hidden) end(); });
  })();

  /* =================== ALLOCATION MAP =================== */
  var COLORS = { GP: '#7a5a12', KZN: '#0e5e44', WC: '#6e1a20', EC: '#4a2a4f', FS: '#5d4b22', MP: '#1f5a3a', LP: '#2b3f5c', NW: '#3d4a2a', NC: '#163f4a' };
  function fmt(n) { return Number(n).toLocaleString('en-ZA').replace(/,/g, ' '); }
  function drawMap(el, data) {
    var compact = el.getAttribute('data-map') === 'compact';
    var svg = '<svg viewBox="-20 -20 ' + (data.w + 40) + ' ' + (data.h + 40) + '" role="group" aria-label="Map of South Africa: bottles remaining per province">';
    data.provinces.forEach(function (p) {
      svg += '<path class="prov' + (p.remaining <= 0 ? ' out' : '') + '" d="' + p.d + '" fill="' + COLORS[p.code] + '" tabindex="0" role="button" data-code="' + p.code + '" aria-label="' +
        TB.esc(p.name) + ': ' + fmt(p.remaining) + ' of ' + fmt(p.allocation) + ' bottles remaining' + (p.remaining <= 0 ? ', sold out' : '') + '"></path>';
    });
    data.provinces.forEach(function (p) {
      var small = p.code === 'GP';
      svg += '<text class="lbl" x="' + p.cx + '" y="' + (p.cy - (compact ? 0 : 12)) + '" text-anchor="middle" style="font-size:' + (small ? 15 : compact ? 22 : 19) + 'px">' + (compact ? p.code : TB.esc(p.name)) + '</text>';
      if (!compact) svg += '<text class="num" x="' + p.cx + '" y="' + (p.cy + 12) + '" text-anchor="middle" style="font-size:' + (small ? 14 : 17) + 'px">' + (p.remaining <= 0 ? 'Sold out' : fmt(p.remaining) + ' left') + '</text>';
    });
    el.innerHTML = '<div class="map">' + svg + '</svg></div><div class="map-panel" hidden aria-live="polite"></div>';
    var panel = $('.map-panel', el);
    var show = function (code) {
      var p = data.provinces.filter(function (x) { return x.code === code; })[0]; if (!p) return;
      $$('.prov', el).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-code') === code); });
      panel.hidden = false;
      panel.innerHTML = '<p class="eyebrow gold" style="margin:0 0 6px">Province</p><h3>' + TB.esc(p.name) + '</h3><dl><dt>Allocation</dt><dd>' + fmt(p.allocation) + '</dd><dt>Sold</dt><dd>' + fmt(p.sold) +
        '</dd><dt>Remaining</dt><dd>' + (p.remaining <= 0 ? 'Sold out' : fmt(p.remaining)) + '</dd></dl>' +
        (p.remaining > 0 ? '<a class="btn btn-primary" href="' + TB.urls.collection + '?province=' + p.code + '">Shop for ' + TB.esc(p.name) + '</a>' : '<p class="fine">This province has sold out its allocation.</p>');
    };
    el.addEventListener('click', function (e) { var t = e.target.closest('.prov'); if (t) show(t.getAttribute('data-code')); });
    el.addEventListener('keydown', function (e) { var t = e.target.closest('.prov'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(t.getAttribute('data-code')); } });
  }
  $$('[data-map]').forEach(function (el) {
    var inline = $('#alloc-data');
    if (inline) { drawMap(el, JSON.parse(inline.textContent)); return; }
    fetch(TB.base + (TB.static ? 'api/allocation.json' : 'api/allocation'), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) { drawMap(el, j); })
      .catch(function () { el.innerHTML = '<p class="fine">The map could not load. Please refresh the page.</p>'; });
  });
  try { var pv = new URLSearchParams(location.search).get('province'); if (pv) sessionStorage.setItem('tb_province', pv); } catch (e) { /* ignore */ }

  /* =================== COLLECTION: filters + sort =================== */
  var filt = $('[data-filters]');
  if (filt) (function () {
    var grid = $('[data-grid]'), cards = $$('.card', grid), count = $('[data-result-count]');
    function apply() {
      var f = TB.formData(filt), shown = 0;
      var sorted = cards.slice().sort(function (a, b) {
        if (f.sort === 'price-asc') return a.dataset.price - b.dataset.price;
        if (f.sort === 'price-desc') return b.dataset.price - a.dataset.price;
        if (f.sort === 'new') return (b.dataset.new || '').localeCompare(a.dataset.new || '');
        return a.dataset.sort - b.dataset.sort;
      });
      sorted.forEach(function (c) {
        var ok = (!f.type || c.dataset.type === f.type) && (!f.for || c.dataset.for === f.for || c.dataset.for === 'unisex') && (!f.size || c.dataset.size === f.size) &&
          (!f.price || (+c.dataset.price <= +f.price));
        c.hidden = !ok; if (ok) shown++; grid.appendChild(c);
      });
      count.textContent = shown + (shown === 1 ? ' fragrance' : ' fragrances');
      $('[data-no-results]').hidden = shown > 0;
    }
    filt.addEventListener('change', apply); filt.addEventListener('reset', function () { setTimeout(apply, 0); }); apply();
  })();

  /* =================== PRODUCT: gallery + zoom + quantity =================== */
  var gal = $('[data-gallery]');
  if (gal) (function () {
    var main = $('[data-gallery-main]', gal), thumbs = $$('[data-thumb]', gal);
    thumbs.forEach(function (t) { t.addEventListener('click', function () {
      thumbs.forEach(function (x) { x.setAttribute('aria-current', 'false'); }); t.setAttribute('aria-current', 'true');
      main.src = t.getAttribute('data-thumb'); main.alt = t.getAttribute('data-alt') || main.alt;
    }); });
    var zoomBox = $('[data-zoom]', gal);
    zoomBox.addEventListener('mousemove', function (e) { if (window.innerWidth < 900) return; var r = zoomBox.getBoundingClientRect();
      main.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; zoomBox.classList.add('zoomed'); });
    zoomBox.addEventListener('mouseleave', function () { zoomBox.classList.remove('zoomed'); });
    zoomBox.addEventListener('click', function () { zoomBox.classList.toggle('zoomed'); });
    TB.track('view_item', { currency: 'ZAR' });
  })();
  $$('[data-step]').forEach(function (b) { b.addEventListener('click', function () {
    var inp = b.parentNode.querySelector('input'); var v = Math.max(+inp.min || 1, Math.min(+inp.max || 99, (+inp.value || 1) + (+b.getAttribute('data-step')))); inp.value = v;
  }); });
  var giftMsg = $('[data-gift-msg]');
  if (giftMsg) { var gm = $('textarea', giftMsg); gm.addEventListener('input', function () { $('[data-gift-count]').textContent = gm.value.length; try { sessionStorage.setItem('tb_gift_msg', gm.value); } catch (e) { /* ignore */ } });
    $('[name=gift]').addEventListener('change', function (e) { giftMsg.hidden = !e.target.checked; }); }

  /* =================== CART PAGE =================== */
  var cartEl = $('[data-cart-page]');
  function renderCart() {
    if (!cartEl) return;
    var lines = TB.bag.lines();
    if (!lines.length) { cartEl.innerHTML = '<p class="empty">' + TB.t('bag_empty') + '</p><p class="center"><a class="btn btn-primary" href="' + TB.urls.collection + '">' + TB.t('shop') + '</a></p>'; return; }
    cartEl.innerHTML = '<div class="cart-grid"><div>' + lines.map(function (l, i) {
      if (!TB.products[TB.key(l)].giftable) return TB.lineHtml(l, i);
      return TB.lineHtml(l, i) + '<label class="check gift-toggle"><input type="checkbox" data-gift-line="' + i + '"' + (l.gift ? ' checked' : '') + '> ' + TB.t('make_gift') + ' (' + TB.t('gift_box') + (TB.gift ? ' + ' + TB.money(TB.gift) + ' ' + TB.t('each') : ', ' + TB.t('complimentary')) + ')</label>';
    }).join('') + '</div><aside class="summary"><p class="eyebrow gold">' + TB.t('summary') + '</p><div class="sum"><span>' + TB.t('subtotal') + '</span><span>' + TB.money(TB.bag.subtotal()) + '</span></div>' +
      '<div class="sum muted"><span>' + TB.t('delivery') + '</span><span>' + TB.t('at_checkout') + '</span></div><a class="btn btn-primary" href="' + TB.urls.checkout + '">' + TB.t('secure') + '</a>' +
      '<p class="fine">' + TB.t('pay_methods') + '</p></aside></div>';
  }
  if (cartEl) { renderCart(); d.addEventListener('tb:bag', renderCart); d.addEventListener('tb:lang', renderCart);
    cartEl.addEventListener('change', function (e) { var g = e.target.closest('[data-gift-line]'); if (g) TB.bag.gift(+g.getAttribute('data-gift-line'), g.checked); }); }

  /* =================== CHECKOUT: 3 steps on one page =================== */
  var co = $('[data-checkout]');
  if (co) (function () {
    var prov = JSON.parse($('#prov-data').textContent), steps = $$('[data-step-panel]', co), bar = $$('[data-progress] li', co);
    var state = { step: 1, code: '', quote: null };
    var f = function (n) { return co.querySelector('[name="' + n + '"]'); };
    try { var sp = sessionStorage.getItem('tb_province'); if (sp && f('province').querySelector('option[value="' + sp + '"]')) f('province').value = sp;
      var gmsg = sessionStorage.getItem('tb_gift_msg'); if (gmsg) f('gift_message').value = gmsg; } catch (e) { /* ignore */ }
    if (!TB.bag.lines().length) { co.innerHTML = '<p class="empty">' + TB.t('bag_empty') + '</p><p class="center"><a class="btn btn-primary" href="' + TB.urls.collection + '">' + TB.t('shop') + '</a></p>'; return; }
    TB.track('begin_checkout', { currency: 'ZAR', value: TB.bag.subtotal() / 100 });

    function local() {   // instant estimate in the browser; the server re-checks everything
      var sub = 0, gift = 0, alloc = 0;
      TB.bag.lines().forEach(function (l) { var p = TB.products[TB.key(l)]; sub += p.price * l.qty; if (l.gift) gift += TB.gift * l.qty; if (p.alloc) alloc += l.qty; });
      var p = prov[f('province').value], del = p ? p.fee : null; if (del !== null && TB.freeOver && sub >= TB.freeOver) del = 0;
      return { subtotal: sub, gift_fee: gift, delivery: del, discount: state.quote ? state.quote.discount : 0, alloc: alloc };
    }
    function summary() {
      var q = state.quote && state.quote.fresh ? state.quote : local();
      $('[data-co-lines]').innerHTML = TB.bag.lines().map(function (l) { var p = TB.products[TB.key(l)];
        return '<div class="sum"><span>' + l.qty + ' × ' + TB.esc(p.name) + (p.variant ? ' (' + TB.esc(p.variant) + ')' : '') + (l.gift ? ' <span class="gold">' + TB.t('gift') + '</span>' : '') + '</span><span>' + TB.money(p.price * l.qty) + '</span></div>'; }).join('');
      var total = q.subtotal + q.gift_fee + (q.delivery || 0) - (q.discount || 0);
      $('[data-co-sums]').innerHTML = (q.gift_fee ? '<div class="sum"><span>' + TB.t('gift_boxes') + '</span><span>' + TB.money(q.gift_fee) + '</span></div>' : '') +
        '<div class="sum"><span>' + TB.t('delivery') + '</span><span>' + (q.delivery === null ? TB.t('choose_province') : q.delivery === 0 ? TB.t('free') : TB.money(q.delivery)) + '</span></div>' +
        (q.discount ? '<div class="sum gold"><span>' + TB.t('discount') + '</span><span>−' + TB.money(q.discount) + '</span></div>' : '') +
        '<div class="sum total"><span>' + TB.t('total') + '</span><span>' + TB.money(total) + '</span></div>';
      var p = prov[f('province').value], warn = $('[data-prov-warn]');
      if (p && local().alloc > 0 && p.free < local().alloc) { warn.hidden = false; warn.textContent = p.free <= 0 ? TB.t('prov_out', { p: p.name }) : TB.t('prov_few', { n: p.free, p: p.name }); }
      else warn.hidden = true;
      var dd = $('[data-del-days]'); if (dd) dd.textContent = p ? p.name + ': ' + TB.money(p.fee) + (TB.freeOver && q.subtotal >= TB.freeOver ? ' ' + TB.t('free_order') : '') + ' · ' + p.days : '';
    }
    function go(n) {
      state.step = n;
      steps.forEach(function (s) { var k = +s.getAttribute('data-step-panel'); s.hidden = k !== n; });
      bar.forEach(function (li, i) { li.classList.toggle('done', i + 1 < n); li.classList.toggle('now', i + 1 === n); li.setAttribute('aria-current', i + 1 === n ? 'step' : 'false'); });
      var h = $('[data-step-panel="' + n + '"] h2', co); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      co.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    function valid1() {
      var err = '', need = ['name', 'mobile', 'email', 'street', 'city', 'province', 'postal'];
      need.forEach(function (n) { f(n).removeAttribute('aria-invalid'); });
      need.forEach(function (n) { if (!err && !f(n).value.trim()) { err = TB.t('fill', { field: f(n).closest('.field').querySelector('label').textContent }); f(n).setAttribute('aria-invalid', 'true'); f(n).focus(); } });
      if (!err && !/^\S+@\S+\.\S+$/.test(f('email').value)) { err = TB.t('bad_email'); f('email').setAttribute('aria-invalid', 'true'); }
      if (!err && !/^(\+?27|0)\d{9}$/.test(f('mobile').value.replace(/[\s()-]/g, ''))) { err = TB.t('bad_mobile'); f('mobile').setAttribute('aria-invalid', 'true'); }
      if (!err && !/^\d{4}$/.test(f('postal').value.trim())) { err = TB.t('bad_postal'); f('postal').setAttribute('aria-invalid', 'true'); }
      var p = prov[f('province').value]; if (!err && p && local().alloc > 0 && p.free < local().alloc) err = $('[data-prov-warn]').textContent;
      $('[data-err="1"]').textContent = err; return !err;
    }
    co.addEventListener('change', function (e) { if (e.target.name === 'province') { state.quote = null; summary(); } });
    co.addEventListener('click', function (e) {
      var t = e.target.closest('[data-go],[data-apply-code]'); if (!t) return;
      if (t.hasAttribute('data-apply-code')) { e.preventDefault(); applyCode(); return; }
      var to = +t.getAttribute('data-go'); if (to > state.step && state.step === 1 && !valid1()) return; go(to);
    });
    function applyCode() {
      var code = f('code').value.trim(), msg = $('[data-code-msg]'); if (!code) return;
      if (TB.static) { msg.textContent = TB.t('code_preview'); return; }
      TB.api('quote', { items: TB.bag.lines(), province: f('province').value, code: code }).then(function (r) {
        if (r.error) { msg.textContent = r.error; msg.className = 'form-msg'; state.quote = null; }
        else { r.fresh = true; state.quote = r; msg.textContent = TB.t('code_ok'); msg.className = 'form-msg ok'; }
        summary();
      });
    }
    co.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('[data-place]', co), err = $('[data-err="3"]'); err.textContent = '';
      if (!valid1()) { go(1); return; }
      if (!f('agree').checked) { err.textContent = TB.t('accept'); return; }
      var data = TB.formData(co); data.items = TB.bag.lines(); data.method = (co.querySelector('[name=method]:checked') || {}).value; data.lang = TB.lang;
      btn.disabled = true; btn.textContent = TB.t('placing');
      if (TB.static) { setTimeout(function () { var ref = 'TB-' + (100000 + Math.floor(Math.random() * 900000));
        TB.bag.clear(); location.href = TB.base + 'order/?preview=' + ref + '&m=' + data.method; }, 700); return; }
      TB.api('checkout', data).then(function (r) {
        if (r.error) { err.textContent = r.error; btn.disabled = false; btn.textContent = TB.t('place'); return; }
        TB.bag.clear(); try { sessionStorage.removeItem('tb_gift_msg'); } catch (x) { /* ignore */ }
        if (r.payfast) {
          var form = d.createElement('form'); form.method = 'post'; form.action = r.payfast.url;
          Object.keys(r.payfast.fields).forEach(function (k) { var i = d.createElement('input'); i.type = 'hidden'; i.name = k; i.value = r.payfast.fields[k]; form.appendChild(i); });
          d.body.appendChild(form); form.submit(); return;
        }
        location.href = r.redirect;
      });
    });
    d.addEventListener('tb:lang', summary);
    summary(); go(1);
  })();

  /* =================== ORDER PAGE: proof upload + demo payment =================== */
  var proof = $('[data-proof]');
  if (proof) proof.addEventListener('submit', function (e) {
    e.preventDefault(); var msg = $('.form-msg', proof), btn = $('button', proof), fd = new FormData(proof);
    btn.disabled = true; btn.textContent = TB.t('uploading');
    fetch(proof.action, { method: 'POST', body: fd, headers: { 'X-CSRF': TB.csrf }, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (r) {
      if (r.error) { msg.textContent = r.error; btn.disabled = false; btn.textContent = TB.t('upload'); return; }
      proof.innerHTML = '<p class="ok-msg serif-i" style="font-size:1.4rem">' + TB.esc(TB.t('upload_ok')) + '</p>';
    }).catch(function () { msg.textContent = TB.t('upload_fail'); btn.disabled = false; btn.textContent = TB.t('upload'); });
  });
  $$('[data-demo-pay]').forEach(function (b) { b.addEventListener('click', function () {
    b.disabled = true;
    TB.api('demo-pay', { ref: b.getAttribute('data-ref'), t: b.getAttribute('data-t'), approve: b.getAttribute('data-demo-pay') === '1' }).then(function (r) {
      if (r.error) { b.disabled = false; alert(r.error); return; } location.href = r.redirect; });
  }); });
  var pv2 = $('[data-preview-order]');
  if (pv2) { var qs = new URLSearchParams(location.search); $$('[data-pv-ref]').forEach(function (el) { el.textContent = qs.get('preview') || 'TB-000000'; });
    $$('[data-pv-method]').forEach(function (el) { el.hidden = el.getAttribute('data-pv-method') !== (qs.get('m') || 'eft'); }); }
  if ($('[data-purchase]')) TB.track('purchase', JSON.parse($('[data-purchase]').textContent));

  /* =================== EVENTS: tabs + share =================== */
  var tabs = $$('[role=tab]');
  tabs.forEach(function (t) { t.addEventListener('click', function () {
    tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); x.tabIndex = x === t ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = x !== t; });
  }); t.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var i = tabs.indexOf(t), n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; n.click(); n.focus(); } }); });
  $$('[data-copy-link]').forEach(function (b) { b.addEventListener('click', function () {
    var done = function () { b.textContent = 'Link copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href.split('#')[0]).then(done, done); else done();
  }); });
})();
