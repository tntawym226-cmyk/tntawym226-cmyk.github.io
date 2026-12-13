/* ============================================================
   نبض — ui.js
   Small, boring helpers: escaping, icons, toasts, modals, printing.
   No business logic lives here.
   ============================================================ */
window.UI = (function () {
  'use strict';
  var C = window.NABD;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function icon(id, cls) {
    return '<svg class="' + (cls || '') + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  }

  /* ---------- toasts ---------- */
  function toast(msg, opts) {
    opts = opts || {};
    var host = $('#toasts');
    var el = document.createElement('div');
    el.className = 'toast' + (opts.kind ? ' ' + opts.kind : '');
    el.innerHTML = '<span>' + esc(msg) + '</span>';
    if (opts.action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = opts.action.label;
      b.addEventListener('click', function () {
        try { opts.action.fn(); } finally { el.remove(); }
      });
      el.appendChild(b);
    }
    host.appendChild(el);
    setTimeout(function () { el.remove(); }, opts.ms || (opts.action ? 8000 : 3200));
    return el;
  }

  /* ---------- modal ---------- */
  function modal(opts) {
    var host = $('#modalHost');
    host.innerHTML = '';
    var back = document.createElement('div');
    back.className = 'backdrop';
    back.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '') + '">' +
        '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3>' +
          '<button class="btn ghost icon sm" type="button" data-x="1" aria-label="إغلاق">' + icon('x') + '</button></div>' +
        '<div class="modal-body">' + (opts.body || '') + '</div>' +
        (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
      '</div>';
    host.appendChild(back);

    function shut() { host.innerHTML = ''; }
    back.addEventListener('click', function (e) { if (e.target === back) shut(); });
    back.querySelector('[data-x]').addEventListener('click', shut);
    document.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { shut(); document.removeEventListener('keydown', onKey); }
    });
    var first = back.querySelector('input:not([type=hidden]):not([readonly]),select,textarea');
    if (first) setTimeout(function () { first.focus(); }, 40);
    return shut;
  }

  function confirmBox(opts) {
    return new Promise(function (resolve) {
      var shut = modal({
        title: opts.title || 'تأكيد',
        body: '<p style="font-size:var(--t-md);line-height:1.85">' + (opts.body || '') + '</p>' + (opts.extra || ''),
        foot: '<button class="btn" type="button" data-no="1">' + esc(opts.cancel || 'رجوع') + '</button>' +
          '<button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" type="button" data-yes="1">' +
          esc(opts.ok || 'تأكيد') + '</button>'
      });
      $('#modalHost').querySelector('[data-no]').addEventListener('click', function () { shut(); resolve(false); });
      $('#modalHost').querySelector('[data-yes]').addEventListener('click', function () {
        var extra = $('#modalHost').querySelector('[data-extra]');
        var val = extra ? extra.value : true;
        shut(); resolve(val === '' ? false : val);
      });
    });
  }

  /* ---------- avatars ---------- */
  var HUES = [174, 198, 210, 158, 36, 348, 268, 190];
  function hueOf(str) {
    var h = 0;
    for (var i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) % 997;
    return HUES[h % HUES.length];
  }
  function initials(name) {
    var parts = String(name || '؟').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '؟';
    if (parts.length === 1) return parts[0].slice(0, 2);
    return (parts[0][0] || '') + (parts[1][0] || '');
  }
  function avatar(name, cls) {
    var h = hueOf(name);
    var bg = 'linear-gradient(150deg,hsl(' + h + ' 44% 40%),hsl(' + (h + 14) + ' 50% 32%))';
    return '<span class="avatar ' + (cls || '') + '" style="background:' + bg + '" aria-hidden="true">' +
      esc(initials(name)) + '</span>';
  }

  /* ---------- numbers ---------- */
  function money(p) {
    return '<span class="money">' + C.fmtP(p) + '<i>ج.م</i></span>';
  }
  function moneyShort(p) {
    return '<span class="money">' + C.fmtShort(p) + '<i>ج.م</i></span>';
  }
  function num(v) { return '<span class="tnum">' + esc(v) + '</span>'; }
  function time(t) { return '<span class="tnum">' + esc(C.timeLabel(t) || '') + '</span>'; }

  /* ---------- downloads ---------- */
  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  /* ---------- print ---------- */
  function printHTML(html) {
    var root = $('#printRoot');
    root.innerHTML = html;
    var done = function () {
      window.removeEventListener('afterprint', done);
      setTimeout(function () { root.innerHTML = ''; }, 500);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 80);
  }

  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 180);
    };
  }

  return {
    $: $, $$: $$, esc: esc, icon: icon, toast: toast, modal: modal, confirm: confirmBox,
    avatar: avatar, initials: initials, hueOf: hueOf,
    money: money, moneyShort: moneyShort, num: num, time: time,
    download: download, printHTML: printHTML, debounce: debounce
  };
})();
