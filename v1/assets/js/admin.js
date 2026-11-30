/* Admin helpers: confirm risky buttons, reorder product photos, auto-print packing slips. */
(function () {
  'use strict';
  var d = document;
  if (d.body.hasAttribute('data-autoprint')) window.print();
  var menu = d.querySelector('.menu'); if (menu && window.innerWidth >= 1000) menu.open = true;
  // Read-only roles: show the details but lock every change form (the server refuses changes anyway)
  if (d.body.classList.contains('ro')) Array.prototype.forEach.call(d.querySelectorAll('form[method=post]:not(.keep) input, form[method=post]:not(.keep) select, form[method=post]:not(.keep) textarea'), function (el) { el.disabled = true; });
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-confirm]');
    if (b && !window.confirm(b.getAttribute('data-confirm'))) e.preventDefault();
  });
  var list = d.querySelector('[data-sortable]'), out = d.querySelector('[data-images-order]');
  if (!list || !out) return;
  var sync = function () { out.value = Array.prototype.map.call(list.querySelectorAll('[data-img]'), function (c) { return c.checked ? c.getAttribute('data-img') : ''; }).filter(Boolean).join('\n'); };
  var dragging = null;
  list.addEventListener('dragstart', function (e) { dragging = e.target.closest('li'); });
  list.addEventListener('dragover', function (e) { e.preventDefault(); var over = e.target.closest('li'); if (over && dragging && over !== dragging) list.insertBefore(dragging, over.compareDocumentPosition(dragging) & 4 ? over : over.nextSibling); });
  list.addEventListener('drop', function (e) { e.preventDefault(); sync(); });
  list.addEventListener('change', sync);
})();

/* Allocation map: pointing at a province or a table row highlights both. */
(function () {
  var card = document.querySelector('.map-card'); if (!card) return;
  var svg = card.querySelector('.za-map');
  function set(code) {
    svg.classList.toggle('focus', !!code);
    card.querySelectorAll('[data-prov]').forEach(function (el) { el.classList.toggle('on', el.getAttribute('data-prov') === code); });
  }
  card.addEventListener('mouseover', function (e) { var el = e.target.closest('[data-prov]'); set(el ? el.getAttribute('data-prov') : null); });
  card.addEventListener('mouseleave', function () { set(null); });
})();
