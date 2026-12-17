/* ============================================================
   عنبر — views.js
   الشاشات: النظرة العامة، اليوميات، الأوزان.
   كل دالة بترجع HTML، والأحداث بتتلقى بالـ data-act في app.js.
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});
  var C = BR.calc, core = BR.core, U = BR.ui;
  var esc = core.esc;

  function pageTitle(t, sub, right) {
    return '<div class="page-head"><div><h1 class="page-t">' + esc(t) + '</h1>' +
      (sub ? '<p class="page-s">' + esc(sub) + '</p>' : '') + '</div>' +
      (right ? '<div class="page-r">' + right + '</div>' : '') + '</div>';
  }

  function table(cols, rows, cls) {
    if (!rows.length) return '';
    return '<div class="tw"><table class="tbl ' + (cls || '') + '"><thead><tr>' +
      cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr>' + r.map(function (cell, i) {
          return '<td data-l="' + esc(cols[i]) + '">' + cell + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  function todayEntry(cy) {
    var t = C.todayISO();
    return (cy.daily || []).filter(function (e) { return e.date === t; })[0] || null;
  }

  /* ============ النظرة العامة ============ */
  function home() {
    var cy = core.curCycle();
    if (!cy) {
      return pageTitle('عنبر', 'إدارة دورة تسمية') +
        U.empty('مفيش دورة مفتوحة', 'ابدأ دورة جديدة بتاريخ استلام الكتاكيت وعددهم، وبعد كده سجّل كل يوم في أقل من دقيقة.',
          'ابدأ دورة جديدة', '#/cycle/new');
    }
    var r = core.compute(cy);
    var t = C.todayISO();
    var hasToday = !!todayEntry(cy);

    var wTone = r.wVsStd === null ? 'plain' : (r.wVsStd < -7 ? 'bad' : (r.wVsStd < -2 ? 'warn' : 'good'));
    var fTone = r.fcrVsStd === null ? 'plain' : (r.fcrVsStd > 10 ? 'bad' : (r.fcrVsStd > 4 ? 'warn' : 'good'));
    var mTone = r.mortVsTarget > 1 ? 'bad' : (r.mortVsTarget > 0 ? 'warn' : 'good');
    var eefTone = r.eef === null ? 'plain' : (r.eef >= core.S.std.eefBands.good ? 'good' : (r.eef >= core.S.std.eefBands.ok ? 'warn' : 'bad'));

    var kpis =
      U.kpi({ label: 'طيور حية', value: C.fmtInt(r.liveBirds), sub: 'من ' + C.fmtInt(r.chicks) + ' كتكوت' }) +
      U.kpi({ label: 'نفوق تراكمي', value: C.fmtNum(r.mortPct, 2) + '%', sub: 'المسموح ' + C.fmtNum(r.mortTarget, 2) + '%', tone: mTone }) +
      U.kpi({ label: 'متوسط الوزن', value: C.fmtNum(r.avgWeight, 3) + ' كجم', sub: r.weightSource === 'weigh' ? 'آخر وزنة يوم ' + r.lastWeighDay : 'تقدير من المعيار', tone: wTone }) +
      U.kpi({ label: 'التحويل FCR', value: r.fcr === null ? '—' : C.fmtNum(r.fcr, 3), sub: r.fcr === null ? (r.feedComplete ? '' : 'بيانات العلف ناقصة') : (r.stdFcr ? 'المعيار ' + C.fmtNum(r.stdFcr, 3) : ''), tone: fTone }) +
      U.kpi({ label: 'الكفاءة الأوروبي', value: r.eef === null ? '—' : C.fmtNum(r.eef, 0), sub: r.eef === null ? (r.feedComplete ? 'EEF' : 'بيانات العلف ناقصة') : 'EEF', tone: eefTone }) +
      U.kpi({ label: 'تكلفة الكيلو', value: r.costPerKg === null ? '—' : C.fmtNum(r.costPerKg, 2), sub: 'جنيه للكيلو المنتج' });

    /* في وضع القراءة منعرضش تنبيهات بتطلب تسجيل جديد */
    var al = BR.lic.canWrite() ? r.alerts : r.alerts.filter(function (a) { return a.k !== 'noEntry'; });
    var alerts = '<div class="alerts">' + al.slice(0, 4).map(U.alertCard).join('') +
      (al.length > 4 ? '<details class="alerts-more"><summary>و' + (al.length - 4) + ' تنبيه تاني</summary>' + al.slice(4).map(U.alertCard).join('') + '</details>' : '') +
      '</div>';
    if (!al.length) {
      alerts = '<div class="alerts"><div class="alert alert--ok"><span class="alert-ic">' + U.icon('check') + '</span><span class="alert-tx"><b>مفيش تنبيهات</b><i>الأرقام ماشية في المعيار.</i></span></div></div>';
    }

    /* رسم النمو: الوزن الفعلي مقابل المعيار */
    var wPts = (cy.weights || []).filter(function (w) {
      var d = C.dayNo(cy.start, w.date);
      return d >= 1 && d <= r.day && C.num(w.birds) > 0 && C.num(w.totalKg) > 0;
    }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (w) {
      return { x: C.dayNo(cy.start, w.date), y: C.num(w.totalKg) / C.num(w.birds) };
    });
    var stdPts = [];
    for (var d = 1; d <= Math.max(r.day, 1); d += Math.max(1, Math.round(r.day / 30))) {
      stdPts.push({ x: d, y: C.stdRow(core.S.std, d).w / 1000 });
    }
    stdPts.push({ x: r.day, y: C.stdRow(core.S.std, r.day).w / 1000 });
    var growth = U.lineChart({
      label: 'الوزن مقابل المعيار',
      series: [
        { name: 'المعيار', color: '#8C9B7A', points: stdPts, dots: false },
        { name: 'وزنك', color: '#B3441A', points: wPts, fill: false }
      ],
      xMin: 1, xMax: Math.max(r.day, core.S.std.saleAge), dec: 1, height: 200
    });

    /* رسم النفوق */
    var mortPts = r.series.map(function (s) { return { x: s.d, y: s.mortPct }; });
    var tgtPts = [];
    for (var d2 = 1; d2 <= r.day; d2 += Math.max(1, Math.round(r.day / 20))) {
      tgtPts.push({ x: d2, y: C.mortTarget(core.S.std, d2) });
    }
    tgtPts.push({ x: r.day, y: C.mortTarget(core.S.std, r.day) });
    var mort = U.lineChart({
      label: 'النفوق التراكمي',
      series: [
        { name: 'المسموح', color: '#8C9B7A', points: tgtPts, dots: false },
        { name: 'نفوقك %', color: '#A32015', points: mortPts }
      ],
      xMin: 1, xMax: Math.max(r.day, 1), dec: 1, height: 180
    });

    var feedBars = U.barChart([
      { label: 'بادي', value: r.feed.s, color: '#C99A2E', text: C.fmtInt(r.feed.s) + ' كجم' },
      { label: 'نامي', value: r.feed.g, color: '#4E6B2C', text: C.fmtInt(r.feed.g) + ' كجم' },
      { label: 'ناهي', value: r.feed.f, color: '#B3441A', text: C.fmtInt(r.feed.f) + ' كجم' }
    ]);

    var proj = '';
    if (r.proj) {
      proj = '<div class="card card--proj">' +
        '<div class="card-h"><h2>لو بعت في يوم ' + r.proj.day + '</h2><span class="pill">توقع</span></div>' +
        '<div class="proj-grid">' +
        '<div><span>فاضل</span><b>' + C.fmtInt(r.proj.daysLeft) + ' يوم</b></div>' +
        '<div><span>وزن متوقع</span><b>' + C.fmtNum(r.proj.weight, 3) + ' كجم</b></div>' +
        '<div><span>علف إضافي</span><b>' + C.fmtInt(r.proj.addFeedKg) + ' كجم</b></div>' +
        '<div><span>تكلفة إضافية</span><b>' + C.fmtMoney(r.proj.addFeedCost) + '</b></div>' +
        '<div><span>إيراد متوقع</span><b>' + C.fmtMoney(r.proj.revenue) + '</b></div>' +
        '<div class="' + (r.proj.profit >= 0 ? 'pos' : 'neg') + '"><span>مكسب متوقع</span><b>' + C.fmtMoney(r.proj.profit) + '</b></div>' +
        '</div>' +
        '<p class="card-note">التوقع مبني على معيار النمو وعلى نسبة أدائك في آخر وزنة، مش وعد.</p>' +
        '</div>';
    }

    var last = (cy.daily || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).pop();
    var lastTxt = last ? ('آخر إدخال: يوم ' + C.dayNo(cy.start, last.date) + ' · ' + C.fmtInt(C.num(last.dead) + C.num(last.cull)) + ' نافق · ' + C.fmtInt(C.num(last.feed && last.feed.s) + C.num(last.feed && last.feed.g) + C.num(last.feed && last.feed.f)) + ' كجم علف') : 'مفيش إدخالات لسه';

    var headAct = cy.closed
      ? '<button class="btn btn--ghost btn--sm" data-act="cycle:reopen" data-id="' + cy.id + '">' + U.icon('unlock') + 'أعد فتح الدورة</button>'
      : '<button class="btn btn--ghost btn--sm" data-act="cycle:close">' + U.icon('lock') + 'اقفل الدورة</button>';

    /* لو عنده أكتر من دورة (أكتر من عنبر)، التبديل بينهم من غير ما يدخل السجل */
    var all = core.cycles();
    var switcher = all.length > 1 ? '<div class="cycle-switch" role="tablist" aria-label="الدورات">' +
      all.slice().sort(function (a, b) { return a.start > b.start ? -1 : 1; }).map(function (c) {
        return '<button role="tab" aria-selected="' + (c.id === cy.id) + '" class="chip' + (c.id === cy.id ? ' on' : '') + '" data-act="cycle:set" data-id="' + c.id + '">' +
          esc(c.name) + (c.closed ? ' · مقفولة' : '') + '</button>';
      }).join('') + '</div>' : '';

    return pageTitle(cy.name + (cy.house ? ' · ' + cy.house : ''),
      (cy.closed ? 'مقفولة على يوم ' + r.day + ' · بدأت ' : 'يوم ' + r.day + ' من ' + (cy.targetDays || 35) + ' · بدأت ') + C.fmtDate(cy.start),
      headAct) +
      switcher +
      (!BR.lic.canWrite()
        ? '<div class="quick quick--closed"><span class="quick-note">وضع القراءة: البيانات كلها موجودة وبتتطبع وبتتصدّر، والتسجيل الجديد مقفول لحد ما تفعّل البرنامج.</span>' +
          '<button class="btn btn--primary" data-act="lic:enter">عندي كود تفعيل</button></div>'
        : cy.closed
        ? '<div class="quick quick--closed"><span class="quick-note">الدورة مقفولة، والأرقام مثبتة على يوم ' + r.day + '. لو رجعت تسجل، افتحها تاني.</span></div>'
        : '<div class="quick">' +
          '<button class="btn btn--primary btn--lg" data-act="daily:quick">' + U.icon('plus') + (hasToday ? 'عدّل إدخال النهارده' : 'سجّل النهارده') + '</button>' +
          '<span class="quick-note">' + esc(lastTxt) + '</span>' +
          '</div>') +
      '<div class="kpis">' + kpis + '</div>' +
      alerts +
      '<div class="grid2">' +
      '<div class="card"><div class="card-h"><h2>النمو</h2><a class="lnk" href="#/weights">الأوزان</a></div>' + growth + '</div>' +
      '<div class="card"><div class="card-h"><h2>النفوق</h2><a class="lnk" href="#/log">اليوميات</a></div>' + mort + '</div>' +
      '</div>' +
      '<div class="grid2">' +
      '<div class="card"><div class="card-h"><h2>العلف المستهلك</h2><a class="lnk" href="#/feed">توريد العلف</a></div>' + feedBars +
      '<div class="stock">' + ['s', 'g', 'f'].map(function (p) {
        var st = r.stock[p];
        return '<div class="stock-i"><span>' + C.phaseName(p) + '</span><b class="' + (st < 0 ? 'neg' : '') + '">' + C.fmtInt(st) + ' كجم</b></div>';
      }).join('') + '</div>' +
      '<p class="card-note">المخزون = المشترى ناقص المستهلك. السالب معناه إنك بتستهلك أكتر من اللي سجلته.</p></div>' +
      proj +
      '</div>';
  }

  /* ============ اليوميات ============ */
  function log() {
    var cy = core.curCycle();
    if (!cy) return pageTitle('اليوميات') + U.empty('مفيش دورة مفتوحة', 'ابدأ دورة الأول.', 'ابدأ دورة', '#/cycle/new');
    var r = core.compute(cy);
    var rows = (cy.daily || []).slice().sort(function (a, b) { return a.date > b.date ? -1 : 1; }).map(function (e) {
      var d = C.dayNo(cy.start, e.date);
      var f = e.feed || {};
      var ft = C.num(f.s) + C.num(f.g) + C.num(f.f);
      return [
        '<b>' + d + '</b>',
        '<span dir="ltr">' + C.fmtDate(e.date) + '</span>',
        C.fmtInt(C.num(e.dead) + C.num(e.cull)),
        C.num(f.s) ? C.fmtInt(C.num(f.s)) : '—',
        C.num(f.g) ? C.fmtInt(C.num(f.g)) : '—',
        C.num(f.f) ? C.fmtInt(C.num(f.f)) : '—',
        ft ? C.fmtInt(ft) : '—',
        C.num(e.water) ? C.fmtInt(C.num(e.water)) : '—',
        C.num(e.temp) ? C.fmtNum(C.num(e.temp), 1) : '—',
        '<span class="muted">' + esc(e.note || '') + '</span>',
        '<span class="row-act">' +
        '<button class="icon-btn" data-act="daily:edit" data-id="' + e.id + '" aria-label="تعديل">' + U.icon('edit') + '</button>' +
        '<button class="icon-btn icon-btn--bad" data-act="daily:del" data-id="' + e.id + '" aria-label="مسح">' + U.icon('trash') + '</button>' +
        '</span>'
      ];
    });

    var totals = '<div class="mini-kpis">' +
      '<div><span>أيام مسجلة</span><b>' + C.fmtInt(r.entries) + '</b></div>' +
      '<div><span>نافق كلي</span><b>' + C.fmtInt(r.deadTotal) + '</b></div>' +
      '<div><span>علف كلي</span><b>' + C.fmtInt(r.feed.total) + ' كجم</b></div>' +
      '<div><span>مياه</span><b>' + C.fmtInt(r.water) + ' لتر</b></div>' +
      '</div>';

    /* على الموبايل الجدول بيتحول لكروت طويلة (١٠ سطور لليوم)، فبنعرض سطرين مختصرين
       لكل يوم، والتفاصيل الكاملة تفضل على الشاشة الكبيرة. */
    var compact = (cy.daily || []).slice().sort(function (a, b) { return a.date > b.date ? -1 : 1; }).map(function (e) {
      var d = C.dayNo(cy.start, e.date), f = e.feed || {};
      var ft = C.num(f.s) + C.num(f.g) + C.num(f.f), dd = C.num(e.dead) + C.num(e.cull);
      var bits = [];
      if (ft) bits.push(C.fmtInt(ft) + ' كجم علف');
      if (dd) bits.push(C.fmtInt(dd) + ' نافق');
      if (C.num(e.water)) bits.push(C.fmtInt(C.num(e.water)) + ' لتر مياه');
      if (C.num(e.temp)) bits.push('\u200e' + C.fmtNum(C.num(e.temp), 1) + '°');
      return '<div class="day-row">' +
        '<div class="day-top"><b>يوم ' + d + '</b><span class="day-date" dir="ltr">' + C.fmtDate(e.date) + '</span></div>' +
        '<div class="day-bits">' + (bits.length ? esc(bits.join(' · ')) : '<span class="muted">مفيش أرقام</span>') + '</div>' +
        (e.note ? '<div class="day-note">' + esc(e.note) + '</div>' : '') +
        '<div class="day-act">' +
        '<button class="icon-btn" data-act="daily:edit" data-id="' + e.id + '" aria-label="تعديل">' + U.icon('edit') + '</button>' +
        '<button class="icon-btn icon-btn--bad" data-act="daily:del" data-id="' + e.id + '" aria-label="مسح">' + U.icon('trash') + '</button>' +
        '</div></div>';
    }).join('');

    return pageTitle('اليوميات', 'كل يوم سطر: نافق وعلف ومياه وحرارة', '<button class="btn btn--primary" data-act="daily:add">' + U.icon('plus') + 'إدخال</button>') +
      totals +
      (rows.length
        ? '<div class="log-t">' + table(['يوم', 'تاريخ', 'نافق', 'بادي', 'نامي', 'ناهي', 'علف كلي', 'مياه', 'حرارة', 'ملاحظات', ''], rows) + '</div>' +
          '<div class="log-m">' + compact + '</div>'
        : U.empty('مفيش إدخالات', 'أول إدخال هو نافق اليوم الأول وعلفه.', 'سجّل النهارده', '#/'));
  }

  /* ============ الأوزان ============ */
  function weights() {
    var cy = core.curCycle();
    if (!cy) return pageTitle('الأوزان') + U.empty('مفيش دورة مفتوحة', 'ابدأ دورة الأول.', 'ابدأ دورة', '#/cycle/new');
    var r = core.compute(cy);
    var rows = (cy.weights || []).slice().sort(function (a, b) { return a.date > b.date ? -1 : 1; }).map(function (w) {
      var d = C.dayNo(cy.start, w.date);
      var avg = C.num(w.birds) > 0 ? C.num(w.totalKg) / C.num(w.birds) : 0;
      var std = C.stdRow(core.S.std, d).w / 1000;
      var diff = std > 0 ? (avg / std - 1) * 100 : 0;
      return [
        '<b>' + d + '</b>',
        '<span dir="ltr">' + C.fmtDate(w.date) + '</span>',
        C.fmtInt(C.num(w.birds)),
        C.fmtNum(C.num(w.totalKg), 2),
        '<b>' + C.fmtNum(avg, 3) + '</b>',
        C.fmtNum(std, 3),
        '<span class="' + (diff < -7 ? 'neg' : (diff < -2 ? 'warn-t' : 'pos')) + '">' + (diff >= 0 ? '+' : '') + C.fmtNum(diff, 1) + '%</span>',
        '<span class="row-act">' +
        '<button class="icon-btn" data-act="w:edit" data-id="' + w.id + '" aria-label="تعديل">' + U.icon('edit') + '</button>' +
        '<button class="icon-btn icon-btn--bad" data-act="w:del" data-id="' + w.id + '" aria-label="مسح">' + U.icon('trash') + '</button>' +
        '</span>'
      ];
    });

    var chartPts = (cy.weights || []).filter(function (w) { return C.num(w.birds) > 0; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; })
      .map(function (w) { return { x: C.dayNo(cy.start, w.date), y: C.num(w.totalKg) / C.num(w.birds) }; });
    var stdPts = [];
    for (var d = 1; d <= Math.max(r.day, 1); d += 1) stdPts.push({ x: d, y: C.stdRow(core.S.std, d).w / 1000 });
    var chart = U.lineChart({
      label: 'الوزن', series: [
        { name: 'المعيار', color: '#8C9B7A', points: stdPts, dots: false },
        { name: 'وزنك', color: '#B3441A', points: chartPts }
      ], xMin: 1, xMax: Math.max(r.day, 1), dec: 1, height: 220
    });

    var wSorted = (cy.weights || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var nextW = wSorted.length ? C.addDays(wSorted[wSorted.length - 1].date, 7) : C.addDays(cy.start, 6);
    var nextDay = C.dayNo(cy.start, nextW);
    var targetDays = cy.targetDays || core.S.std.saleAge || 35;
    var nextTxt = nextDay > targetDays
      ? 'الوزنة اللي بعدها بعد نهاية الدورة (يوم ' + targetDays + ') — مفيش وزنة جاية.'
      : 'الوزنة الجاية: ' + C.fmtDate(nextW) + ' (يوم ' + nextDay + ').';
    return pageTitle('الأوزان', 'وزنة كل أسبوع: ٥٠ طير من أماكن مختلفة في العنبر', '<button class="btn btn--primary" data-act="w:add">' + U.icon('plus') + 'وزنة</button>') +
      '<div class="card">' + chart + '<p class="card-note">' + nextTxt + '</p></div>' +
      (rows.length ? table(['يوم', 'تاريخ', 'عدد', 'وزن كلي', 'متوسط', 'المعيار', 'الفرق', ''], rows)
        : U.empty('مفيش وزنات', 'أول وزنة يوم ٧. وزن ٥٠ طير واكتب الوزن الكلي.', 'سجّل وزنة', '#/'));
  }

  BR.views = { home: home, log: log, weights: weights, pageTitle: pageTitle, table: table, todayEntry: todayEntry };
})(typeof window !== 'undefined' ? window : globalThis);
