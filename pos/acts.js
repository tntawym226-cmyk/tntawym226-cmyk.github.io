/* TANTAWE POS — items, invoices, returns, shift close, reports, settings. */
(function () {
  'use strict';
  var P = window.POS, H = window.H, esc = H.esc, money = H.money, icon = H.icon;
  var A = {};
  function $(s, r) { return (r || document).querySelector(s); }
  function toast(m, k) { window.App.toast(m, k); }
  function sheet(h) { window.App.sheet(h); }
  function closeSheet() { window.App.closeSheet(); }
  function render(k) { window.App.render(k); }
  function shell() { window.App.renderShell(); }
  function S() { return P.state(); }

  /* ================= items ================= */
  function productSheet(p) {
    p = p || { name: '', barcode: '', price: 0, cost: 0, stock: 0, unit: 'قطعة', category: '', taxable: true };
    sheet(window.App.sheetHtml(p.id ? 'تعديل صنف' : 'صنف جديد',
      '<label class="field"><span>الاسم</span><input class="input" id="p-name" value="' + esc(p.name) + '"></label>' +
      '<div class="row" style="gap:10px">' +
      '<label class="field grow"><span>السعر (ج.م)</span><input class="input num" id="p-price" inputmode="decimal" value="' + money(p.price) + '"></label>' +
      '<label class="field grow"><span>التكلفة (اختياري)</span><input class="input num" id="p-cost" inputmode="decimal" value="' + money(p.cost || 0) + '"></label>' +
      '</div>' +
      '<div class="row" style="gap:10px">' +
      '<label class="field grow"><span>الرصيد</span><input class="input num" id="p-stock" inputmode="decimal" value="' + P.fmtQty(p.stock || 0) + '"></label>' +
      '<label class="field grow"><span>الوحدة</span><input class="input" id="p-unit" value="' + esc(p.unit || 'قطعة') + '"></label>' +
      '</div>' +
      '<label class="field"><span>الباركود</span><input class="input num" id="p-barcode" inputmode="numeric" value="' + esc(p.barcode || '') + '" placeholder="امسح الباركود هنا"></label>' +
      '<label class="field"><span>القسم</span><input class="input" id="p-cat" list="cat-list" value="' + esc(p.category || '') + '" placeholder="بقالة، مشروبات…">' +
      '<datalist id="cat-list">' + Array.from(new Set(S().products.map(function (x) { return x.category; }).filter(Boolean)))
        .map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></label>' +
      '<label class="row" style="gap:8px;margin-top:6px"><input type="checkbox" id="p-tax" ' + (p.taxable !== false ? 'checked' : '') + ' style="width:18px;height:18px">' +
      '<span style="font-size:13px;color:var(--ink-soft)">عليه ضريبة قيمة مضافة</span></label>' +
      '<input type="hidden" id="p-id" value="' + esc(p.id || '') + '">',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="prod-save">حفظ</button>'));
    setTimeout(function () { var e = $('#p-name'); if (e && !p.id) e.focus(); }, 50);
  }

  A['prod-new'] = function () { productSheet(null); };
  A['prod-edit'] = function (el) { productSheet(P.findProduct(el.getAttribute('data-id'))); };
  A['prod-save'] = function () {
    var name = ($('#p-name').value || '').trim();
    var price = P.toP($('#p-price').value);
    var cost = P.toP($('#p-cost').value) || 0;
    var stock = P.toP($('#p-stock').value);
    var id = $('#p-id').value;
    if (!name) { toast('اكتب اسم الصنف', 'bad'); return; }
    if (price === null || price < 0) { toast('السعر مش صح', 'bad'); return; }
    var barcode = ($('#p-barcode').value || '').trim();
    if (barcode) {
      var dup = S().products.filter(function (x) { return x.barcode === barcode && x.id !== id; })[0];
      if (dup) { toast('الباركود ده مستخدم في: ' + dup.name, 'bad'); return; }
    }
    P.saveProduct({
      id: id || undefined, name: name, price: price, cost: cost,
      stock: stock === null ? 0 : stock / 100,
      unit: ($('#p-unit').value || 'قطعة').trim(),
      barcode: barcode, category: ($('#p-cat').value || '').trim(),
      taxable: $('#p-tax').checked
    });
    closeSheet();
    render();
    toast('اتحفظ');
  };
  A['prod-stock'] = function (el) {
    var p = P.findProduct(el.getAttribute('data-id'));
    if (!p) return;
    sheet(window.App.sheetHtml(esc(p.name),
      '<div class="kv"><span>الرصيد الحالي</span><b>' + P.fmtQty(p.stock || 0) + '</b></div>' +
      '<label class="field" style="margin-top:14px"><span>الرصيد الجديد</span>' +
      '<input class="input num" id="s-new" inputmode="decimal" value="' + P.fmtQty(p.stock || 0) + '"></label>' +
      '<div class="quick"><button data-act="stock-add" data-id="' + esc(p.id) + '" data-n="1">+1</button>' +
      '<button data-act="stock-add" data-id="' + esc(p.id) + '" data-n="5">+5</button>' +
      '<button data-act="stock-add" data-id="' + esc(p.id) + '" data-n="10">+10</button>' +
      '<button data-act="stock-add" data-id="' + esc(p.id) + '" data-n="24">+24</button></div>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="stock-save" data-id="' + esc(p.id) + '">حفظ</button>'));
  };
  A['stock-add'] = function (el) {
    var p = P.findProduct(el.getAttribute('data-id'));
    var n = +el.getAttribute('data-n');
    if (!p) return;
    var inp = $('#s-new');
    inp.value = P.fmtQty((P.toP(inp.value) || 0) / 100 + n);
  };
  A['stock-save'] = function (el) {
    var p = P.findProduct(el.getAttribute('data-id'));
    var v = P.toP($('#s-new').value);
    if (!p || v === null) { toast('الرقم مش صح', 'bad'); return; }
    p.stock = v / 100;
    P.save();
    closeSheet();
    render();
    toast('الرصيد اتعدّل');
  };

  /* ================= invoices ================= */
  A['sales-mode'] = function (el) { window.UI.salesMode = el.getAttribute('data-mode'); render(); };

  function saleSheet(sale) {
    var ret = sale.refunded || 0;
    var rows = sale.lines.map(function (l, i) {
      var back = P.productReturnedQty(sale, i);
      return '<tr><td>' + esc(l.name) + (back ? ' <span class="badge bad">مرتجع ' + back + '</span>' : '') +
        '</td><td class="num">' + l.qty + '</td><td class="num">' + money(l.final) + '</td></tr>';
    }).join('');
    sheet(window.App.sheetHtml('فاتورة رقم ' + sale.no,
      '<div class="kv"><span>التاريخ</span><b>' + H.ltr(P.stamp(sale.ts)) + '</b></div>' +
      '<div class="kv"><span>الدفع</span><b>' + H.payLabel(sale) + '</b></div>' +
      (sale.change ? '<div class="kv"><span>الباقي</span><b>' + money(sale.change) + '</b></div>' : '') +
      '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><tbody>' + rows + '</tbody></table></div>' +
      '<div class="kv" style="margin-top:10px"><span>الخصم</span><b>' + money(sale.discounts || 0) + '</b></div>' +
      '<div class="kv"><span>الضريبة (مضمنة)</span><b>' + money(sale.tax) + '</b></div>' +
      '<div class="kv big"><span>الإجمالي</span><b>' + money(sale.total) + '</b></div>' +
      (ret ? '<div class="kv"><span>اترد منها</span><b style="color:var(--bad)">' + H.neg(ret) + '</b></div>' : ''),
      '<button class="btn" data-act="print-sale-80" data-no="' + sale.no + '">' + icon('printer', 16) + '٨٠ مم</button>' +
      '<button class="btn" data-act="print-sale-a4" data-no="' + sale.no + '">A4</button>' +
      '<button class="btn primary" data-act="ret-start" data-no="' + sale.no + '">' + icon('ret', 16) + 'إرجاع</button>'));
  }
  A['sale-open'] = function (el) {
    var s = P.findSale(el.getAttribute('data-no'));
    if (s) saleSheet(s);
  };

  A['print-sale-80'] = function (el) {
    var s = P.findSale(el.getAttribute('data-no'));
    if (s) window.Print.run('receipt', window.Print.sale80(s));
  };
  A['print-sale-a4'] = function (el) {
    var s = P.findSale(el.getAttribute('data-no'));
    if (s) window.Print.run('a4', window.Print.invoiceA4(s));
  };

  /* ================= returns ================= */
  var retState = null;

  A['ret-start'] = function (el) {
    var sale = P.findSale(el.getAttribute('data-no'));
    if (!sale) return;
    retState = { sale: sale, method: sale.payCard > 0 && !sale.payCash ? 'card' : 'cash' };
    var rows = sale.lines.map(function (l, i) {
      var left = l.qty - P.productReturnedQty(sale, i);
      return '<div class="lrow" style="padding:8px 0">' +
        '<div class="lr-main"><b>' + esc(l.name) + '</b><span>' + money(l.price) + ' · متبقي ' + left + '</span></div>' +
        '<input class="input sm num" style="width:74px;text-align:center" inputmode="numeric" value="0" ' +
        'data-inp="ret-q" data-i="' + i + '" ' + (left <= 0 ? 'disabled' : '') + '></div>';
    }).join('');
    sheet(window.App.sheetHtml('إرجاع من فاتورة رقم ' + sale.no,
      '<div class="row between" style="margin-bottom:8px"><span class="note">اكتب الكمية المرتجعة من كل صنف</span>' +
      '<button class="chip" data-act="ret-all">رجّع الكل</button></div>' +
      rows +
      '<div class="section" style="margin-top:12px"><h3>طريقة الاسترداد</h3>' +
      '<div class="seg" id="ret-method">' +
      '<button data-act="ret-method" data-m="cash" class="' + (retState.method === 'cash' ? 'on' : '') + '">كاش</button>' +
      '<button data-act="ret-method" data-m="card" class="' + (retState.method === 'card' ? 'on' : '') + '">فيزا</button>' +
      '</div></div>' +
      '<label class="field" style="margin-top:12px"><span>السبب (اختياري)</span>' +
      '<input class="input" id="ret-reason" placeholder="عيب، مقاس، العميل غيّر رأيه…"></label>' +
      '<div class="kv big"><span>إجمالي المسترد</span><b id="ret-total">0.00</b></div>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="ret-confirm">تأكيد الإرجاع</button>'));
  };

  function retQtys() {
    return Array.prototype.map.call(document.querySelectorAll('[data-inp="ret-q"]'), function (el) {
      return parseInt(el.value, 10) || 0;
    });
  }
  function retTotal() {
    if (!retState) return 0;
    var rf = P.computeRefund(retState.sale, retQtys(), S().settings.taxRate);
    var el = $('#ret-total');
    if (el) el.textContent = money(rf.total);
    return rf.total;
  }
  A['ret-all'] = function () {
    document.querySelectorAll('[data-inp="ret-q"]').forEach(function (el) {
      var i = +el.getAttribute('data-i');
      el.value = Math.max(0, retState.sale.lines[i].qty - P.productReturnedQty(retState.sale, i));
    });
    retTotal();
  };
  A['ret-method'] = function (el) {
    retState.method = el.getAttribute('data-m');
    Array.prototype.forEach.call(document.querySelectorAll('#ret-method button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-m') === retState.method);
    });
  };
  A['ret-confirm'] = function () {
    if (!retState) return;
    var ret;
    try {
      ret = P.commitReturn({
        saleNo: retState.sale.no, qtys: retQtys(), method: retState.method,
        reason: ($('#ret-reason').value || '').trim()
      });
    } catch (e) {
      toast(e.message === 'nothing' ? 'مفيش كمية محددة' : 'مش قادر أسجل المرتجع', 'bad');
      return;
    }
    closeSheet();
    shell();
    render();
    sheet(window.App.sheetHtml('تم الإرجاع',
      '<div class="done"><div class="tick">' + icon('ret', 28) + '</div>' +
      '<h3>إشعار مرتجع رقم ' + ret.no + '</h3>' +
      '<div class="amt">' + money(ret.total) + ' ج.م</div>' +
      '<p class="soft" style="margin-top:6px">عن فاتورة رقم ' + ret.saleNo + '</p></div>' +
      '<div class="kv" style="margin-top:12px"><span>الطريقة</span><b>' + (ret.method === 'card' ? 'فيزا' : 'كاش') + '</b></div>',
      '<button class="btn" data-act="print-ret-80" data-id="' + ret.id + '">' + icon('printer', 16) + '٨٠ مم</button>' +
      '<button class="btn" data-act="print-ret-a4" data-id="' + ret.id + '">A4</button>' +
      '<button class="btn primary" data-act="sheet-close">تم</button>'));
  };
  A['ret-open'] = function (el) {
    var r = S().returns.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (!r) return;
    sheet(window.App.sheetHtml('مرتجع رقم ' + r.no,
      '<div class="kv"><span>عن فاتورة</span><b>#' + r.saleNo + '</b></div>' +
      '<div class="kv"><span>التاريخ</span><b>' + H.ltr(P.stamp(r.ts)) + '</b></div>' +
      '<div class="kv"><span>الطريقة</span><b>' + (r.method === 'card' ? 'فيزا' : 'كاش') + '</b></div>' +
      '<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><tbody>' +
      r.lines.map(function (l) {
        return '<tr><td>' + esc(l.name) + '</td><td class="num">' + l.qty + '</td><td class="num">' + money(l.amount) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="kv big"><span>المسترد</span><b>' + money(r.total) + '</b></div>' +
      (r.reason ? '<p class="note" style="margin-top:8px">السبب: ' + esc(r.reason) + '</p>' : ''),
      '<button class="btn" data-act="print-ret-80" data-id="' + r.id + '">' + icon('printer', 16) + '٨٠ مم</button>' +
      '<button class="btn" data-act="print-ret-a4" data-id="' + r.id + '">A4</button>' +
      '<button class="btn primary" data-act="sheet-close">تم</button>'));
  };
  A['print-ret-80'] = function (el) {
    var r = S().returns.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (r) window.Print.run('receipt', window.Print.ret80(r));
  };
  A['print-ret-a4'] = function (el) {
    var r = S().returns.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (r) window.Print.run('a4', window.Print.retA4(r));
  };

  /* ================= shift ================= */
  A['shift-open'] = function () {
    var cashier = ($('#open-cashier').value || '').trim();
    var fl = P.toP($('#open-float').value);
    if (fl === null || fl < 0) { toast('النقدية مش صح', 'bad'); return; }
    if (cashier) S().settings.cashier = cashier;
    P.openShift({ cashier: cashier, float: fl });
    P.saveNow();
    shell();
    render();
    toast('الوردية اتفتحت');
  };

  A['shift-close-open'] = function () {
    var sh = P.currentShift();
    if (!sh) return;
    var t = P.shiftTotals(sh.id);
    var dens = [200, 100, 50, 20, 10, 5, 1, 0.5, 0.25];
    var cells = dens.map(function (d) {
      var v = Math.round(d * 100);
      return '<label class="den"><span>' + (d >= 1 ? d : d.toFixed(2)) + '</span>' +
        '<input class="input sm num" inputmode="numeric" placeholder="0" data-inp="den" data-v="' + v + '"></label>';
    }).join('');
    sheet(window.App.sheetHtml('تقفيل وردية رقم ' + sh.no,
      '<div class="kv"><span>النقدية أول الوردية</span><b>' + money(sh.float) + '</b></div>' +
      '<div class="kv"><span>مبيعات كاش</span><b>' + money(t.cashSales) + '</b></div>' +
      '<div class="kv"><span>مرتجعات كاش</span><b>' + H.neg(t.cashRefunds) + '</b></div>' +
      '<div class="kv big"><span>المتوقع في الدرج</span><b>' + money(t.expectedCash) + '</b></div>' +
      '<label class="field" style="margin-top:12px"><span>العد الفعلي (ج.م)</span>' +
      '<input class="input num" id="close-counted" inputmode="decimal" style="height:54px;font-size:22px;font-weight:700;text-align:center" value="' + money(t.expectedCash) + '"></label>' +
      '<div class="change" id="close-diff"><span class="k">الفرق</span><span class="v" id="close-diff-v">0.00</span></div>' +
      '<details class="den-wrap"><summary>عدّ الفئات (لو عايز تعدّ بالورق)</summary>' +
      '<div class="den-grid">' + cells + '</div></details>' +
      '<label class="field" style="margin-top:12px"><span>ملاحظة (لو فيه فرق)</span>' +
      '<input class="input" id="close-note" placeholder="مثال: باقي فكة، خطأ في الباقي…"></label>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="shift-close-confirm">اقفل الوردية</button>'));
    updateCloseDiff();
  };

  function updateCloseDiff() {
    var sh = P.currentShift();
    if (!sh) return;
    var t = P.shiftTotals(sh.id);
    var inp = $('#close-counted');
    if (!inp) return;
    var counted = P.toP(inp.value);
    if (counted === null) return;
    var diff = counted - t.expectedCash;
    var box = $('#close-diff'), v = $('#close-diff-v');
    if (box && v) {
      box.classList.toggle('short', diff !== 0);
      box.querySelector('.k').textContent = diff === 0 ? 'مضبوط' : 'الفرق';
      v.textContent = (diff > 0 ? '+' : '') + money(diff);
    }
  }

  A['shift-close-confirm'] = function () {
    var counted = P.toP($('#close-counted').value);
    if (counted === null) { toast('اكتب العد الفعلي', 'bad'); return; }
    var note = ($('#close-note').value || '').trim();
    var sh = P.closeShift({ counted: counted, note: note });
    P.saveNow();
    closeSheet();
    shell();
    render();
    var d = sh.diff;
    sheet(window.App.sheetHtml('الوردية اتقفلت',
      '<div class="done"><div class="tick" style="background:' + (d === 0 ? 'var(--ok-wash)' : 'var(--warn-wash)') + '">' + icon(d === 0 ? 'check' : 'alert', 28) + '</div>' +
      '<h3>وردية رقم ' + sh.no + '</h3>' +
      '<div class="amt">' + money(sh.counted) + ' ج.م</div>' +
      '<p class="soft" style="margin-top:6px">' + (d === 0 ? 'الدرج مطابق للحساب' : 'الفرق ' + H.signed(d) + ' ج.م') + '</p></div>' +
      '<div class="kv" style="margin-top:12px"><span>المتوقع</span><b>' + money(sh.expected) + '</b></div>' +
      '<div class="kv"><span>العد الفعلي</span><b>' + money(sh.counted) + '</b></div>',
      '<button class="btn" data-act="print-shift-80" data-id="' + sh.id + '">' + icon('printer', 16) + 'تقرير ٨٠ مم</button>' +
      '<button class="btn" data-act="print-shift-a4" data-id="' + sh.id + '">A4</button>' +
      '<button class="btn primary" data-act="sheet-close">تم</button>'));
  };

  A['shift-view'] = function (el) {
    var sh = S().shifts.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (!sh) return;
    var t = sh.totals || P.shiftTotals(sh.id);
    sheet(window.App.sheetHtml('وردية رقم ' + sh.no,
      '<div class="kv"><span>فتح</span><b>' + H.ltr(P.stamp(sh.openedAt)) + '</b></div>' +
      '<div class="kv"><span>قفل</span><b>' + H.ltr(P.stamp(sh.closedAt)) + '</b></div>' +
      '<div class="kv"><span>الكاشير</span><b>' + esc(sh.cashier || '-') + '</b></div>' +
      '<div class="kv"><span>فواتير</span><b>' + t.salesCount + '</b></div>' +
      '<div class="kv"><span>مبيعات</span><b>' + money(t.salesTotal) + '</b></div>' +
      '<div class="kv"><span>كاش</span><b>' + money(t.cashSales) + '</b></div>' +
      '<div class="kv"><span>فيزا</span><b>' + money(t.cardSales) + '</b></div>' +
      '<div class="kv"><span>مرتجعات</span><b>' + H.neg(t.returnsTotal) + '</b></div>' +
      '<div class="kv"><span>متوقع</span><b>' + money(sh.expected) + '</b></div>' +
      '<div class="kv"><span>فعلي</span><b>' + money(sh.counted) + '</b></div>' +
      '<div class="kv big"><span>الفرق</span><b>' + H.signed(sh.diff) + '</b></div>' +
      (sh.note ? '<p class="note" style="margin-top:8px">' + esc(sh.note) + '</p>' : ''),
      '<button class="btn" data-act="print-shift-80" data-id="' + sh.id + '">' + icon('printer', 16) + '٨٠ مم</button>' +
      '<button class="btn" data-act="print-shift-a4" data-id="' + sh.id + '">A4</button>' +
      '<button class="btn primary" data-act="sheet-close">تم</button>'));
  };
  A['shift-report'] = function () {
    var sh = P.currentShift();
    if (!sh) return;
    var t = P.shiftTotals(sh.id);
    sheet(window.App.sheetHtml('وردية رقم ' + sh.no,
      '<div class="kv"><span>فتح</span><b>' + H.ltr(P.stamp(sh.openedAt)) + '</b></div>' +
      '<div class="kv"><span>فواتير</span><b>' + t.salesCount + '</b></div>' +
      '<div class="kv"><span>مبيعات</span><b>' + money(t.salesTotal) + '</b></div>' +
      '<div class="kv"><span>كاش</span><b>' + money(t.cashSales) + '</b></div>' +
      '<div class="kv"><span>فيزا</span><b>' + money(t.cardSales) + '</b></div>' +
      '<div class="kv"><span>مرتجعات</span><b>' + H.neg(t.returnsTotal) + '</b></div>' +
      '<div class="kv big"><span>المتوقع في الدرج</span><b>' + money(t.expectedCash) + '</b></div>',
      '<button class="btn" data-act="print-shift-80" data-id="' + sh.id + '">' + icon('printer', 16) + '٨٠ مم</button>' +
      '<button class="btn" data-act="print-shift-a4" data-id="' + sh.id + '">A4</button>' +
      '<button class="btn primary" data-act="sheet-close">تم</button>'));
  };
  A['print-shift-80'] = function (el) {
    var sh = S().shifts.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (sh) window.Print.run('receipt', window.Print.shift80(sh));
  };
  A['print-shift-a4'] = function (el) {
    var sh = S().shifts.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (sh) window.Print.run('a4', window.Print.shift80(sh));
  };

  /* ================= reports ================= */
  A['report-day'] = function (el) { window.UI.reportDay = el.getAttribute('data-day'); render(); };
  A['report-print'] = function () {
    window.Print.run('a4', window.Print.dayA4(P.dayTotals(window.UI.reportDay)));
  };
  A['report-csv'] = function () {
    var day = window.UI.reportDay;
    var rows = [['رقم الفاتورة', 'الوقت', 'عدد الأصناف', 'الإجمالي', 'الضريبة', 'كاش', 'فيزا', 'الباقي', 'مرتجع']];
    P.salesOfDay(day).forEach(function (s) {
      rows.push([s.no, P.stamp(s.ts), s.lines.length, P.fmt(s.total), P.fmt(s.tax),
        P.fmt(s.payCash), P.fmt(s.payCard), P.fmt(s.change), P.fmt(s.refunded || 0)]);
    });
    var csv = '\ufeff' + rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'pos-' + day + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  };

  /* ================= settings ================= */
  A['set-save'] = function () {
    var s = S().settings;
    s.shop = ($('#set-shop').value || '').trim();
    s.phone = ($('#set-phone').value || '').trim();
    s.vatNo = ($('#set-vat').value || '').trim();
    s.address = ($('#set-address').value || '').trim();
    s.cashier = ($('#set-cashier').value || '').trim();
    s.footer = ($('#set-footer').value || '').trim();
    var tax = parseFloat(($('#set-tax').value || '0').replace(',', '.'));
    s.taxRate = isNaN(tax) ? 0 : Math.max(0, Math.min(100, tax));
    s.lockMinutes = parseInt($('#set-lock').value, 10) || 0;
    P.saveNow();
    shell();
    render();
    toast('اتحفظ');
  };

  A['pin-change'] = function () {
    sheet(window.App.sheetHtml('تغيير الكود',
      '<label class="field"><span>الكود الحالي</span><input class="pin-in" id="pin-old" type="password" inputmode="numeric" maxlength="8"></label>' +
      '<label class="field"><span>الكود الجديد</span><input class="pin-in" id="pin-new" type="password" inputmode="numeric" maxlength="8"></label>' +
      '<label class="field"><span>الكود الجديد تاني</span><input class="pin-in" id="pin-new2" type="password" inputmode="numeric" maxlength="8"></label>' +
      '<p class="note">٦ أرقام على الأقل — الأطول أأمن</p>' +
      '<p class="note">لو نسيت الكود الجديد البيانات مش هتتفتح. اكتبه في مكان تعرفه.</p>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="pin-change-save">حفظ الكود</button>'));
  };
  A['pin-change-save'] = function () {
    var o = ($('#pin-old').value || '').trim(), n = ($('#pin-new').value || '').trim(), n2 = ($('#pin-new2').value || '').trim();
    if (!/^\d{6,8}$/.test(n)) { toast('الكود الجديد ٦ أرقام على الأقل (لحد ٨)', 'bad'); return; }
    if (n !== n2) { toast('الكودين مش زي بعض', 'bad'); return; }
    P.changePin(o, n).then(function () {
      closeSheet();
      toast('الكود اتغير');
    }).catch(function () { toast('الكود الحالي غلط', 'bad'); });
  };

  function wordsSheet(title, words, extra) {
    var grid = '<div class="rc-grid">' + words.map(function (w, i) {
      return '<span><b>' + (i + 1) + '</b>' + esc(w) + '</span>';
    }).join('') + '</div>';
    sheet(window.App.sheetHtml(title,
      (extra || '') + grid +
      '<div class="warnbox" style="margin-top:12px">' + icon('alert', 18) +
      '<div>اكتبهم على ورق. لو الكود اتنسي والورقة ضاعت، مفيش طريقة تانية تفتح بيها المحل.</div></div>',
      '<button class="btn" data-act="rec-print-80">' + icon('printer', 16) + '٨٠ مم</button>' +
      '<button class="btn primary" data-act="rec-print-a4">' + icon('printer', 16) + 'A4</button>'));
  }
  var lastWords = null;
  A['rec-show'] = function () {
    P.revealRecovery().then(function (words) {
      lastWords = words;
      wordsSheet('كود الاسترجاع', words.split(' '), '<p class="note" style="margin-bottom:10px">ده نفس الكود اللي كتبته أول مرة.</p>');
    }).catch(function () { toast('مفيش كود استرجاع على الجهاز ده', 'bad'); });
  };
  A['rec-new'] = function () {
    sheet(window.App.sheetHtml('كود استرجاع جديد',
      '<p class="note" style="margin-bottom:12px">الكود القديم هيتلغي. اكتب كود الدخول عشان نأكد إنك صاحب المحل.</p>' +
      '<label class="field"><span>كود الدخول</span><input class="pin-in" id="rec-pin" type="password" inputmode="numeric" maxlength="8"></label>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="rec-new-go">اعمل كود جديد</button>'));
  };
  A['rec-new-go'] = function () {
    var pin = ($('#rec-pin').value || '').trim();
    P.newRecovery(pin).then(function (words) {
      lastWords = words;
      wordsSheet('كود الاسترجاع الجديد', words.split(' '), '<p class="note" style="margin-bottom:10px">الكود القديم بقى مش شغال. ده الجديد.</p>');
    }).catch(function () { toast('الكود غلط', 'bad'); });
  };
  A['rec-print-80'] = function () {
    if (!lastWords) return;
    var s = P.state().settings;
    var words = lastWords.split(' ');
    var html = '<div class="d-center d-shop">' + esc(s.shop || 'كود الاسترجاع') + '</div>' +
      '<div class="d-center d-meta">كود استرجاع الكاشير</div>' +
      '<div class="d-rule"></div>' +
      '<table class="d-items d-words">' + words.map(function (w, i) {
        return '<tr><td class="d-num">' + (i + 1) + '</td><td class="d-word">' + esc(w) + '</td></tr>';
      }).join('') + '</table>' +
      '<div class="d-rule"></div>' +
      '<div class="d-meta">خليها في مكان آمن، مش على نفس الموبايل. بيها تفتح المحل لو الكود اتنسي.</div>';
    window.Print.run('receipt', html);
  };
  A['rec-print-a4'] = function () {
    if (!lastWords) return;
    var s = P.state().settings;
    var words = lastWords.split(' ');
    var html = '<div class="d-center d-shop">' + esc(s.shop || 'كود الاسترجاع') + '</div>' +
      '<div class="d-center d-meta">كود استرجاع برنامج الكاشير</div>' +
      '<div class="d-rule"></div>' +
      '<table class="d-items d-tbl d-words-2">' + (function () {
        var rows = '';
        for (var r = 0; r < 6; r++) {
          rows += '<tr>' +
            '<td class="d-num">' + (r + 1) + '</td><td class="d-word">' + esc(words[r]) + '</td>' +
            '<td class="d-num">' + (r + 7) + '</td><td class="d-word">' + esc(words[r + 6]) + '</td>' +
            '</tr>';
        }
        return rows;
      })() + '</table>' +
      '<div class="d-rule"></div>' +
      '<div class="d-meta">خليها في مكان آمن ومش على نفس الجهاز. بيها بس تقدر تفتح المحل لو الكود اتنسي.</div>';
    window.Print.run('a4', html);
  };

  A['backup'] = function () {
    var txt = P.exportBackup();
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
    a.download = 'tantawe-pos-' + P.dayKey() + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('النسخة نزلت');
  };
  A['restore'] = function () {
    var f = $('#restore-file');
    if (f) f.click();
  };
  A['wipe'] = function () {
    sheet(window.App.sheetHtml('مسح كل البيانات',
      '<div class="warnbox">' + icon('alert', 18) + '<div>ده بيمسح كل الأصناف والفواتير والورديات من الجهاز ده، ومفيش رجوع. نزّل نسخة الأول لو مش متأكد.</div></div>' +
      '<label class="field" style="margin-top:14px"><span>اكتب كلمة «امسح» عشان تأكد</span><input class="input" id="wipe-word"></label>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn danger" data-act="wipe-go">امسح</button>'));
  };
  A['wipe-go'] = function () {
    if (($('#wipe-word').value || '').trim() !== 'امسح') { toast('اكتب «امسح» زي ما هي', 'bad'); return; }
    P.wipe();
    location.reload();
  };

  document.addEventListener('input', function (e) {
    var el = e.target.closest('[data-inp]');
    if (!el) return;
    var k = el.getAttribute('data-inp');
    if (k === 'ret-q') { retTotal(); return; }
    if (k === 'den') {
      var sum = 0;
      document.querySelectorAll('[data-inp="den"]').forEach(function (x) {
        sum += (+x.getAttribute('data-v')) * (parseInt(x.value, 10) || 0);
      });
      var c = document.getElementById('close-counted');
      if (c) { c.value = money(sum); updateCloseDiff(); }
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id !== 'restore-file') return;
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        P.importBackup(String(r.result));
        toast('النسخة اترجعت، ادخل الكود');
        setTimeout(function () { location.reload(); }, 700);
      } catch (err) {
        toast('الملف ده مش نسخة صحيحة', 'bad');
      }
    };
    r.readAsText(file);
  });

  window.ExtraActions = A;
})();
