/* TANTAWE POS — shared helpers for the screens. */
(function () {
  'use strict';
  var P = window.POS;

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function money(p) { return P.fmt(p); }
  function egp(p) { return P.fmt(p) + ' ج.م'; }
  function qty(q) { return P.fmtQty(q); }

  var paths = {
    cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2.5 3.5h2.2l2.4 11.2h11.4l2-8.2H6"/>',
    receipt: '<path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h3"/>',
    box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 14.4a7.6 7.6 0 0 0 0-4.8l2-1.2-2-3.4-2 1.2a7.6 7.6 0 0 0-4.1-2.4L13 1.5h-4l-.3 2.3A7.6 7.6 0 0 0 4.6 6.2l-2-1.2-2 3.4 2 1.2a7.6 7.6 0 0 0 0 4.8l-2 1.2 2 3.4 2-1.2a7.6 7.6 0 0 0 4.1 2.4l.3 2.3h4l.3-2.3a7.6 7.6 0 0 0 4.1-2.4l2 1.2 2-3.4z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.2 16.2 21 21"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
    printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    download: '<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 20h16"/>',
    upload: '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M4 20h16"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M14.5 5.5 18.5 9.5"/>',
    alert: '<path d="M12 3.5 21 20H3z"/><path d="M12 9.5v5M12 17.2v.6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5"/>',
    card: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/>',
    cash: '<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
    ret: '<path d="M9 4 4 9l5 5"/><path d="M4 9h9.5A6 6 0 0 1 20 15v3"/>'
  };
  function icon(name, size) {
    var p = paths[name] || '';
    var s = size || 24;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  var mark = '<svg class="mark" viewBox="0 0 240 240" fill="none" aria-hidden="true">' +
    '<g stroke="currentColor" stroke-width="6">' +
    '<rect x="58" y="58" width="124" height="124"/><rect x="58" y="58" width="124" height="124" transform="rotate(45 120 120)"/>' +
    '</g><path d="M120 74v92M92 106h56" stroke="currentColor" stroke-width="11" stroke-linecap="round"/></svg>';

  // phone numbers, dates and codes must not be re-ordered by the RTL text flow
  function ltr(v) { return '<span dir="ltr">' + esc(v) + '</span>'; }

  // minus / plus signs must not jump to the other side of the number in RTL
  function neg(p) { return '<span dir="ltr">-' + P.fmt(p) + '</span>'; }
  function signed(p) { return '<span dir="ltr">' + (p > 0 ? '+' : '') + P.fmt(p) + '</span>'; }

  function payLabel(s) {
    if (s.payCard > 0 && s.payCash > 0) return 'مختلط';
    if (s.payCard > 0) return 'فيزا';
    return 'كاش';
  }

  window.H = { esc: esc, money: money, egp: egp, qty: qty, icon: icon, mark: mark, payLabel: payLabel, neg: neg, signed: signed, ltr: ltr, P: P };
})();
