/* TANTAWE POS — the sale screen: catalog on one side, the ticket on the other. */
(function () {
  'use strict';
  var P = window.POS, H = window.H, esc = H.esc, money = H.money, icon = H.icon;

  function products() {
    var S = P.state();
    return (S.products || []).filter(function (p) { return !p.archived; });
  }

  function categories() {
    var seen = {}, out = [];
    products().forEach(function (p) {
      var c = p.category || 'من غير قسم';
      if (!seen[c]) { seen[c] = 1; out.push(c); }
    });
    return out.sort();
  }

  function inCartQty(pid) {
    var n = 0;
    window.UI.cart.forEach(function (l) { if (l.pid === pid) n += l.qty; });
    return n;
  }

  function filtered() {
    var UI = window.UI, q = (UI.saleQ || '').trim().toLowerCase();
    return products().filter(function (p) {
      if (UI.prodCat && (p.category || 'من غير قسم') !== UI.prodCat) return false;
      if (!q) return true;
      return (p.name || '').toLowerCase().indexOf(q) >= 0 || String(p.barcode || '').indexOf(q) >= 0;
    }).sort(function (a, b) {
      var ca = a.category || 'من غير قسم', cb = b.category || 'من غير قسم';
      return ca === cb ? String(a.name).localeCompare(String(b.name), 'ar') : String(ca).localeCompare(String(cb), 'ar');
    });
  }

  function tile(p) {
    var n = inCartQty(p.id);
    var stock = p.stock === null || p.stock === undefined ? null : p.stock;
    var cls = stock === null ? '' : stock <= 0 ? ' out' : stock <= 3 ? ' low' : '';
    var stockTxt = stock === null ? '' : (stock <= 0 ? 'خلص' : P.fmtQty(stock) + ' ' + (p.unit || 'قطعة'));
    return '<button class="tile" data-act="add" data-id="' + esc(p.id) + '" aria-label="' + esc(p.name) + '">' +
      (n ? '<span class="in-cart">' + n + '</span>' : '') +
      '<span class="t-name">' + esc(p.name) + '</span>' +
      '<span class="t-foot"><span class="t-price">' + money(p.price) + '</span>' +
      '<span class="t-stock' + cls + '">' + esc(stockTxt) + '</span></span></button>';
  }

  function gridHtml() {
    var list = filtered();
    return list.length ? list.map(tile).join('') :
      '<div class="empty" style="grid-column:1/-1"><b>' + (products().length ? 'مفيش نتيجة للبحث ده' : 'مفيش أصناف لسه') + '</b>' +
      (products().length ? 'جرّب اسم تاني أو امسح الباركود' : 'ضيف الأصناف من تبويب «الأصناف»') + '</div>';
  }

  function catalog() {
    var UI = window.UI;
    var cats = categories();
    var chips = '<button class="chip' + (!UI.prodCat ? ' on' : '') + '" data-act="cat" data-cat="">الكل</button>' +
      cats.map(function (c) {
        return '<button class="chip' + (UI.prodCat === c ? ' on' : '') + '" data-act="cat" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('');
    var tiles = gridHtml();
    return '<section class="catalog">' +
      '<div class="cat-head">' +
      '<div class="scan-wrap">' +
      '<span class="s-ico">' + icon('search', 19) + '</span>' +
      '<input class="input" id="scan" autocomplete="off" inputmode="search" enterkeyhint="done" ' +
      'placeholder="امسح الباركود أو ابحث بالاسم…" value="' + esc(UI.saleQ || '') + '" data-inp="sale-q">' +
      '</div>' +
      '<div class="cats">' + chips + '</div>' +
      '</div>' +
      '<div class="grid">' + tiles + '</div>' +
      '</section>';
  }

  function cartPanel(t) {
    var UI = window.UI, S = P.state();
    var shift = P.currentShift();
    var count = UI.cart.reduce(function (a, l) { return a + l.qty; }, 0);
    var lines = UI.cart.length ? UI.cart.map(function (l, i) {
      var c = t.lines[i] || { final: l.price * l.qty, lineDisc: 0 };
      var stock = l.stock;
      var warn = (stock !== null && stock !== undefined && stock < l.qty) ?
        ' <span class="l-disc">رصيد ' + P.fmtQty(stock) + '</span>' : '';
      return '<div class="cline">' +
        '<div class="l-body">' +
        '<button class="l-name" data-act="line-open" data-i="' + i + '">' + esc(l.name) + '</button>' +
        '<div class="l-meta">' + money(l.price) + ' × ' + l.qty +
        (c.lineDisc ? ' · <span class="l-disc">خصم ' + money(c.lineDisc) + '</span>' : '') + warn + '</div>' +
        '</div>' +
        '<div class="l-end">' +
        '<div class="l-sum">' + money(c.final) + '</div>' +
        '<div class="step"><button data-act="qty-dec" data-i="' + i + '" aria-label="أقل">' + icon('minus', 15) + '</button>' +
        '<span>' + l.qty + '</span>' +
        '<button data-act="qty-inc" data-i="' + i + '" aria-label="أكتر">' + icon('plus', 15) + '</button></div>' +
        '</div></div>';
    }).join('') : '<div class="empty"><b>السلة فاضية</b>دوس على الصنف أو امسح الباركود</div>';

    var payBtn = shift ?
      '<button class="btn primary pay-btn" data-act="pay-open"' + (UI.cart.length ? '' : ' disabled') + '>' +
      icon('cash', 20) + 'الدفع <span class="num" style="font-size:19px;font-weight:800">' + money(t.total) + '</span></button>' :
      '<button class="btn pay-btn" data-act="goto-shift" style="border-color:rgba(255,194,102,.4);color:var(--warn)">' +
      icon('clock', 19) + 'افتح وردية الأول</button>';

    return '<aside class="cart' + (UI.openCart ? ' open' : '') + '" id="cartPanel" aria-label="الفاتورة">' +
      '<div class="cart-head">' +
      '<h3>الفاتورة</h3>' +
      '<span class="badge neutral">' + count + ' قطعة</span>' +
      '<span class="grow"></span>' +
      (UI.cart.length ? '<button class="chip' + (UI.orderDisc ? ' on' : '') + '" data-act="disc-open">خصم' + (UI.orderDisc ? ' · ' + money(UI.orderDisc) : '') + '</button>' : '') +
      (UI.cart.length ? '<button class="icon-btn" data-act="cart-clear" aria-label="مسح الفاتورة">' + icon('trash', 18) + '</button>' : '') +
      '<button class="icon-btn close-cart" data-act="cart-close" aria-label="رجوع">' + icon('x', 18) + '</button>' +
      '</div>' +
      '<div class="cart-lines">' + lines + '</div>' +
      '<div class="cart-foot">' +
      '<div class="trow"><span>الإجمالي الفرعي</span><span class="v">' + money(t.gross) + '</span></div>' +
      (t.discounts ? '<div class="trow disc"><span>الخصم</span><span class="v">' + H.neg(t.discounts) + '</span></div>' : '') +
      '<div class="trow"><span>ض.ق.م ' + (S.settings.taxRate || 0) + '% (مضمنة)</span><span class="v">' + money(t.tax) + '</span></div>' +
      '<div class="trow total"><span>الإجمالي</span><span class="v">' + money(t.total) + '</span></div>' +
      payBtn +
      '</div></aside>';
  }

  function cartBar(t) {
    var UI = window.UI;
    if (!UI.cart.length || UI.openCart) return '';
    var count = UI.cart.reduce(function (a, l) { return a + l.qty; }, 0);
    return '<div class="cart-bar" data-act="cart-open" role="button" tabindex="0">' +
      '<div class="cb-info"><b>' + money(t.total) + ' ج.م</b><span>' + UI.cart.length + ' صنف · ' + count + ' قطعة</span></div>' +
      '<button class="btn primary" data-act="cart-open">السلة ' + icon('cart', 18) + '</button></div>';
  }

  window.Views = window.Views || {};
  // repaint only the product tiles, so typing in the search box is never interrupted
  window.Views.refreshSaleGrid = function () {
    var g = document.querySelector('.grid');
    if (g) g.innerHTML = gridHtml();
  };
  window.Views.sale = function () {
    var UI = window.UI;
    var t = P.cartTotals(UI.cart, UI.orderDisc);
    return '<div class="sale">' + catalog() + cartPanel(t) + '</div>' + cartBar(t);
  };
})();
