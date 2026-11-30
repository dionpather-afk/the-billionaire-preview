/* The Billionaire — site-wide behaviour: Crest Dial menu, bag, forms, consent, motion. */
(function () {
  'use strict';
  var TB = window.TB || {};
  var d = document, body = d.body;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var store = {
    get: function (k, f) { try { var v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch (e) { return f; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  TB.store = store;
  TB.money = function (c) { var r = c / 100; return 'R' + r.toLocaleString('en-ZA', { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }).replace(/,/g, ' '); };
  TB.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  TB.api = function (path, data, opts) {
    opts = opts || {};
    return fetch(TB.base + 'api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': TB.csrf }, body: JSON.stringify(data || {}), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { error: 'Something went wrong. Please try again.' }; }).then(function (j) { if (!r.ok && !j.error) j.error = 'Something went wrong. Please try again.'; return j; }); })
      .catch(function () { return { error: 'No connection. Please check your internet and try again.' }; });
  };

  /* ---------- analytics (only after consent) ---------- */
  var consent = store.get('tb_consent', null);
  TB.track = function (name, params) {
    if (consent !== 'yes' || !window.gtag) return;
    try { window.gtag('event', name, params || {}); } catch (e) { /* ignore */ }
  };
  function loadAnalytics() {
    if (!TB.ga || window.gtag) return;
    var s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(TB.ga); d.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', TB.ga, { anonymize_ip: true });
  }
  var banner = $('[data-consent]');
  if (TB.ga && consent === null && banner) banner.hidden = false;
  if (consent === 'yes') loadAnalytics();
  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-consent-yes]')) { consent = 'yes'; store.set('tb_consent', 'yes'); banner.hidden = true; loadAnalytics(); }
    if (e.target.closest('[data-consent-no]')) { consent = 'no'; store.set('tb_consent', 'no'); banner.hidden = true; }
    if (e.target.closest('[data-cookie-settings]') && banner) banner.hidden = false;
    var wa = e.target.closest('a[href^="https://wa.me"]'); if (wa) TB.track('whatsapp_click');
  });

  /* ---------- Crest Dial ---------- */
  var dial = $('[data-dial]'), toggle = $('[data-dial-toggle]');
  if (dial) {
    if (reduce) dial.classList.add('list');
    if (store.get('tb_dial_seen', false)) body.classList.add('dial-seen');
    var items = $$('.dial-menu a', dial);
    var setOpen = function (open) {
      dial.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { store.set('tb_dial_seen', true); setTimeout(function () { (dial.querySelector('[aria-current]') || items[0]).focus(); }, reduce ? 0 : 250); }
    };
    toggle.addEventListener('click', function () { setOpen(!dial.classList.contains('open')); if (!dial.classList.contains('open')) body.classList.add('dial-seen'); });
    $$('[data-dial-close]', dial).forEach(function (el) { el.addEventListener('click', function () { setOpen(false); }); });
    dial.addEventListener('keydown', function (e) {
      if (!dial.classList.contains('open')) return;
      var i = items.indexOf(d.activeElement);
      if (e.key === 'Escape') { setOpen(false); toggle.focus(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === 'Tab') { // keep focus inside the open menu
        var f = [toggle].concat(items), k = f.indexOf(d.activeElement);
        e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
  }

  /* ---------- scroll state + reveal + counters ---------- */
  var lastY = 0, idle = null;
  var onScroll = function () {
    var y = window.scrollY; body.classList.toggle('scrolled', y > 40);
    // On phones the crest steps aside while scrolling down (so it never covers a button) and returns on scroll up or pause.
    if (dial && window.innerWidth < 1024 && !dial.classList.contains('open')) {
      body.classList.toggle('dial-away', y > lastY + 4 && y > 120);
      if (y < lastY - 4) body.classList.remove('dial-away');
      clearTimeout(idle); idle = setTimeout(function () { body.classList.remove('dial-away'); }, 1400);
    }
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function countUp(el) {
    var target = +el.getAttribute('data-count'); if (reduce || !target) return;
    var t0 = null, dur = 1600;
    var step = function (t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - k, 3)));
      el.textContent = v.toLocaleString('en-ZA').replace(/,/g, ' '); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  TB.observe = function (root) {
    var els = $$('.reveal:not(.in), [data-count]:not([data-counted])', root);
    if (!('IntersectionObserver' in window) || reduce) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (!x.isIntersecting) return; x.target.classList.add('in');
        if (x.target.hasAttribute('data-count')) { x.target.setAttribute('data-counted', '1'); countUp(x.target); } io.unobserve(x.target); });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  };
  TB.observe();

  /* ---------- page transitions fallback (browsers without view transitions) ---------- */
  if (!('onpagereveal' in window) && !reduce) {
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      var u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.hash && u.pathname === location.pathname || a.hasAttribute('download')) return;
      e.preventDefault(); body.classList.add('leaving'); setTimeout(function () { location.href = a.href; }, 300);
    });
    window.addEventListener('pageshow', function () { body.classList.remove('leaving'); });
  }

  /* ---------- language: English by default, isiZulu from the basket onwards (spec 4.6) ---------- */
  TB.lang = 'en';
  if (TB.zu) { try { TB.lang = localStorage.getItem('tb_lang') === 'zu' ? 'zu' : 'en'; } catch (e) { /* ignore */ } }
  TB.t = function (k, v) {
    var r = (TB.tr || {})[k] || [k, ''], s = TB.lang === 'zu' && r[1] ? r[1] : r[0];
    if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); });
    return s;
  };
  function applyLang() {
    $$('[data-zu]').forEach(function (el) {
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.textContent);
      el.textContent = TB.lang === 'zu' ? el.getAttribute('data-zu') : el.getAttribute('data-en');
    });
    $$('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === TB.lang ? 'true' : 'false'); });
    $$('[data-zu-block]').forEach(function (el) { el.hidden = TB.lang !== 'zu'; });
    $$('[data-en-block]').forEach(function (el) { el.hidden = TB.lang === 'zu' && !!el.getAttribute('data-en-block'); });
    d.documentElement.lang = TB.lang === 'zu' ? 'zu-ZA' : 'en-ZA';
  }
  TB.setLang = function (l) {
    TB.lang = l === 'zu' && TB.zu ? 'zu' : 'en';
    try { localStorage.setItem('tb_lang', TB.lang); } catch (e) { /* ignore */ }
    d.cookie = 'tb_lang=' + TB.lang + ';path=/;max-age=31536000;SameSite=Lax';
    applyLang(); renderBag(); d.dispatchEvent(new CustomEvent('tb:lang'));
  };
  d.addEventListener('click', function (e) { var b = e.target.closest('[data-lang]'); if (b) TB.setLang(b.getAttribute('data-lang')); });

  /* ---------- bag ---------- */
  var P = TB.products || {};
  var K = function (l) { return l.v ? l.id + ':' + l.v : String(l.id); };   // bag key: product, or product:size
  TB.key = K;
  var bag = store.get('tb_bag', []).filter(function (l) { return P[K(l)]; });
  TB.bag = {
    lines: function () { return bag; },
    count: function () { return bag.reduce(function (a, l) { return a + l.qty; }, 0); },
    subtotal: function () { return bag.reduce(function (a, l) { return a + P[K(l)].price * l.qty + (l.gift ? TB.gift * l.qty : 0); }, 0); },
    save: function () { store.set('tb_bag', bag); renderBag(); d.dispatchEvent(new CustomEvent('tb:bag')); },
    add: function (id, qty, gift, v) {
      id = +id; v = +v || 0; var key = v ? id + ':' + v : String(id), p = P[key]; if (!p) return;
      gift = !!gift && !!p.giftable;
      var line = bag.filter(function (l) { return K(l) === key && !!l.gift === gift; })[0];
      var inBag = bag.filter(function (l) { return K(l) === key; }).reduce(function (a, l) { return a + l.qty; }, 0);
      var can = Math.max(0, p.max - inBag); qty = Math.min(qty || 1, can);
      if (qty <= 0) { TB.bag.open(p.max > 0 ? TB.t('max', { n: p.max }) : TB.t('just_sold')); return; }
      if (line) line.qty += qty; else bag.push(v ? { id: id, v: v, qty: qty, gift: gift } : { id: id, qty: qty, gift: gift });
      TB.bag.save(); TB.bag.open(); TB.track('add_to_cart', { currency: 'ZAR', value: p.price / 100 * qty, items: [{ item_id: String(id), item_name: p.name, quantity: qty }] });
    },
    set: function (i, qty) {
      var l = bag[i]; if (!l) return; var p = P[K(l)];
      var others = bag.reduce(function (a, x, k) { return a + (K(x) === K(l) && k !== i ? x.qty : 0); }, 0);
      l.qty = Math.max(0, Math.min(qty, p.max - others));
      if (!l.qty) bag.splice(i, 1); TB.bag.save();
    },
    gift: function (i, on) { if (bag[i]) { bag[i].gift = !!on; TB.bag.save(); } },
    clear: function () { bag = []; TB.bag.save(); },
    open: function (note) { renderBag(note); var dr = $('[data-bag]'); dr.classList.add('open'); dr.removeAttribute('inert'); dr.setAttribute('aria-hidden', 'false'); body.style.overflow = 'hidden'; setTimeout(function () { $('.x', dr).focus(); }, 50); },
    close: function () { var dr = $('[data-bag]'); dr.classList.remove('open'); dr.setAttribute('inert', ''); dr.setAttribute('aria-hidden', 'true'); body.style.overflow = ''; }
  };
  function lineHtml(l, i, compact) {
    var p = P[K(l)];
    return '<div class="line-item"><img src="' + TB.esc(p.img) + '" alt=""><div><h3><a href="' + TB.esc(p.url) + '">' + TB.esc(p.name) + '</a></h3>' +
      '<div class="sub">' + TB.esc(p.descriptor) + (p.size ? ' · ' + TB.esc(p.size) : '') + (l.gift ? ' · <span class="gold">' + TB.t('gift_box') + '</span>' : '') + '</div>' +
      '<div><span class="qty"><button type="button" data-q="' + i + '" data-d="-1" aria-label="One less">−</button><span aria-live="polite">' + l.qty + '</span><button type="button" data-q="' + i + '" data-d="1" aria-label="One more">+</button></span>' +
      '<button type="button" class="remove" data-rm="' + i + '">' + TB.t('remove') + '</button></div></div><div class="price">' + TB.money(p.price * l.qty) + '</div></div>';
  }
  TB.lineHtml = lineHtml;
  function renderBag(note) {
    var n = TB.bag.count();
    $$('[data-bag-count]').forEach(function (el) { el.textContent = n; if (n) el.removeAttribute('data-zero'); else el.setAttribute('data-zero', ''); });
    var b = $('[data-bag-body]'), f = $('[data-bag-foot]'); if (!b) return;
    b.innerHTML = (note ? '<p class="form-msg">' + TB.esc(note) + '</p>' : '') + (bag.length ? bag.map(function (l, i) { return lineHtml(l, i); }).join('') : '<p class="empty">' + TB.t('bag_empty') + '<br><a class="link-btn" href="' + TB.urls.collection + '">' + TB.t('shop') + '</a></p>');
    f.innerHTML = bag.length ? '<div class="sum"><span>' + TB.t('subtotal') + '</span><span>' + TB.money(TB.bag.subtotal()) + '</span></div><p class="fine">' + TB.t('del_at_co') + '</p>' +
      '<a class="btn btn-primary" href="' + TB.urls.checkout + '">' + TB.t('checkout') + '</a><a class="btn btn-secondary" href="' + TB.urls.cart + '">' + TB.t('view_bag') + '</a>' : '';
  }
  renderBag();
  d.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-open-bag],[data-close-bag],[data-q],[data-rm]'); if (!t) return;
    if (t.hasAttribute('data-add')) { e.preventDefault(); var form = t.closest('[data-product-form]');
      var vs = form && $('[name=variant]', form);
      if (vs && !vs.value) { var vm = $('[data-variant-msg]', form); if (vm) vm.textContent = 'Choose a size first.'; vs.focus(); return; }
      TB.bag.add(t.getAttribute('data-add'), form ? +$('[name=qty]', form).value : 1, form && $('[name=gift]', form) ? $('[name=gift]', form).checked : false, vs ? vs.value : 0); }
    else if (t.hasAttribute('data-open-bag')) TB.bag.open();
    else if (t.hasAttribute('data-close-bag')) TB.bag.close();
    else if (t.hasAttribute('data-q')) { var i = +t.getAttribute('data-q'); TB.bag.set(i, bag[i].qty + (+t.getAttribute('data-d'))); }
    else if (t.hasAttribute('data-rm')) TB.bag.set(+t.getAttribute('data-rm'), 0);
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('[data-bag].open')) TB.bag.close(); });
  window.addEventListener('storage', function (e) { if (e.key === 'tb_bag') { bag = store.get('tb_bag', []).filter(function (l) { return P[K(l)]; }); renderBag(); } });

  /* ---------- simple forms (sign-up, contact, RSVP) ---------- */
  TB.formData = function (form) {
    var o = {}; $$('input,select,textarea', form).forEach(function (el) { if (!el.name) return; o[el.name] = el.type === 'checkbox' ? el.checked : el.value; }); return o;
  };
  d.addEventListener('submit', function (e) {
    var form = e.target.closest('.js-form'); if (!form) return;
    e.preventDefault();
    var msg = $('.form-msg', form), btn = $('button[type=submit]', form), data = TB.formData(form), ep = form.getAttribute('data-endpoint');
    data.source = form.getAttribute('data-source') || '';
    msg.className = 'form-msg'; msg.textContent = '';
    btn.disabled = true; var label = btn.textContent; btn.textContent = 'Sending…';
    var done = function (r) {
      btn.disabled = false; btn.textContent = label;
      if (r.error) { msg.textContent = r.error; return; }
      if (r.redirect) { location.href = r.redirect; return; }
      var thanks = form.getAttribute('data-thanks') || 'Thank you. You are in the circle.';
      if (r.status === 'waitlist') thanks = 'This event is full, so you are on the waiting list. We will contact you if a place opens.';
      if (r.status === 'confirmed' && ep.indexOf('rsvp') === 0) thanks = 'Your place is confirmed. We have emailed you the details.';
      form.innerHTML = '<p class="ok-msg serif-i" style="font-size:1.6rem;grid-column:1/-1">' + TB.esc(thanks) + '</p>' + (TB.static ? '<p class="fine" style="grid-column:1/-1">Preview: nothing was sent.</p>' : '');
      TB.track(ep.indexOf('rsvp') === 0 ? 'rsvp' : ep === 'contact' ? 'contact_submit' : 'sign_up');
    };
    if (TB.static && ep === 'find-order') return setTimeout(function () { done({ error: 'Preview: Find my order works on the live site.' }); }, 400);
    if (TB.static) return setTimeout(function () { done(data.website ? {} : (ep.indexOf('rsvp') === 0 ? { status: 'confirmed' } : {})); }, 500);
    var file = form.querySelector('input[type=file]');
    if (file && file.files.length) {   // with a photo: send as a normal upload
      var fd = new FormData(form); fd.append('source', data.source);
      fetch(TB.base + 'api/' + ep, { method: 'POST', body: fd, headers: { 'X-CSRF': TB.csrf }, credentials: 'same-origin' })
        .then(function (r) { return r.json(); }).then(done).catch(function () { done({ error: 'Upload failed. Please try again.' }); });
      return;
    }
    TB.api(ep, data).then(done);
  });
  applyLang();
})();
