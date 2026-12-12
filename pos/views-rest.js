/* TANTAWE POS — the other screens: invoices, items, shift, reports, settings. */
(function () {
  'use strict';
  var P = window.POS, H = window.H, esc = H.esc, money = H.money, icon = H.icon;

  function head(title, sub, right) {
    return '<div class="screen-head"><div><h2>' + title + '</h2>' +
      (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="row">' + (right || '') + '</div></div>';
  }

  /* ---------------- invoices ---------------- */
  window.Views = window.Views || {};
  window.Views.sales = function () {
    var S = P.state(), UI = window.UI;
    var mode = UI.salesMode || 'today';
    var list, rows;
    if (mode === 'returns') {
      list = S.returns.slice().sort(function (a, b) { return b.ts.localeCompare(a.ts); });
      rows = list.map(function (r) {
        return '<button class="lrow" data-act="ret-open" data-id="' + esc(r.id) + '">' +
          '<div class="lr-main"><b>مرتجع رقم ' + r.no + ' · عن فاتورة رقم ' + r.saleNo + '</b>' +
          '<span>' + H.ltr(P.stamp(r.ts)) + ' · ' + (r.method === 'card' ? 'فيزا' : 'كاش') + '</span></div>' +
          '<div class="lr-side"><b style="color:var(--bad)">' + H.neg(r.total) + '</b></div></button>';
      }).join('');
    } else {
      list = S.sales.slice().sort(function (a, b) { return b.ts.localeCompare(a.ts); });
      if (mode === 'today') list = list.filter(function (s) { return P.dayKey(s.ts) === P.dayKey(); });
      var q = (UI.saleNoQ || '').trim();
      if (q) list = list.filter(function (s) { return String(s.no).indexOf(q) === 0; });
      rows = list.map(function (s) {
        var ret = (s.refunded || 0) > 0;
        return '<button class="lrow" data-act="sale-open" data-no="' + s.no + '">' +
          '<div class="lr-main"><b>فاتورة رقم ' + s.no + (ret ? ' · <span class="badge bad">مرتجع</span>' : '') + '</b>' +
          '<span>' + H.ltr(P.stamp(s.ts)) + ' · ' + s.lines.length + ' صنف · ' + H.payLabel(s) + '</span></div>' +
          '<div class="lr-side"><b>' + money(s.total) + '</b></div></button>';
      }).join('');
    }
    if (!rows) rows = '<div class="empty"><b>مفيش حاجة هنا</b>' +
      (mode === 'returns' ? 'مفيش مرتجعات مسجلة' : 'لسه مفيش فواتير') + '</div>';

    return '<div class="screen">' +
      head('الفواتير', 'اضغط على الفاتورة تطبعها أو ترجّع منها',
        '<button class="btn sm" data-act="goto-sale">' + icon('cart', 17) + 'بيع جديد</button>') +
      '<div class="row" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">' +
      '<button class="chip' + (mode === 'today' ? ' on' : '') + '" data-act="sales-mode" data-mode="today">النهاردة</button>' +
      '<button class="chip' + (mode === 'all' ? ' on' : '') + '" data-act="sales-mode" data-mode="all">كل الفواتير</button>' +
      '<button class="chip' + (mode === 'returns' ? ' on' : '') + '" data-act="sales-mode" data-mode="returns">المرتجعات</button>' +
      '</div>' +
      (mode !== 'returns' ? '<input class="input sm" style="margin-bottom:12px" inputmode="numeric" placeholder="رقم الفاتورة…" value="' + esc(UI.saleNoQ || '') + '" data-inp="sale-no-q">' : '') +
      '<div class="list">' + rows + '</div>' +
      '</div>';
  };

  /* ---------------- items ---------------- */
  function productRows() {
    var S = P.state(), UI = window.UI;
    var q = (UI.prodQ || '').trim().toLowerCase();
    var list = S.products.filter(function (p) {
      if (!q) return true;
      return (p.name || '').toLowerCase().indexOf(q) >= 0 || String(p.barcode || '').indexOf(q) >= 0;
    }).sort(function (a, b) {
      var ca = a.category || '~', cb = b.category || '~';
      return ca === cb ? String(a.name).localeCompare(String(b.name), 'ar') : String(ca).localeCompare(String(cb), 'ar');
    });
    return list.map(function (p) {
      var st = p.stock || 0;
      var cls = st <= 0 ? 'bad' : st <= 3 ? 'warn' : 'neutral';
      return '<div class="lrow">' +
        '<button class="lr-main" data-act="prod-edit" data-id="' + esc(p.id) + '" style="text-align:right;background:none">' +
        '<b>' + esc(p.name) + (p.archived ? ' <span class="badge neutral">مؤرشف</span>' : '') + '</b>' +
        '<span>' + (p.barcode ? H.ltr(p.barcode) + ' · ' : '') + esc(p.category || 'من غير قسم') + '</span></button>' +
        '<div class="lr-side"><b>' + money(p.price) + '</b></div>' +
        '<span class="badge ' + cls + '">' + P.fmtQty(st) + '</span>' +
        '<button class="icon-btn" data-act="prod-stock" data-id="' + esc(p.id) + '" aria-label="تعديل الرصيد">' + icon('box', 17) + '</button>' +
        '</div>';
    }).join('') || '<div class="empty"><b>مفيش أصناف</b>ابدأ بإضافة صنف جديد</div>';
  }

  window.Views.refreshProducts = function () {
    var l = document.querySelector('.list');
    if (l) l.innerHTML = productRows();
  };

  window.Views.products = function () {
    var S = P.state(), UI = window.UI;
    var low = S.products.filter(function (p) { return (p.stock || 0) <= 0 && !p.archived; }).length;
    var rows = productRows();
    return '<div class="screen">' +
      head('الأصناف', S.products.length + ' صنف' + (low ? ' · ' + low + ' خلص رصيدهم' : ''),
        '<button class="btn primary sm" data-act="prod-new">' + icon('plus', 17) + 'صنف جديد</button>') +
      '<input class="input sm" style="margin-bottom:12px" placeholder="ابحث بالاسم أو الباركود…" value="' + esc(UI.prodQ || '') + '" data-inp="prod-q">' +
      '<div class="list">' + rows + '</div></div>';
  };

  /* ---------------- shift ---------------- */
  window.Views.shift = function () {
    var S = P.state();
    var sh = P.currentShift();
    var closed = S.shifts.filter(function (s) { return s.closedAt; }).slice(-6).reverse();

    var openHtml = sh ? (function () {
      var t = P.shiftTotals(sh.id);
      return '<div class="card" style="padding:16px;margin-bottom:14px">' +
        '<div class="row between" style="margin-bottom:10px">' +
        '<div><h3 style="font-size:16px">وردية رقم ' + sh.no + ' مفتوحة</h3>' +
        '<div class="sub muted" style="font-size:12px">من ' + H.ltr(P.stamp(sh.openedAt)) + ' · ' + esc(sh.cashier || 'من غير اسم') + '</div></div>' +
        '<span class="badge ok">شغالة</span></div>' +
        '<div class="stats">' +
        '<div class="stat"><div class="k">مبيعات</div><div class="v acc">' + money(t.salesTotal) + '</div></div>' +
        '<div class="stat"><div class="k">فواتير</div><div class="v">' + t.salesCount + '</div></div>' +
        '<div class="stat"><div class="k">كاش</div><div class="v">' + money(t.cashSales) + '</div></div>' +
        '<div class="stat"><div class="k">فيزا</div><div class="v">' + money(t.cardSales) + '</div></div>' +
        '<div class="stat"><div class="k">مرتجعات</div><div class="v bad">' + H.neg(t.returnsTotal) + '</div></div>' +
        '<div class="stat"><div class="k">النقدية المتوقعة</div><div class="v ok">' + money(t.expectedCash) + '</div></div>' +
        '</div>' +
        '<div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap">' +
        '<button class="btn primary grow" data-act="shift-close-open">' + icon('check', 18) + 'تقفيل الوردية</button>' +
        '<button class="btn" data-act="shift-report">' + icon('printer', 17) + 'تقرير</button>' +
        '</div></div>';
    })() : '<div class="card" style="padding:16px;margin-bottom:14px">' +
      '<h3 style="font-size:16px;margin-bottom:4px">مفيش وردية مفتوحة</h3>' +
      '<p class="note" style="margin-bottom:14px">افتح وردية واكتب النقدية اللي في الدرج الأول، عشان التقفيل يطلع مضبوط.</p>' +
      '<label class="field"><span>اسم الكاشير</span>' +
      '<input class="input" id="open-cashier" value="' + esc(S.settings.cashier || '') + '" placeholder="الاسم"></label>' +
      '<label class="field"><span>النقدية في الدرج أول الوردية (ج.م)</span>' +
      '<input class="input num" id="open-float" inputmode="decimal" value="0.00"></label>' +
      '<button class="btn primary block lg" data-act="shift-open">' + icon('clock', 19) + 'افتح الوردية</button>' +
      '</div>';

    var closedRows = closed.map(function (s) {
      var t = s.totals || P.shiftTotals(s.id);
      var d = s.diff || 0;
      return '<button class="lrow" data-act="shift-view" data-id="' + esc(s.id) + '">' +
        '<div class="lr-main"><b>وردية رقم ' + s.no + '</b><span>' + esc(P.stamp(s.openedAt)) + ' → ' + esc(P.stamp(s.closedAt)) + '</span></div>' +
        '<div class="lr-side"><b>' + money(t.salesTotal) + '</b>' +
        '<span class="badge ' + (d === 0 ? 'ok' : d > 0 ? 'warn' : 'bad') + '">' + (d === 0 ? 'مضبوط' : H.signed(d)) + '</span></div></button>';
    }).join('') || '<div class="empty">لسه مفيش ورديات مقفولة</div>';

    return '<div class="screen">' + head('الوردية', 'كل بيع بيتسجل على وردية، والتقفيل بيقارن الدرج بالحساب') +
      openHtml +
      '<div class="section"><h3>ورديات مقفولة</h3><div class="list">' + closedRows + '</div></div>' +
      '</div>';
  };

  /* ---------------- reports ---------------- */
  window.Views.reports = function () {
    var UI = window.UI;
    var day = UI.reportDay || P.dayKey();
    var t = P.dayTotals(day);
    var prods = Object.keys(t.byProduct).map(function (k) { return t.byProduct[k]; })
      .sort(function (a, b) { return b.amount - a.amount; }).slice(0, 12);
    var prodRows = prods.map(function (p) {
      return '<tr><td>' + esc(p.name) + '</td><td class="num">' + P.fmtQty(p.qty) + '</td><td class="num">' + money(p.amount) + '</td></tr>';
    }).join('') || '<tr><td colspan="3" class="muted" style="text-align:center">مفيش مبيعات في اليوم ده</td></tr>';
    var shifts = P.state().shifts.filter(function (s) { return P.dayKey(s.openedAt) === day; });
    var shiftRows = shifts.map(function (s) {
      var tt = s.totals || P.shiftTotals(s.id);
      return '<tr><td>#' + s.no + '</td><td>' + esc(s.cashier || '-') + '</td><td class="num">' + tt.salesCount + '</td>' +
        '<td class="num">' + money(tt.salesTotal) + '</td><td class="num">' + money(tt.expectedCash) + '</td>' +
        '<td class="num">' + (s.closedAt ? money(s.counted) : 'مفتوحة') + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="muted" style="text-align:center">مفيش ورديات</td></tr>';

    return '<div class="screen">' +
      head('التقارير', 'اليوم اللي تختاره، بالأرقام اللي في الدرج',
        '<button class="btn sm" data-act="report-print">' + icon('printer', 17) + 'طباعة</button>' +
        '<button class="btn sm" data-act="report-csv">' + icon('download', 17) + 'CSV</button>') +
      '<div class="row" style="margin-bottom:14px;gap:8px;flex-wrap:wrap">' +
      '<button class="chip' + (day === P.dayKey() ? ' on' : '') + '" data-act="report-day" data-day="' + P.dayKey() + '">النهاردة</button>' +
      '<button class="chip' + (day === P.dayKey(Date.now() - 864e5) ? ' on' : '') + '" data-act="report-day" data-day="' + P.dayKey(Date.now() - 864e5) + '">امبارح</button>' +
      '<input type="date" class="input sm" style="width:auto" value="' + day + '" data-inp="report-date">' +
      '</div>' +
      '<div class="stats" style="margin-bottom:14px">' +
      '<div class="stat"><div class="k">إجمالي المبيعات</div><div class="v acc">' + money(t.salesTotal) + '</div></div>' +
      '<div class="stat"><div class="k">عدد الفواتير</div><div class="v">' + t.salesCount + '</div></div>' +
      '<div class="stat"><div class="k">متوسط الفاتورة</div><div class="v">' + money(t.salesCount ? Math.round(t.salesTotal / t.salesCount) : 0) + '</div></div>' +
      '<div class="stat"><div class="k">الخصومات</div><div class="v warn">' + money(t.discounts) + '</div></div>' +
      '<div class="stat"><div class="k">ض.ق.م (مضمنة)</div><div class="v">' + money(t.tax) + '</div></div>' +
      '<div class="stat"><div class="k">الصافي قبل الضريبة</div><div class="v">' + money(t.netSales) + '</div></div>' +
      '<div class="stat"><div class="k">كاش</div><div class="v ok">' + money(t.cash) + '</div></div>' +
      '<div class="stat"><div class="k">فيزا</div><div class="v">' + money(t.card) + '</div></div>' +
      '<div class="stat"><div class="k">مرتجعات</div><div class="v bad">' + H.neg(t.returnsTotal) + '</div></div>' +
      '<div class="stat"><div class="k">قطع مبيعة</div><div class="v">' + P.fmtQty(t.items) + '</div></div>' +
      '</div>' +
      '<div class="section"><h3>أفضل الأصناف</h3><div class="tbl-wrap"><table class="tbl">' +
      '<thead><tr><th>الصنف</th><th class="num">الكمية</th><th class="num">القيمة</th></tr></thead>' +
      '<tbody>' + prodRows + '</tbody></table></div></div>' +
      '<div class="section"><h3>الورديات</h3><div class="tbl-wrap"><table class="tbl">' +
      '<thead><tr><th>وردية</th><th>كاشير</th><th class="num">فواتير</th><th class="num">مبيعات</th><th class="num">متوقع</th><th class="num">فعلي</th></tr></thead>' +
      '<tbody>' + shiftRows + '</tbody></table></div></div>' +
      '</div>';
  };

  /* ---------------- settings ---------------- */
  window.Views.settings = function () {
    var S = P.state(), UI = window.UI;
    var s = S.settings;
    var bytes = 0;
    try { bytes = (localStorage.getItem(P._storeKey) || '').length; } catch (e) {}
    var kb = Math.round(bytes / 1024);
    return '<div class="screen">' + head('الإعدادات', 'بيانات المحل، الكود، والنسخ الاحتياطي') +
      '<div class="section"><h3>بيانات المحل (بتظهر على الفاتورة)</h3><div class="card" style="padding:16px">' +
      '<label class="field"><span>اسم المحل</span><input class="input" id="set-shop" value="' + esc(s.shop) + '"></label>' +
      '<div class="row" style="gap:10px"><label class="field grow"><span>التليفون</span><input class="input" id="set-phone" value="' + esc(s.phone) + '"></label>' +
      '<label class="field grow"><span>الرقم الضريبي (اختياري)</span><input class="input" id="set-vat" value="' + esc(s.vatNo) + '"></label></div>' +
      '<label class="field"><span>العنوان</span><input class="input" id="set-address" value="' + esc(s.address) + '"></label>' +
      '<div class="row" style="gap:10px"><label class="field grow"><span>اسم الكاشير</span><input class="input" id="set-cashier" value="' + esc(s.cashier) + '"></label>' +
      '<label class="field" style="width:130px"><span>نسبة الضريبة %</span><input class="input num" id="set-tax" inputmode="decimal" value="' + (s.taxRate || 0) + '"></label></div>' +
      '<label class="field"><span>كلمة آخر الفاتورة</span><input class="input" id="set-footer" value="' + esc(s.footer) + '"></label>' +
      '<button class="btn primary block" data-act="set-save">حفظ البيانات</button>' +
      '</div></div>' +
      '<div class="section"><h3>القفل</h3><div class="card" style="padding:16px">' +
      '<p class="note" style="margin-bottom:12px">الكود بيتحفظ مشفّر على الجهاز ده، والبيانات نفسها مشفّرة بيه. مفيش حد يفتحها من غير الكود.</p>' +
      '<label class="field"><span>القفل التلقائي بعد كام دقيقة</span>' +
      '<select class="input" id="set-lock">' + [0, 5, 10, 15, 30, 60].map(function (m) {
        return '<option value="' + m + '"' + ((s.lockMinutes || 0) === m ? ' selected' : '') + '>' + (m ? m + ' دقيقة' : 'مقفولش لوحده') + '</option>';
      }).join('') + '</select></label>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      '<button class="btn" data-act="pin-change">' + icon('lock', 17) + 'تغيير الكود</button>' +
      '<button class="btn" data-act="lock-now">قفل دلوقتي</button>' +
      '</div></div></div>' +
      '<div class="section"><h3>كود الاسترجاع</h3><div class="card" style="padding:16px">' +
      '<p class="note" style="margin-bottom:12px">الورقة اللي فيها الـ١٢ كلمة هي الطريق التاني للمحل لو الكود اتنسي. تقدر تشوفها أو تطبعها هنا طول ما فاكر الكود.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      '<button class="btn" data-act="rec-show">' + icon('lock', 17) + 'اوريني الكود</button>' +
      '</div></div></div>' +
      '<div class="section"><h3>النسخ الاحتياطي</h3><div class="card" style="padding:16px">' +
      '<p class="note" style="margin-bottom:12px">البيانات على الجهاز ده بس. نزّل نسخة كل فترة، وخليها في مكان آمن — النسخة مشفّرة بنفس الكود.</p>' +
      '<div class="kv"><span>حجم البيانات</span><b>' + kb + ' كيلوبايت</b></div>' +
      '<div class="kv"><span>عدد الفواتير</span><b>' + S.sales.length + '</b></div>' +
      '<div class="kv"><span>عدد المرتجعات</span><b>' + S.returns.length + '</b></div>' +
      '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">' +
      '<button class="btn" data-act="backup">' + icon('download', 17) + 'نزّل نسخة</button>' +
      '<button class="btn" data-act="restore">' + icon('upload', 17) + 'استرجع نسخة</button>' +
      '</div>' +
      '<p class="note" style="margin:10px 0 0">الاسترجاع بيمسح اللي على الجهاز ده ويحط مكانه اللي في الملف — نزّل نسخة الأول لو فيه حاجة.</p>' +
      '<input type="file" id="restore-file" accept=".json,.pos,application/json" hidden>' +
      '<button class="btn danger block" style="margin-top:14px" data-act="wipe">مسح كل البيانات من الجهاز</button>' +
      '</div></div>' +
      '<p class="note" style="text-align:center;margin-top:18px">كاشير TANTAWE · بياناتك على جهازك، مفيش سيرفر</p>' +
      '</div>';
  };
})();
