/* ============================================================
   عنبر — views2.js
   الشاشات: العلف، التحصينات، التكاليف، البيع، سجل الدورات، الإعدادات، التقرير.
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});
  var C = BR.calc, core = BR.core, U = BR.ui, V = BR.views;
  var esc = core.esc;
  var pageTitle = V.pageTitle, table = V.table;

  var CATS = [
    { k: 'med', t: 'أدوية وتحصينات' },
    { k: 'lab', t: 'عمالة' },
    { k: 'util', t: 'كهرباء وغاز' },
    { k: 'litter', t: 'نقدة ونقل' },
    { k: 'other', t: 'مصاريف أخرى' }
  ];
  function catName(k) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].k === k) return CATS[i].t;
    return 'مصاريف أخرى';
  }

  /* ============ العلف ============ */
  function feed() {
    var cy = core.curCycle();
    if (!cy) return pageTitle('العلف') + U.empty('مفيش دورة مفتوحة', 'ابدأ دورة الأول.', 'ابدأ دورة', '#/cycle/new');
    var r = core.compute(cy);
    var rows = (cy.feeds || []).slice().sort(function (a, b) { return a.date > b.date ? -1 : 1; }).map(function (fd) {
      var kg = C.num(fd.bags) * (C.num(fd.kgPerBag) || 50);
      var cost = kg / 1000 * C.num(fd.pricePerTon);
      return [
        '<span dir="ltr">' + C.fmtDate(fd.date) + '</span>',
        C.phaseName(fd.phase === 'g' ? 'g' : (fd.phase === 'f' ? 'f' : 's')),
        C.fmtInt(C.num(fd.bags)),
        C.fmtInt(kg),
        C.fmtMoney(C.num(fd.pricePerTon)),
        '<b>' + C.fmtMoney(cost) + '</b>',
        '<span class="muted">' + esc(fd.note || '') + '</span>',
        '<span class="row-act">' +
        '<button class="icon-btn" data-act="feed:edit" data-id="' + fd.id + '" aria-label="تعديل">' + U.icon('edit') + '</button>' +
        '<button class="icon-btn icon-btn--bad" data-act="feed:del" data-id="' + fd.id + '" aria-label="مسح">' + U.icon('trash') + '</button>' +
        '</span>'
      ];
    });

    var summary = '<div class="phase-grid">' + ['s', 'g', 'f'].map(function (p) {
      return '<div class="phase phase--' + p + '">' +
        '<span class="phase-n">' + C.phaseName(p) + '</span>' +
        '<b>' + C.fmtInt(r.feed[p]) + ' <i>كجم مستهلك</i></b>' +
        '<span class="phase-r">مشترى ' + C.fmtInt(r.bought[p]) + ' · مخزون ' + C.fmtInt(r.stock[p]) + '</span>' +
        '<span class="phase-r">سعر الكيلو ' + C.fmtNum(r.pricePerKg[p], 2) + '</span>' +
        '<span class="phase-c">' + C.fmtMoney(r.feedCostByPhase[p]) + ' جنيه</span>' +
        '</div>';
    }).join('') + '</div>';

    return pageTitle('العلف', 'الشكاير اللي دخلت العنبر، والمستهلك، والمخزون', '<button class="btn btn--primary" data-act="feed:add">' + U.icon('plus') + 'توريد</button>') +
      summary +
      '<div class="mini-kpis">' +
      '<div><span>مشترى</span><b>' + C.fmtInt(r.boughtKg) + ' كجم</b></div>' +
      '<div><span>مستهلك</span><b>' + C.fmtInt(r.feed.total) + ' كجم</b></div>' +
      '<div><span>مخزون</span><b>' + C.fmtInt(r.stockTotal) + ' كجم</b></div>' +
      '<div><span>علف للطير</span><b>' + C.fmtNum(r.feedPerBird, 2) + ' كجم</b></div>' +
      '<div><span>تكلفة العلف</span><b>' + C.fmtMoney(r.feedCost) + '</b></div>' +
      '<div><span>دفع فعلي</span><b>' + C.fmtMoney(r.boughtCost) + '</b></div>' +
      '</div>' +
      (rows.length ? table(['تاريخ', 'المرحلة', 'شكاير', 'كجم', 'سعر الطن', 'التكلفة', 'ملاحظة', ''], rows)
        : U.empty('مفيش توريد مسجل', 'سجّل الشكاير اللي دخلت عشان تعرف المخزون وتكلفة العلف.', 'سجّل توريد', '#/feed'));
  }

  /* ============ التحصينات ============ */
  function vac() {
    var cy = core.curCycle();
    if (!cy) return pageTitle('التحصينات') + U.empty('مفيش دورة مفتوحة', 'ابدأ دورة الأول.', 'ابدأ دورة', '#/cycle/new');
    var r = core.compute(cy);
    var done = cy.vaccinesDone || {};
    var items = (core.S.std.vaccines || []).map(function (v, i) {
      var key = 'v' + i;
      var state = done[key] ? 'done' : (r.day > v.day + 2 ? 'late' : (r.day >= v.day ? 'due' : 'next'));
      var label = { done: 'تم', late: 'متأخر', due: 'مستحق', next: 'قادم' }[state];
      return '<li class="vac vac--' + state + '">' +
        '<span class="vac-d">يوم ' + v.day + '</span>' +
        '<span class="vac-m"><b>' + esc(v.name) + '</b>' + (v.note ? '<i>' + esc(v.note) + '</i>' : '') + '</span>' +
        '<span class="vac-tag">' + label + (done[key] && typeof done[key] === 'string' ? ' · ' + done[key] : '') + '</span>' +
        '<button class="btn btn--sm ' + (done[key] ? 'btn--ghost' : 'btn--primary') + '" data-act="vac:toggle" data-i="' + i + '">' +
        (done[key] ? 'رجّع' : 'تم') + '</button>' +
        '</li>';
    }).join('');
    return pageTitle('التحصينات', 'البرنامج المتعارف عليه في السوق المصري — عدّله من الإعدادات', '') +
      '<div class="card"><ul class="vac-list">' + items + '</ul>' +
      '<p class="card-note">البرنامج ده مرجع شائع، ومش بديل عن رأي الطبيب البيطري. عدّل الأيام والأسماء من الإعدادات.</p></div>';
  }

  /* ============ التكاليف ============ */
  function cost() {
    var cy = core.curCycle();
    if (!cy) return pageTitle('التكاليف') + U.empty('مفيش دورة مفتوحة', 'ابدأ دورة الأول.', 'ابدأ دورة', '#/cycle/new');
    var r = core.compute(cy);
    var rows = (cy.costs || []).slice().sort(function (a, b) { return a.date > b.date ? -1 : 1; }).map(function (c) {
      return [
        '<span dir="ltr">' + C.fmtDate(c.date) + '</span>',
        catName(c.cat),
        '<b>' + C.fmtMoney(C.num(c.amount)) + '</b>',
        '<span class="muted">' + esc(c.note || '') + '</span>',
        '<span class="row-act">' +
        '<button class="icon-btn" data-act="cost:edit" data-id="' + c.id + '" aria-label="تعديل">' + U.icon('edit') + '</button>' +
        '<button class="icon-btn icon-btn--bad" data-act="cost:del" data-id="' + c.id + '" aria-label="مسح">' + U.icon('trash') + '</button>' +
        '</span>'
      ];
    });

    var breakdown = [
      { label: 'كتاكيت', value: r.chickCost, color: '#C99A2E', text: C.fmtMoney(r.chickCost) },
      { label: 'علف', value: r.feedCost, color: '#4E6B2C', text: C.fmtMoney(r.feedCost) }
    ];
    CATS.forEach(function (c) {
      var v = r.costByCat[c.k] || 0;
      if (v > 0) breakdown.push({ label: c.t, value: v, color: '#B3441A', text: C.fmtMoney(v) });
    });

    return pageTitle('التكاليف', 'كتاكيت وعلف بيتحسبوا لوحدهم، والباقي بتسجله', '<button class="btn btn--primary" data-act="cost:add">' + U.icon('plus') + 'مصروف</button>') +
      '<div class="mini-kpis">' +
      '<div><span>تكلفة كلية</span><b>' + C.fmtMoney(r.totalCost) + '</b></div>' +
      '<div><span>كتاكيت</span><b>' + C.fmtMoney(r.chickCost) + '</b></div>' +
      '<div><span>علف</span><b>' + C.fmtMoney(r.feedCost) + '</b></div>' +
      '<div><span>مصاريف تانية</span><b>' + C.fmtMoney(r.otherCost) + '</b></div>' +
      '<div><span>تكلفة الكيلو</span><b>' + (r.costPerKg === null ? '—' : C.fmtNum(r.costPerKg, 2)) + '</b></div>' +
      '<div><span>تكلفة الطير</span><b>' + (r.chicks ? C.fmtNum(r.totalCost / r.chicks, 2) : '—') + '</b></div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>التوزيع</h2></div>' + U.barChart(breakdown, { dec: 0 }) + '</div>' +
      (rows.length ? table(['تاريخ', 'النوع', 'المبلغ', 'ملاحظة', ''], rows)
        : '<div class="card"><p class="card-note">لسه مفيش مصاريف مسجلة غير الكتاكيت والعلف.</p></div>');
  }

  /* ============ البيع ============ */
  function sales() {
    var cy = core.curCycle();
    if (!cy) return pageTitle('البيع') + U.empty('مفيش دورة مفتوحة', 'ابدأ دورة الأول.', 'ابدأ دورة', '#/cycle/new');
    var r = core.compute(cy);
    var rows = (cy.sales || []).slice().sort(function (a, b) { return a.date > b.date ? -1 : 1; }).map(function (s) {
      var isManure = s.kind === 'manure';
      var amount = isManure ? C.num(s.amount) : C.num(s.totalKg) * C.num(s.price);
      return [
        '<span dir="ltr">' + C.fmtDate(s.date) + '</span>',
        isManure ? 'فرزة' : 'طيور',
        isManure ? '—' : C.fmtInt(C.num(s.birds)),
        isManure ? '—' : C.fmtNum(C.num(s.totalKg), 1),
        isManure ? '—' : C.fmtNum(C.num(s.price), 2),
        '<b>' + C.fmtMoney(amount) + '</b>',
        '<span class="muted">' + esc(s.note || '') + '</span>',
        '<span class="row-act">' +
        '<button class="icon-btn" data-act="sale:edit" data-id="' + s.id + '" aria-label="تعديل">' + U.icon('edit') + '</button>' +
        '<button class="icon-btn icon-btn--bad" data-act="sale:del" data-id="' + s.id + '" aria-label="مسح">' + U.icon('trash') + '</button>' +
        '</span>'
      ];
    });

    var pnl = '<div class="pnl">' +
      '<div class="pnl-row"><span>إيراد الطيور</span><b>' + C.fmtMoney(r.revBirds) + '</b></div>' +
      '<div class="pnl-row"><span>الفرزة</span><b>' + C.fmtMoney(r.manure) + '</b></div>' +
      '<div class="pnl-row pnl-row--tot"><span>الإيراد الكلي</span><b>' + C.fmtMoney(r.revenue) + '</b></div>' +
      '<div class="pnl-row"><span>التكلفة الكلية</span><b>' + C.fmtMoney(r.totalCost) + '</b></div>' +
      '<div class="pnl-row pnl-row--tot ' + (r.profit >= 0 ? 'pos' : 'neg') + '"><span>الصافي</span><b>' + C.fmtMoney(r.profit) + '</b></div>' +
      '</div>';

    return pageTitle('البيع', 'سجّل كل بيعة لوحدها، والفرزة لوحدها', '<button class="btn btn--primary" data-act="sale:add">' + U.icon('plus') + 'بيعة</button>') +
      '<div class="mini-kpis">' +
      '<div><span>مباع</span><b>' + C.fmtInt(r.soldBirds) + ' طير</b></div>' +
      '<div><span>وزن مباع</span><b>' + C.fmtInt(r.soldKg) + ' كجم</b></div>' +
      '<div><span>متوسط وزن البيع</span><b>' + (r.saleAvgWeight === null ? '—' : C.fmtNum(r.saleAvgWeight, 3)) + '</b></div>' +
      '<div><span>حي لسه</span><b>' + C.fmtInt(r.liveBirds) + '</b></div>' +
      '<div><span>ربح الطير</span><b>' + (r.profitPerBird === null ? '—' : C.fmtMoney(r.profitPerBird)) + '</b></div>' +
      '<div><span>الهامش</span><b>' + (r.margin === null ? '—' : C.fmtNum(r.margin, 1) + '%') + '</b></div>' +
      '</div>' +
      '<div class="grid2"><div class="card"><div class="card-h"><h2>الحساب</h2></div>' + pnl + '</div>' +
      '<div class="card"><div class="card-h"><h2>الفرزة</h2></div>' +
      '<div class="pnl">' +
      '<div class="pnl-row"><span>مرات مسجلة</span><b>' + C.fmtInt((cy.sales || []).filter(function (x) { return x.kind === 'manure'; }).length) + '</b></div>' +
      '<div class="pnl-row pnl-row--tot"><span>إجمالي الفرزة</span><b>' + C.fmtMoney(r.manure) + '</b></div>' +
      '</div>' +
      '<p class="card-note">السماد اللي بيتباع آخر الدورة. سجله عشان يدخل في الإيراد.</p>' +
      '<button class="btn btn--ghost" data-act="manure:add">' + U.icon('plus') + 'أضف فرزة</button></div></div>' +
      (rows.length ? table(['تاريخ', 'النوع', 'طيور', 'كجم', 'سعر الكيلو', 'المبلغ', 'ملاحظة', ''], rows)
        : U.empty('مفيش بيع مسجل', 'لما تبيع أول دفعة، سجلها هنا عشان الأرقام تبقى حقيقية.', 'سجّل بيعة', '#/sales'));
  }

  /* ============ السجل ============ */
  function history() {
    var list = core.cycles();
    if (!list.length) return pageTitle('السجل') + U.empty('مفيش دورات', 'أول دورة تبدأها هتتسجل هنا.', 'ابدأ دورة', '#/cycle/new');
    var rows = list.slice().sort(function (a, b) { return a.start > b.start ? -1 : 1; }).map(function (cy) {
      var r = C.computeCycle(cy, core.S.std, C.todayISO());
      var isCur = cy.id === core.S.cur;
      return [
        '<b>' + esc(cy.name) + '</b>' + (isCur ? ' <span class="pill pill--sm">الحالية</span>' : '') + (cy.closed ? '' : ' <span class="pill pill--sm pill--open">مفتوحة</span>'),
        '<span dir="ltr">' + C.fmtDate(cy.start) + '</span>',
        '<span dir="ltr">' + r.day + (cy.closed ? '' : '*') + '</span>',        C.fmtInt(r.chicks),
        C.fmtNum(r.mortPct, 2) + '%',
        C.fmtNum(r.avgWeight, 3),
        r.fcr === null ? '—' : C.fmtNum(r.fcr, 3),
        r.eef === null ? '—' : C.fmtNum(r.eef, 0),
        r.costPerKg === null ? '—' : C.fmtNum(r.costPerKg, 2),
        '<b class="' + (r.profit >= 0 ? 'pos' : 'neg') + '">' + C.fmtMoney(r.profit) + '</b>',
        '<span class="row-act">' +
        (isCur ? '' : '<button class="icon-btn" data-act="cycle:set" data-id="' + cy.id + '" aria-label="افتح">' + U.icon('back') + '</button>') +
        '<a class="icon-btn" href="#/report/' + cy.id + '" aria-label="تقرير">' + U.icon('print') + '</a>' +
        (cy.closed ? '<button class="icon-btn" data-act="cycle:reopen" data-id="' + cy.id + '" aria-label="أعد الفتح">' + U.icon('unlock') + '</button>'
                   : '<button class="icon-btn" data-act="cycle:close" data-id="' + cy.id + '" aria-label="اقفل الدورة">' + U.icon('lock') + '</button>') +
        '<button class="icon-btn icon-btn--bad" data-act="cycle:del" data-id="' + cy.id + '" aria-label="مسح">' + U.icon('trash') + '</button>' +
        '</span>'
      ];
    });

    var closed = list.filter(function (c) { return c.closed; }).map(function (cy) {
      return C.computeCycle(cy, core.S.std, C.todayISO());
    });
    var cmp = '';
    if (closed.length > 1) {
      var byFcr = closed.slice().sort(function (a, b) { return a.day - b.day; }).map(function (r) {
        return { label: r.day + 'ي', value: r.fcr || 0, text: C.fmtNum(r.fcr, 3), color: '#4E6B2C' };
      });
      var byEef = closed.map(function (r) {
        return { label: r.day + 'ي', value: r.eef || 0, text: C.fmtNum(r.eef, 0), color: '#B3441A' };
      });
      cmp = '<div class="grid2"><div class="card"><div class="card-h"><h2>التحويل في الدورات المقفولة</h2></div>' +
        U.barChart(byFcr, { dec: 3 }) + '<p class="card-note">أقل = أحسن.</p></div>' +
        '<div class="card"><div class="card-h"><h2>الكفاءة الأوروبي</h2></div>' + U.barChart(byEef, { dec: 0 }) +
        '<p class="card-note">أعلى = أحسن.</p></div></div>';
    }

    return pageTitle('السجل', 'كل دورة جنب اللي قبلها بنفس المقاييس', '<a class="btn btn--primary" href="#/cycle/new">' + U.icon('plus') + 'دورة جديدة</a>') +
      table(['الدورة', 'البداية', 'اليوم', 'كتاكيت', 'نفوق', 'وزن', 'FCR', 'EEF', 'تكلفة/كجم', 'الصافي', ''], rows) +
      '<p class="card-note">* اليوم بيتحرك لحد ما تقفل الدورة.</p>' + cmp;
  }

  /* ============ الإعدادات ============ */
  function licStatusText() {
    var L = BR.lic.last() || {};
    if (L.mode === 'licensed') return 'مفعّل';
    if (L.mode === 'readonly') return 'وضع القراءة — التجربة خلصت';
    return 'تجربة — فاضل ' + ((L.trial && L.trial.left) || 0) + ' يوم من ' + BR.lic.TRIAL_DAYS;
  }

  function settings() {
    var S = core.S;
    var licDev = (BR.lic.last() || {}).deviceKey || '';
    var std = S.std;
    var curveRows = (std.curve || []).map(function (row) {
      return '<tr><td data-l="يوم">' + row.d + '</td>' +
        '<td data-l="الوزن (جم)"><input class="input input--mini" type="number" step="1" name="cw_' + row.d + '" value="' + row.w + '"></td>' +
        '<td data-l="علف اليوم (جم)"><input class="input input--mini" type="number" step="1" name="cf_' + row.d + '" value="' + row.f + '"></td>' +
        '<td data-l="تراكمي (جم)"><input class="input input--mini" type="number" step="1" name="cc_' + row.d + '" value="' + row.c + '"></td></tr>';
    }).join('');

    var vacRows = (std.vaccines || []).map(function (v, i) {
      return '<tr><td data-l="يوم"><input class="input input--mini" type="number" min="1" max="60" name="vd_' + i + '" value="' + v.day + '"></td>' +
        '<td data-l="الاسم"><input class="input input--mini" type="text" name="vn_' + i + '" value="' + esc(v.name) + '"></td>' +
        '<td data-l="ملاحظة"><input class="input input--mini" type="text" name="vt_' + i + '" value="' + esc(v.note || '') + '"></td>' +
        '<td data-l=""><button class="icon-btn icon-btn--bad" type="button" data-act="set:vacdel" data-i="' + i + '">' + U.icon('trash') + '</button></td></tr>';
    }).join('');

    var mt = (std.mortTarget || []).map(function (m, i) {
      return '<label class="field field--half"><span class="field-l">يوم ' + m.d + '</span>' +
        '<input class="input" type="number" step="0.1" min="0" name="mt_' + i + '" value="' + m.p + '"></label>';
    }).join('');

    return pageTitle('الإعدادات', 'المعايير والأسعار والكود والنسخ الاحتياطي', '') +
      '<form class="card" data-form="farm">' +
      '<div class="card-h"><h2>المزرعة</h2></div>' +
      U.row(U.field({ label: 'اسم المزرعة أو العنبر', name: 'fname', value: S.farm.name, placeholder: 'عنبر ١' }) +
        U.field({ label: 'صاحب المزرعة', name: 'fowner', value: S.farm.owner })) +
      U.row(U.field({ label: 'تليفون', name: 'fphone', value: S.farm.phone, inputmode: 'tel' }) +
        U.field({ label: 'المكان', name: 'fplace', value: S.farm.place })) +
      '<button class="btn btn--primary" type="submit">حفظ البيانات</button>' +
      '</form>' +

      '<form class="card" data-form="std">' +
      '<div class="card-h"><h2>المعايير والأسعار</h2><span class="pill">قابلة للتعديل</span></div>' +
      '<p class="card-note">الأرقام دي بتتحط أول مرة من متوسط السوق المصري، وبعد كده انت اللي بتظبطها على مزرعتك.</p>' +
      U.row(U.field({ label: 'سعر الكتكوت', name: 'chickPrice', type: 'number', step: '0.25', value: std.chickPrice, hint: 'جنيه' }) +
        U.field({ label: 'سعر بيع الكيلو', name: 'salePrice', type: 'number', step: '0.5', value: std.salePrice, hint: 'جنيه قائم' })) +
      U.row(U.field({ label: 'أيام الدورة للبيع', name: 'saleAge', type: 'number', step: '1', value: std.saleAge, hint: 'يوم' }) +
        U.field({ label: 'الوزن المستهدف للبيع', name: 'saleWeight', type: 'number', step: '0.05', value: std.saleWeight, hint: 'كجم' })) +
      U.row(U.field({ label: 'آخر يوم بادي', name: 'phaseS', type: 'number', step: '1', value: std.phaseEnd.starter }) +
        U.field({ label: 'آخر يوم نامي', name: 'phaseG', type: 'number', step: '1', value: std.phaseEnd.grower })) +
      U.row(U.field({ label: 'سعر طن البادي', name: 'fpS', type: 'number', step: '50', value: std.feedPrices.s }) +
        U.field({ label: 'سعر طن النامي', name: 'fpG', type: 'number', step: '50', value: std.feedPrices.g })) +
      U.row(U.field({ label: 'سعر طن الناهي', name: 'fpF', type: 'number', step: '50', value: std.feedPrices.f }) +
        U.field({ label: 'حد النفوق اليومي', name: 'mortWarn', type: 'number', step: '0.01', value: std.dailyMortWarn, hint: '%' })) +
      U.row(U.field({ label: 'تنبيه المخزون قبل كام يوم', name: 'feedWarn', type: 'number', step: '1', value: std.feedWarnDays })) +
      '<h3 class="sub-h">أهداف النفوق التراكمي (%)</h3>' +
      U.row(mt) +
      '<h3 class="sub-h">معايير الكفاءة الأوروبي</h3>' +
      U.row(U.field({ label: 'ممتاز من', name: 'eefGood', type: 'number', step: '5', value: std.eefBands.good }) +
        U.field({ label: 'جيد من', name: 'eefOk', type: 'number', step: '5', value: std.eefBands.ok }) +
        U.field({ label: 'مقبول من', name: 'eefFair', type: 'number', step: '5', value: std.eefBands.fair })) +
      '<button class="btn btn--primary" type="submit">حفظ المعايير</button>' +
      '</form>' +

      '<details class="card">' +
      '<summary class="card-h"><h2>منحنى المعيار يوم بيوم</h2>' + U.icon('chev') + '</summary>' +
      '<p class="card-note">أهداف Ross 308 وCobb 500 المنشورة. عدّلها لو الشركة اللي بتشتري منها ليها جدول تاني.</p>' +
      '<form data-form="curve">' + table(['يوم', 'الوزن (جم)', 'علف اليوم (جم)', 'تراكمي (جم)'], []) +
      '<div class="tw"><table class="tbl"><thead><tr><th>يوم</th><th>الوزن (جم)</th><th>علف اليوم (جم)</th><th>تراكمي (جم)</th></tr></thead><tbody>' + curveRows + '</tbody></table></div>' +
      '<button class="btn btn--primary" type="submit">حفظ المنحنى</button>' +
      '<button class="btn btn--ghost" type="button" data-act="set:curveReset">استعادة المنحنى الأصلي</button>' +
      '</form></details>' +

      '<details class="card">' +
      '<summary class="card-h"><h2>برنامج التحصينات</h2>' + U.icon('chev') + '</summary>' +
      '<form data-form="vacc">' +
      '<div class="tw"><table class="tbl"><thead><tr><th>يوم</th><th>الاسم</th><th>ملاحظة</th><th></th></tr></thead><tbody>' + vacRows + '</tbody></table></div>' +
      '<button class="btn btn--ghost" type="button" data-act="set:vacadd">' + U.icon('plus') + 'أضف سطر</button>' +
      '<button class="btn btn--primary" type="submit">حفظ البرنامج</button>' +
      '</form></details>' +

      '<div class="card">' +
      '<div class="card-h"><h2>الترخيص</h2><span class="pill">' + licStatusText() + '</span></div>' +
      '<div class="lic-row"><span>حالة البرنامج</span><b>' + licStatusText() + '</b></div>' +
      (licDev ? '<div class="lic-row"><span>كود الجهاز</span><b dir="ltr" class="lic-key">' + esc(BR.lic.fmtCode(licDev)) + '</b></div>' : '') +
      '<div class="lic-row"><span>السعر</span><b>' + esc(BR.lic.priceLine()) + '</b></div>' +
      '<div class="btn-row">' +
      '<button class="btn btn--primary" data-act="lic:enter">' + U.icon('lock') + 'تفعيل بكود</button>' +
      (licDev ? '<button class="btn btn--ghost" data-act="lic:copy" data-key="' + esc(BR.lic.fmtCode(licDev)) + '">' + U.icon('down') + 'انسخ كود الجهاز</button>' : '') +
      '</div>' +
      '<p class="card-note">التفعيل بيشتغل من غير إنترنت، والكود مربوط بالجهاز ده. لو التجربة خلصت، البرنامج بيمشي بوضع القراءة — بياناتك بتفضل كاملة وبتتطبع وبتتصدّر، بس مش هتقدر تسجل جديد.</p>' +
      '</div>' +

      '<div class="card">' +
      '<div class="card-h"><h2>الكود والنسخ الاحتياطي</h2></div>' +
      '<div class="btn-row">' +
      '<button class="btn btn--ghost" data-act="set:recovery">' + (core.hasRecovery() ? 'كود استرجاع جديد' : 'اعمل كود استرجاع') + '</button>' +
      '<button class="btn btn--ghost" data-act="set:code">تغيير الكود</button>' +
      '<button class="btn btn--ghost" data-act="set:lock">اقفل البرنامج</button>' +
      '<button class="btn btn--ghost" data-act="set:export">' + U.icon('down') + 'نسخة احتياطية</button>' +
      '<button class="btn btn--ghost" data-act="set:import">' + U.icon('up') + 'استرجاع نسخة</button>' +
      '</div>' +
      '<p class="card-note">كود الاسترجاع مفتاح دائم، وبيظهر مرة واحدة وقت أول تشغيل. متحفظوش في صورة ولا تبعته لحد؛ ولو حسيت إن حد شافه، اعمل «كود استرجاع جديد» من هنا — القديم بيقف على طول. لو ضاع هو والكود، مفيش طريقة تفتح البيانات.</p>' +
      '<p class="card-note">النسخة الاحتياطية ملف على جهازك. من غيرها، مسح بيانات المتصفح بيمسح كل حاجة.</p>' +
      '</div>' +

      '<div class="card card--soft">' +
      '<div class="card-h"><h2>عن البرنامج</h2></div>' +
      '<p class="card-note">عنبر — إدارة دورة تسمين. النسخة ١٫٠. يشتغل من غير إنترنت، وكل بياناتك على الجهاز ده.</p>' +
      '<p class="card-note">المعايير: أهداف النمو والعلف لسلالات التسمين الشائعة، ونسب النفوق المعتادة، وبرنامج تحصينات شائع في السوق المصري. كلها قابلة للتعديل فوق.</p>' +
      '<div class="btn-row">' +
      '<button class="btn btn--ghost" data-act="set:demo">حمّل دورة تجريبية</button>' +
      '<button class="btn btn--danger" data-act="set:wipe">امسح كل البيانات</button>' +
      '</div></div>';
  }

  /* ============ التقرير ============ */
  function report(cycleId) {
    var cy = cycleId ? core.cycleById(cycleId) : core.curCycle();
    if (!cy) return '<p>مفيش دورة.</p>';
    var r = C.computeCycle(cy, core.S.std, C.todayISO());
    var S = core.S;
    var costRows = [['كتاكيت', C.fmtMoney(r.chickCost)], ['علف', C.fmtMoney(r.feedCost)]];
    CATS.forEach(function (c) { if (r.costByCat[c.k]) costRows.push([c.t, C.fmtMoney(r.costByCat[c.k])]); });

    var daily = (cy.daily || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (e) {
      var d = C.dayNo(cy.start, e.date), f = e.feed || {};
      return '<tr><td>' + d + '</td><td>' + C.fmtDate(e.date) + '</td><td>' + C.fmtInt(C.num(e.dead) + C.num(e.cull)) + '</td>' +
        '<td>' + C.fmtInt(C.num(f.s)) + '</td><td>' + C.fmtInt(C.num(f.g)) + '</td><td>' + C.fmtInt(C.num(f.f)) + '</td>' +
        '<td>' + C.fmtInt(C.num(e.water)) + '</td></tr>';
    }).join('');

    return '<div class="report" id="report">' +
      '<div class="rep-head"><div><b class="rep-farm">' + esc(S.farm.name || 'عنبر') + '</b>' +
      '<span>' + esc(S.farm.owner || '') + (S.farm.place ? ' — ' + esc(S.farm.place) : '') + '</span></div>' +
      '<div class="rep-meta"><b>' + esc(cy.name) + '</b><span>بدأت ' + C.fmtDate(cy.start) + ' · يوم ' + r.day + '</span></div></div>' +
      '<table class="rep-kv"><tbody>' +
      '<tr><td>عدد الكتاكيت</td><td>' + C.fmtInt(r.chicks) + '</td><td>الطيور الحية</td><td>' + C.fmtInt(r.liveBirds) + '</td></tr>' +      '<tr><td>النافق الكلي</td><td>' + C.fmtInt(r.deadTotal) + ' طير · ' + C.fmtNum(r.mortPct, 2) + '%</td><td>المسموح</td><td>' + C.fmtNum(r.mortTarget, 2) + '%</td></tr>' +
      '<tr><td>متوسط الوزن</td><td>' + C.fmtNum(r.avgWeight, 3) + ' كجم</td><td>المعيار</td><td>' + C.fmtNum(r.stdWeight, 3) + ' كجم</td></tr>' +
      '<tr><td>علف مستهلك</td><td>' + C.fmtInt(r.feed.total) + ' كجم</td><td>علف للطير</td><td>' + C.fmtNum(r.feedPerBird, 2) + ' كجم</td></tr>' +
      '<tr><td>التحويل FCR</td><td>' + (r.fcr === null ? '—' : C.fmtNum(r.fcr, 3)) + '</td><td>الكفاءة الأوروبي</td><td>' + (r.eef === null ? '—' : C.fmtNum(r.eef, 0)) + '</td></tr>' +
      '</tbody></table>' +
      '<div class="rep-cols">' +
      '<table class="rep-kv"><thead><tr><th colspan="2">التكاليف</th></tr></thead><tbody>' +
      costRows.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('') +
      '<tr class="rep-tot"><td>الإجمالي</td><td>' + C.fmtMoney(r.totalCost) + '</td></tr></tbody></table>' +
      '<table class="rep-kv"><thead><tr><th colspan="2">الإيراد</th></tr></thead><tbody>' +
      '<tr><td>طيور مباعة</td><td>' + C.fmtInt(r.soldBirds) + '</td></tr>' +
      '<tr><td>وزن مباع</td><td>' + C.fmtInt(r.soldKg) + ' كجم</td></tr>' +
      '<tr><td>إيراد الطيور</td><td>' + C.fmtMoney(r.revBirds) + '</td></tr>' +
      '<tr><td>الفرزة</td><td>' + C.fmtMoney(r.manure) + '</td></tr>' +
      '<tr class="rep-tot"><td>الإجمالي</td><td>' + C.fmtMoney(r.revenue) + '</td></tr></tbody></table>' +
      '</div>' +
      '<div class="rep-sum"><span>تكلفة الكيلو <b>' + (r.costPerKg === null ? '—' : C.fmtNum(r.costPerKg, 2)) + '</b></span>' +
      '<span>ربح الطير <b>' + (r.profitPerBird === null ? '—' : C.fmtMoney(r.profitPerBird)) + '</b></span>' +
      '<span>الهامش <b>' + (r.margin === null ? '—' : C.fmtNum(r.margin, 1) + '%') + '</b></span>' +
      '<span class="' + (r.profit >= 0 ? 'pos' : 'neg') + '">الصافي <b>' + C.fmtMoney(r.profit) + '</b></span></div>' +
      (daily ? '<h3 class="rep-h">اليوميات</h3><table class="rep-tbl"><thead><tr><th>يوم</th><th>تاريخ</th><th>نافق</th><th>بادي</th><th>نامي</th><th>ناهي</th><th>مياه</th></tr></thead><tbody>' + daily + '</tbody></table>' : '') +
      '<p class="rep-foot">' + esc(S.farm.name || '') + ' · تقرير دورة · طُبع ' + C.fmtDate(C.todayISO()) + '</p>' +
      '</div>';
  }

  BR.views2 = {
    feed: feed, vac: vac, cost: cost, sales: sales, history: history,
    settings: settings, report: report, CATS: CATS, catName: catName
  };
})(typeof window !== 'undefined' ? window : globalThis);
