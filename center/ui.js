/* ============================================================
   MADAR — ui.js
   Small, boring helpers: escaping, toasts, modals, printing,
   downloads. No business logic lives here.
   ============================================================ */
window.UI = (function () {
  'use strict';
  var C = window.MADAR;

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
  var toastTimer = null;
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
    var ms = opts.ms || (opts.action ? 9000 : 3600);
    setTimeout(function () { el.remove(); }, ms);
    return el;
  }

  /* ---------- modal ---------- */
  var openCount = 0;
  function closeModal() {
    var host = $('#modalHost');
    host.innerHTML = '';
    openCount = 0;
  }
  function modal(opts) {
    var host = $('#modalHost');
    host.innerHTML = '';
    var back = document.createElement('div');
    back.className = 'backdrop';
    back.innerHTML =
      '<div class="modal-card' + (opts.wide ? ' wide' : '') + (opts.slim ? ' slim' : '') + '" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3>' +
          '<button class="btn ghost icon sm x" type="button" data-x="1" aria-label="إغلاق">' + icon('x') + '</button></div>' +
        '<div class="modal-body">' + (opts.body || '') + '</div>' +
        (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
      '</div>';
    host.appendChild(back);
    openCount++;

    function shut() { host.innerHTML = ''; openCount = 0; }
    back.addEventListener('click', function (e) {
      if (e.target === back) shut();
    });
    back.querySelector('[data-x]').addEventListener('click', shut);
    document.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { shut(); document.removeEventListener('keydown', onKey); }
    });

    var first = back.querySelector('input:not([type=hidden]),select,textarea,button.primary');
    if (first) setTimeout(function () { first.focus(); if (first.select && first.type !== 'date') first.select(); }, 30);
    return shut;
  }

  function confirmBox(opts) {
    return new Promise(function (resolve) {
      var shut = modal({
        title: opts.title || 'تأكيد',
        slim: true,
        body: '<p style="font-size:var(--t-md);line-height:1.8">' + (opts.body || '') + '</p>' +
          (opts.extra || ''),
        foot: '<button class="btn" type="button" data-no="1">' + esc(opts.cancel || 'رجوع') + '</button>' +
          '<button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" type="button" data-yes="1">' +
          esc(opts.ok || 'تأكيد') + '</button>'
      });
      $('#modalHost').querySelector('[data-no]').addEventListener('click', function () { shut(); resolve(false); });
      $('#modalHost').querySelector('[data-yes]').addEventListener('click', function () {
        var extra = $('#modalHost').querySelector('[data-extra]');
        shut(); resolve(extra ? extra.value : true);
      });
    });
  }

  /* ---------- avatars ---------- */
  var HUES = [262, 205, 168, 24, 340, 288, 195, 130];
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
    var bg = 'linear-gradient(140deg,hsl(' + h + ' 62% 52%),hsl(' + (h + 26) + ' 66% 44%))';
    return '<span class="avatar ' + (cls || '') + '" style="background:' + bg + '" aria-hidden="true">' +
      esc(initials(name)) + '</span>';
  }

  /* ---------- formatting ---------- */
  function money(p, opts) {
    opts = opts || {};
    var txt = '<span class="num">' + C.fmtP(p) + '</span>';
    if (opts.cur === false) return txt;
    return '<span class="money">' + txt + '<span class="cur">ج.م</span></span>';
  }
  function time(t) { return '<span class="num">' + esc(t || '') + '</span>'; }
  function num(p) { return '<span class="num">' + C.fmtP(p) + '</span>'; }

  /* ---------- downloads ---------- */
  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function downloadCSV(filename, rows) {
    var csv = rows.map(function (r) {
      return r.map(function (cell) {
        var s = String(cell === null || cell === undefined ? '' : cell);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n');
    download(filename, '\uFEFF' + csv, 'text/csv;charset=utf-8');
  }

  /* ---------- print ---------- */
  function printHTML(html) {
    var root = $('#printRoot');
    root.innerHTML = '<div class="sheet">' + html + '</div>';
    var done = function () {
      window.removeEventListener('afterprint', done);
      setTimeout(function () { root.innerHTML = ''; }, 400);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 60);
  }

  /* ---------- misc ---------- */
  function waOpen(phone, text) {
    var link = C.waLink(phone, text);
    if (!link) { toast('مفيش رقم واتساب صالح للطالب ده', { kind: 'bad' }); return false; }
    window.open(link, '_blank', 'noopener');
    return true;
  }
  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 200);
    };
  }
  // «الجمعة 11 ديسمبر 2026» — never a bare 12/11
  function longDate(s) {
    var d = C.parseDate(s);
    if (isNaN(d.getTime())) return '';
    return C.DAYS_AR[d.getDay()] + ' ' + C.fmtDate(s);
  }
  function todayLabel() {
    var d = new Date();
    return C.DAYS_AR[d.getDay()] + '، ' + C.fmtDate(C.dateKey(d));
  }

  return {
    $: $, $$: $$, esc: esc, icon: icon, toast: toast,
    modal: modal, closeModal: closeModal, confirm: confirmBox,
    avatar: avatar, initials: initials, hueOf: hueOf,
    money: money, num: num, time: time,
    download: download, downloadCSV: downloadCSV, printHTML: printHTML,
    waOpen: waOpen, debounce: debounce, todayLabel: todayLabel, longDate: longDate
  };
})();
