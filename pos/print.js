/* TANTAWE POS — printed documents: 80mm thermal receipt, A4 invoice,
   shift close (Z) and the day report. Everything is plain HTML that the
   browser prints with the @page rules in pos.css. */
(function () {
  'use strict';
  var P = window.POS, H = window.H, esc = H.esc, money = H.money, ltr = H.ltr;

  function shop() {
    var s = (P.state() && P.state().settings) || {};
    return {
      name: s.shop || 'فاتورة', phone: s.phone || '', address: s.address || '',
      vat: s.vatNo || '', footer: s.footer || '', rate: s.taxRate || 0
    };
  }

  function head80() {
    var s = shop();
    return '<div class="d-center d-shop">' + esc(s.name) + '</div>' +
      (s.address ? '<div class="d-center d-meta">' + esc(s.address) + '</div>' : '') +
      (s.phone ? '<div class="d-center d-meta">ت: ' + ltr(s.phone) + '</div>' : '') +
      (s.vat ? '<div class="d-center d-meta">الرقم الضريبي: ' + ltr(s.vat) + '</div>' : '');
  }

  function headA4(docTitle, docNo, when, who) {
    var s = shop();
    return '<div class="d-h"><div>' +
      '<h1>' + esc(s.name) + '</h1>' +
      (s.address ? '<div class="d-meta">' + esc(s.address) + '</div>' : '') +
      (s.phone ? '<div class="d-meta">هاتف: ' + ltr(s.phone) + '</div>' : '') +
      (s.vat ? '<div class="d-meta">الرقم الضريبي: ' + ltr(s.vat) + '</div>' : '') +
      '</div><div class="d-doc"><b>' + esc(docTitle) + '</b>' +
      '<div class="d-meta">رقم: ' + esc(docNo) + '</div>' +
      '<div class="d-meta">التاريخ: ' + ltr(when) + '</div>' +
      (who ? '<div class="d-meta">الكاشير: ' + esc(who) + '</div>' : '') +
      '</div></div>';
  }

  function shiftNo(id) {
    var st = P.state();
    var sh = st && st.shifts ? st.shifts.filter(function (s) { return s.id === id; })[0] : null;
    return sh ? sh.no : '-';
  }

  /* ---------------- 80mm sale receipt ---------------- */
  function sale80(sale) {
    var s = shop();
    var lines = sale.lines.map(function (l) {
      var sub = l.lineDisc ? '<div class="d-meta">خصم ' + money(l.lineDisc) + '</div>' : '';
      return '<tr><td>' + esc(l.name) + sub + '</td><td class="n">' + l.qty + '</td><td class="n">' + money(l.final) + '</td></tr>';
    }).join('');
    var pay = '';
    if (sale.payCash > 0) pay += '<div class="d-row"><span>كاش</span><span>' + money(sale.cashTendered) + '</span></div>';
    if (sale.payCard > 0) pay += '<div class="d-row"><span>فيزا</span><span>' + money(sale.payCard) + '</span></div>';
    if (sale.change > 0) pay += '<div class="d-row d-big"><span>الباقي</span><span>' + money(sale.change) + '</span></div>';
    return head80() +
      '<div class="d-rule"></div>' +
      '<div class="d-row"><span>فاتورة رقم ' + sale.no + '</span><span>' + esc(P.stamp(sale.ts)) + '</span></div>' +
      '<div class="d-row"><span>وردية رقم ' + shiftNo(sale.shiftId) + '</span><span>' + esc((P.state().settings.cashier || '')) + '</span></div>' +
      '<div class="d-rule"></div>' +
      '<table class="d-items"><tr><th>الصنف</th><th class="n">كمية</th><th class="n">الإجمالي</th></tr>' + lines + '</table>' +
      '<div class="d-rule"></div>' +
      (sale.discounts ? '<div class="d-row"><span>قبل الخصم</span><span>' + money(sale.gross) + '</span></div>' +
        '<div class="d-row"><span>الخصم</span><span>' + H.neg(sale.discounts) + '</span></div>' : '') +
      '<div class="d-total"><span>الإجمالي</span><span>' + money(sale.total) + '</span></div>' +
      pay +
      '<div class="d-rule"></div>' +
      '<div class="d-row"><span>ض.ق.م ' + s.rate + '% (ضمن الإجمالي)</span><span>' + money(sale.tax) + '</span></div>' +
      '<div class="d-foot">' + esc(s.footer) + '</div>';
  }

  /* ---------------- A4 invoice ---------------- */
  function invoiceA4(sale) {
    var s = shop();
    var rows = sale.lines.map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.name) + '</td><td class="n">' + l.qty +
        '</td><td class="n">' + money(l.price) + '</td><td class="n">' + (l.lineDisc ? money(l.lineDisc) : '-') +
        '</td><td class="n">' + money(l.final) + '</td></tr>';
    }).join('');
    var pay = (sale.payCash > 0 ? '<div class="d-row"><span>مدفوع كاش</span><span>' + money(sale.payCash) + '</span></div>' : '') +
      (sale.payCard > 0 ? '<div class="d-row"><span>مدفوع فيزا</span><span>' + money(sale.payCard) + '</span></div>' : '') +
      (sale.change > 0 ? '<div class="d-row"><span>الباقي للعميل</span><span>' + money(sale.change) + '</span></div>' : '');
    return headA4('فاتورة مبيعات', 'رقم ' + sale.no, P.stamp(sale.ts), P.state().settings.cashier || '') +
      (sale.customer ? '<div class="d-meta">العميل: ' + esc(sale.customer) + '</div>' : '') +
      '<table class="d-items d-tbl"><tr><th>م</th><th>الصنف</th><th class="n">الكمية</th><th class="n">السعر</th><th class="n">الخصم</th><th class="n">الإجمالي</th></tr>' + rows + '</table>' +
      '<div style="display:flex;justify-content:space-between;gap:24px;margin-top:12px">' +
      '<div style="flex:1"></div><div style="width:78mm">' +
      '<div class="d-row"><span>الإجمالي قبل الخصم</span><span>' + money(sale.gross) + '</span></div>' +
      (sale.discounts ? '<div class="d-row"><span>الخصم</span><span>' + H.neg(sale.discounts) + '</span></div>' : '') +
      '<div class="d-row"><span>الصافي قبل الضريبة</span><span>' + money(sale.netSales) + '</span></div>' +
      '<div class="d-row"><span>ض.ق.م ' + s.rate + '% (مضمنة)</span><span>' + money(sale.tax) + '</span></div>' +
      '<div class="d-rule solid"></div>' +
      '<div class="d-total"><span>الإجمالي</span><span>' + money(sale.total) + '</span></div>' +
      '<div class="d-sec" style="margin-top:10px">الدفع</div>' + pay +
      '</div></div>' +
      '<div class="d-foot" style="margin-top:18px">' + esc(s.footer) + '</div>' +
      '<div class="d-sign"><div>توقيع البائع</div><div>توقيع العميل</div></div>';
  }

  /* ---------------- return (credit note) ---------------- */
  function ret80(ret) {
    var s = shop();
    var lines = ret.lines.map(function (l) {
      return '<tr><td>' + esc(l.name) + '</td><td class="n">' + l.qty + '</td><td class="n">' + money(l.amount) + '</td></tr>';
    }).join('');
    return head80() +
      '<div class="d-rule"></div>' +
      '<div class="d-center d-big">إشعار مرتجع رقم ' + ret.no + '</div>' +
      '<div class="d-row"><span>عن فاتورة رقم ' + ret.saleNo + '</span><span>' + esc(P.stamp(ret.ts)) + '</span></div>' +
      '<div class="d-rule"></div>' +
      '<table class="d-items"><tr><th>الصنف</th><th class="n">كمية</th><th class="n">المبلغ</th></tr>' + lines + '</table>' +
      '<div class="d-rule"></div>' +
      '<div class="d-total"><span>المسترد</span><span>' + money(ret.total) + '</span></div>' +
      '<div class="d-row"><span>طريقة الاسترداد</span><span>' + (ret.method === 'card' ? 'فيزا' : 'كاش') + '</span></div>' +
      (ret.reason ? '<div class="d-meta">السبب: ' + esc(ret.reason) + '</div>' : '') +
      '<div class="d-rule"></div>' +
      '<div class="d-row"><span>ض.ق.م ' + s.rate + '% (ضمن المسترد)</span><span>' + money(ret.tax) + '</span></div>' +
      '<div class="d-foot">' + esc(s.footer) + '</div>';
  }

  function retA4(ret) {
    var s = shop();
    var rows = ret.lines.map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.name) + '</td><td class="n">' + l.qty +
        '</td><td class="n">' + money(l.price) + '</td><td class="n">' + money(l.amount) + '</td></tr>';
    }).join('');
    return headA4('إشعار مرتجع', 'رقم ' + ret.no, P.stamp(ret.ts), P.state().settings.cashier || '') +
      '<div class="d-meta">مرتجع عن فاتورة رقم ' + ret.saleNo + '</div>' +
      '<table class="d-items d-tbl"><tr><th>م</th><th>الصنف</th><th class="n">الكمية</th><th class="n">السعر</th><th class="n">المبلغ</th></tr>' + rows + '</table>' +
      '<div style="display:flex;justify-content:flex-end;margin-top:12px"><div style="width:78mm">' +
      '<div class="d-row"><span>ض.ق.م ' + s.rate + '% (مضمنة)</span><span>' + money(ret.tax) + '</span></div>' +
      '<div class="d-rule solid"></div>' +
      '<div class="d-total"><span>إجمالي المسترد</span><span>' + money(ret.total) + '</span></div>' +
      '<div class="d-row"><span>طريقة الاسترداد</span><span>' + (ret.method === 'card' ? 'فيزا' : 'كاش') + '</span></div>' +
      '</div></div>' +
      (ret.reason ? '<div class="d-meta" style="margin-top:10px">السبب: ' + esc(ret.reason) + '</div>' : '') +
      '<div class="d-sign"><div>توقيع البائع</div><div>توقيع العميل</div></div>';
  }

  /* ---------------- shift close (Z) ---------------- */
  function shift80(sh) {
    var t = sh.totals || P.shiftTotals(sh.id);
    var s = shop();
    var diff = sh.diff || 0;
    return head80() +
      '<div class="d-rule"></div>' +
      '<div class="d-center d-big">تقفيل وردية رقم ' + sh.no + '</div>' +
      '<div class="d-row"><span>فتح</span><span>' + ltr(P.stamp(sh.openedAt)) + '</span></div>' +
      '<div class="d-row"><span>قفل</span><span>' + ltr(P.stamp(sh.closedAt)) + '</span></div>' +
      '<div class="d-row"><span>الكاشير</span><span>' + esc(sh.cashier || '-') + '</span></div>' +
      '<div class="d-rule"></div>' +
      '<div class="d-row"><span>عدد الفواتير</span><span>' + t.salesCount + '</span></div>' +
      '<div class="d-row"><span>إجمالي المبيعات</span><span>' + money(t.salesTotal) + '</span></div>' +
      '<div class="d-row"><span>كاش</span><span>' + money(t.cashSales) + '</span></div>' +
      '<div class="d-row"><span>فيزا</span><span>' + money(t.cardSales) + '</span></div>' +
      '<div class="d-row"><span>خصومات</span><span>' + money(t.discounts) + '</span></div>' +
      '<div class="d-row"><span>ض.ق.م (مضمنة)</span><span>' + money(t.tax) + '</span></div>' +
      '<div class="d-rule"></div>' +
      '<div class="d-row"><span>مرتجعات (' + t.returnsCount + ')</span><span>' + H.neg(t.returnsTotal) + '</span></div>' +
      '<div class="d-row"><span>منها كاش</span><span>' + H.neg(t.cashRefunds) + '</span></div>' +
      '<div class="d-rule"></div>' +
      '<div class="d-row"><span>نقدية بداية الوردية</span><span>' + money(sh.float) + '</span></div>' +
      '<div class="d-row d-big"><span>النقدية المتوقعة</span><span>' + money(t.expectedCash) + '</span></div>' +
      '<div class="d-row d-big"><span>العد الفعلي</span><span>' + money(sh.counted) + '</span></div>' +
      '<div class="d-total"><span>الفرق</span><span>' + (diff > 0 ? '+' : '') + money(diff) + '</span></div>' +
      (sh.note ? '<div class="d-meta">ملاحظة: ' + esc(sh.note) + '</div>' : '') +
      '<div class="d-rule"></div>' +
      '<div class="d-foot">' + esc(s.footer) + '</div>';
  }

  /* ---------------- day report (A4) ---------------- */
  function dayA4(t) {
    var s = shop();
    var prods = Object.keys(t.byProduct).map(function (k) { return t.byProduct[k]; })
      .sort(function (a, b) { return b.amount - a.amount; });
    var prodRows = prods.map(function (p, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td class="n">' + P.fmtQty(p.qty) +
        '</td><td class="n">' + money(p.amount) + '</td></tr>';
    }).join('') || '<tr><td colspan="4" style="text-align:center">لا توجد مبيعات</td></tr>';
    var shifts = P.state().shifts.filter(function (x) { return P.dayKey(x.openedAt) === t.day; })
      .map(function (x) {
        var tt = x.totals || P.shiftTotals(x.id);
        return '<tr><td>#' + x.no + '</td><td>' + esc(x.cashier || '-') + '</td><td class="n">' + tt.salesCount +
          '</td><td class="n">' + money(tt.salesTotal) + '</td><td class="n">' + money(tt.expectedCash) +
          '</td><td class="n">' + (x.closedAt ? money(x.counted) : 'مفتوحة') + '</td><td class="n">' +
          (x.closedAt ? H.signed(x.diff) : '-') + '</td></tr>';
      }).join('') || '<tr><td colspan="7" style="text-align:center">لا توجد ورديات</td></tr>';
    return headA4('تقرير يوم', t.day, t.day, '') +
      '<div class="d-sec">الحصيلة</div>' +
      '<table class="d-items d-tbl">' +
      '<tr><th>عدد الفواتير</th><td class="n">' + t.salesCount + '</td><th>إجمالي المبيعات</th><td class="n">' + money(t.salesTotal) + '</td></tr>' +
      '<tr><th>الخصومات</th><td class="n">' + money(t.discounts) + '</td><th>ض.ق.م (مضمنة)</th><td class="n">' + money(t.tax) + '</td></tr>' +
      '<tr><th>الصافي قبل الضريبة</th><td class="n">' + money(t.netSales) + '</td><th>عدد الأصناف المبيعة</th><td class="n">' + P.fmtQty(t.items) + '</td></tr>' +
      '<tr><th>كاش</th><td class="n">' + money(t.cash) + '</td><th>فيزا</th><td class="n">' + money(t.card) + '</td></tr>' +
      '<tr><th>مرتجعات (' + t.returnsCount + ')</th><td class="n">' + H.neg(t.returnsTotal) + '</td><th>منها كاش</th><td class="n">' + H.neg(t.cashRefunds) + '</td></tr>' +
      '</table>' +
      '<div class="d-sec">أفضل الأصناف</div>' +
      '<table class="d-items d-tbl"><tr><th>م</th><th>الصنف</th><th class="n">الكمية</th><th class="n">القيمة</th></tr>' + prodRows + '</table>' +
      '<div class="d-sec">الورديات</div>' +
      '<table class="d-items d-tbl"><tr><th>وردية</th><th>الكاشير</th><th class="n">فواتير</th><th class="n">مبيعات</th><th class="n">متوقع</th><th class="n">فعلي</th><th class="n">فرق</th></tr>' + shifts + '</table>' +
      '<div class="d-foot" style="margin-top:16px">' + esc(s.name) + ' — تقرير آلي من برنامج الكاشير</div>';
  }

  /* ---------------- printing ---------------- */
  function pageStyle(kind) {
    var st = document.getElementById('print-page');
    if (!st) {
      st = document.createElement('style');
      st.id = 'print-page';
      document.head.appendChild(st);
    }
    st.textContent = kind === 'receipt'
      ? '@page{size:80mm auto;margin:3mm}'
      : '@page{size:A4;margin:12mm}';
  }

  function run(kind, html) {
    var root = document.getElementById('print-root');
    if (!root) return;
    pageStyle(kind);
    root.className = kind;
    root.innerHTML = '<div class="doc ' + kind + '">' + html + '</div>';
    document.body.classList.add('printing');
    var clean = function () {
      document.body.classList.remove('printing');
      window.removeEventListener('afterprint', clean);
    };
    window.addEventListener('afterprint', clean);
    setTimeout(function () { try { window.print(); } catch (e) {} }, 80);
    setTimeout(clean, 8000);
  }

  window.Print = {
    sale80: sale80, invoiceA4: invoiceA4, ret80: ret80, retA4: retA4,
    shift80: shift80, dayA4: dayA4, run: run, shop: shop, pageStyle: pageStyle
  };
})();
