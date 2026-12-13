/* ============================================================
   نبض — views-admin.js
   الفلوس · التقارير · الإعدادات
   ============================================================ */
window.VIEWS = window.VIEWS || {};
(function () {
  'use strict';
  var C = window.NABD, UI = window.UI, esc = UI.esc, icon = UI.icon;
  var H = VIEWS._helpers;
  var empty = H.empty, patientOf = H.patientOf;

  /* ============================================================
     money
     ============================================================ */
  VIEWS.money = function () {
    var tab = App.ui.mtab || 'collect';
    var h = '';

    h += '<div class="page-head"><div><h1>الفلوس</h1><p>التحصيل والإيصالات والمتأخرات</p></div>' +
      '<div class="page-act"><div class="seg">' +
      '<button type="button" data-act="mtab" data-tab="collect" class="' + (tab === 'collect' ? 'on' : '') + '">تحصيل</button>' +
      '<button type="button" data-act="mtab" data-tab="receipts" class="' + (tab === 'receipts' ? 'on' : '') + '">إيصالات</button>' +
      '<button type="button" data-act="mtab" data-tab="arrears" class="' + (tab === 'arrears' ? 'on' : '') + '">متأخرات</button>' +
      '</div></div></div>';

    if (tab === 'collect') h += moneyCollect();
    else if (tab === 'receipts') h += moneyReceipts();
    else h += moneyArrears();
    return h;
  };

  function moneyCollect() {
    var term = (App.ui.mterm || '').trim();
    var sel = App.ui.mpatient ? patientOf(App.ui.mpatient) : null;
    var h = '';

    if (sel) {
      var acc = C.patientAccount(App.S, sel.id);
      var due = acc.rows.filter(function (r) { return r.dueP > 0; });
      h += '<div class="card"><div class="card-h">' +
        UI.avatar(sel.name, 'sm') +
        '<h2>' + esc(sel.name) + '</h2>' +
        '<span class="sub">' + esc([sel.code, sel.phone].filter(Boolean).join(' · ')) + '</span>' +
        '<div class="sp"><button class="btn sm ghost" type="button" data-act="mclear">تغيير المريض</button></div></div>' +
        '<div class="card-b">';

      h += '<div class="stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">' +
        '<div class="stat"><span class="stat-l">مستحق</span><span class="stat-v sm">' + UI.money(acc.chargedP) + '</span></div>' +
        '<div class="stat ok"><span class="stat-l">مدفوع</span><span class="stat-v sm">' + UI.money(acc.paidP) + '</span></div>' +
        '<div class="stat' + (acc.arrearsP ? ' bad' : '') + '"><span class="stat-l">متأخر</span>' +
          '<span class="stat-v sm">' + UI.money(acc.arrearsP) + '</span></div>' +
        '</div>';

      if (acc.creditP > 0) {
        h += '<p class="hint" style="margin-bottom:12px">عليه رصيد له ' + C.fmtP(acc.creditP) +
          ' ج.م مش مربوط بزيارة، هيتخصم من أول زيارة جديدة.</p>';
      }

      if (due.length) {
        h += '<h3 style="font-size:var(--t-sm);color:var(--muted);margin-bottom:6px">زيارات عليها باقي</h3>' +
          '<table class="table" style="margin-bottom:14px"><thead><tr><th>التاريخ</th><th>النوع</th>' +
          '<th class="num">الكشف</th><th class="num">الباقي</th></tr></thead><tbody>';
        due.forEach(function (r) {
          h += '<tr><td>' + esc(C.fmtDateShort(r.date)) + '</td><td>' + esc(r.type) + '</td>' +
            '<td class="num">' + C.fmtP(r.chargedP) + '</td>' +
            '<td class="num"><b>' + C.fmtP(r.dueP) + '</b></td></tr>';
        });
        h += '</tbody></table>';
      } else {
        h += '<p class="hint" style="margin-bottom:12px">مفيش عليه أي مبلغ متأخر. أي دفعة هنا هتتحسب رصيد له.</p>';
      }

      h += '<form data-form="collect" data-id="' + sel.id + '">' +
        '<div class="grid2">' +
          '<label class="field"><span class="label">المبلغ المحصّل <span class="req">*</span></span>' +
            '<input class="input tnum" name="amount" inputmode="decimal" placeholder="' +
            (acc.arrearsP ? C.fmtP(acc.arrearsP) : '0.00') + '" value="' +
            (acc.arrearsP ? C.fmtP(acc.arrearsP) : '') + '" required></label>' +
          '<label class="field"><span class="label">طريقة الدفع</span>' +
            '<select class="select" name="method">' +
              '<option value="cash">كاش</option><option value="wallet">محفظة إلكترونية</option>' +
            '</select></label>' +
        '</div>' +
        '<label class="field"><span class="label">ملاحظة (اختياري)</span>' +
          '<input class="input" name="note" maxlength="80" placeholder="مثال: دفعة على الحساب"></label>' +
        '<div class="err" data-err></div>' +
        '<div style="display:flex;gap:8px">' +
          '<button class="btn primary" type="submit">' + icon('cash') + ' تسجيل وتحصيل</button>' +
          '<button class="btn" type="button" data-act="patient" data-id="' + sel.id + '">ملف المريض</button>' +
        '</div>' +
        '</form>';
      h += '</div></div>';
      return h;
    }

    var list = (App.S.patients || []).filter(function (p) {
      if (!term) return true;
      return [p.name, p.phone, p.code].join(' ').toLowerCase().indexOf(term.toLowerCase()) >= 0;
    }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });

    var ar = C.arrears(App.S);
    var owedBy = {};
    ar.rows.forEach(function (r) { owedBy[r.patientId] = r.totalP; });

    h += '<div class="card"><div class="card-h">' +
      '<div class="search" style="flex:1 1 auto;max-width:360px">' + icon('search') +
        '<input class="input" id="mSearch" type="search" placeholder="دوّر على مريض تحصّل منه" value="' + esc(term) + '">' +
      '</div><div class="sp"><span class="sub">اضغط على المريض</span></div></div>';

    if (!list.length) {
      h += empty('users', 'مفيش نتيجة', 'جرّب اسم تاني أو سجّل المريض الأول.');
    } else {
      h += '<div class="pick" style="border:0;border-radius:0;max-height:none">' + list.slice(0, 60).map(function (p) {
        var owed = owedBy[p.id] || 0;
        return '<button class="pick-item" type="button" data-act="mselect" data-id="' + p.id + '">' +
          UI.avatar(p.name, 'sm') +
          '<span class="pi-main"><span class="pi-name">' + esc(p.name) + '</span>' +
            '<span class="pi-meta">' + esc([p.code, p.phone].filter(Boolean).join(' · ')) + '</span></span>' +
          (owed > 0 ? '<span class="tag bad">' + C.fmtShort(owed) + ' ج.م</span>' : '<span class="tag ok">مسدد</span>') +
          '</button>';
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;
  }

  function moneyReceipts() {
    var term = (App.ui.rterm || '').trim();
    var pays = (App.S.payments || []).slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.no || 0) - (a.no || 0);
    });
    var total = 0;
    pays.forEach(function (p) { if (!p.voided) total += p.amountP; });

    var rows = pays.filter(function (p) {
      if (!term) return true;
      var pt = patientOf(p.patientId);
      return [String(p.no), pt ? pt.name : '', p.date].join(' ').toLowerCase().indexOf(term.toLowerCase()) >= 0;
    }).slice(0, 200);

    var h = '<div class="card"><div class="card-h">' +
      '<div class="search" style="flex:1 1 auto;max-width:340px">' + icon('search') +
        '<input class="input" id="rSearch" type="search" placeholder="رقم إيصال أو اسم مريض" value="' + esc(term) + '">' +
      '</div><div class="sp"><span class="sub">' + pays.filter(function (p) { return !p.voided; }).length +
      ' إيصال · ' + C.fmtP(total) + ' ج.م</span></div></div>';

    if (!rows.length) {
      h += empty('receipt', 'مفيش إيصالات', 'كل تحصيل بيتسجل هنا برقم إيصال مش بيتكرر.');
    } else {
      h += '<div style="overflow:auto"><table class="table resp"><thead><tr>' +
        '<th>رقم</th><th>التاريخ</th><th>المريض</th><th class="num">المبلغ</th><th>الطريقة</th><th></th>' +
        '</tr></thead><tbody>';
      rows.forEach(function (p) {
        var pt = patientOf(p.patientId);
        h += '<tr' + (p.voided ? ' style="opacity:.5"' : '') + '>' +
          '<td data-l="رقم" class="tnum">#' + p.no + '</td>' +
          '<td data-l="التاريخ">' + esc(C.fmtDateShort(p.date)) + '</td>' +
          '<td data-l="المريض">' + esc(pt ? pt.name : '—') + (p.voided ? ' <span class="tag bad">ملغي</span>' : '') + '</td>' +
          '<td data-l="المبلغ" class="num">' + C.fmtP(p.amountP) + '</td>' +
          '<td data-l="الطريقة">' + (p.method === 'wallet' ? 'محفظة' : 'كاش') + '</td>' +
          '<td class="t-actions">' +
            '<button class="btn sm" type="button" data-act="print-receipt" data-id="' + p.id + '">إيصال</button>' +
            (p.voided ? '' : '<button class="btn sm danger" type="button" data-act="void-payment" data-id="' + p.id + '">إلغاء</button>') +
          '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';
    return h;
  }

  function moneyArrears() {
    var ar = C.arrears(App.S);
    var h = '<div class="stats" style="grid-template-columns:repeat(2,1fr)">' +
      '<div class="stat bad"><span class="stat-l">' + icon('alert') + ' إجمالي المتأخرات</span>' +
        '<span class="stat-v">' + UI.money(ar.totalP) + '</span>' +
        '<span class="stat-s">' + ar.count + ' مريض</span></div>' +
      '<div class="stat"><span class="stat-l">' + icon('clock') + ' أقدم متأخرات</span>' +
        '<span class="stat-v sm">' + (ar.rows.length && ar.rows[0].oldest ? esc(C.fmtDateShort(ar.rows[0].oldest)) : '—') + '</span></div>' +
      '</div>';

    h += '<div class="card"><div class="card-h"><h2>اللي عليهم فلوس</h2>' +
      '<div class="sp"><span class="sub">مرتبين بالأكبر</span></div></div>';
    if (!ar.rows.length) {
      h += empty('check', 'مفيش متأخرات', 'كل الزيارات اللي فاتت محصّلة.');
    } else {
      h += '<div style="overflow:auto"><table class="table resp"><thead><tr>' +
        '<th>المريض</th><th>أقدم زيارة</th><th class="num">زيارات</th><th class="num">المبلغ</th><th></th>' +
        '</tr></thead><tbody>';
      ar.rows.forEach(function (r) {
        h += '<tr>' +
          '<td data-l="المريض">' + esc(r.name) + '<div class="hint tnum">' + esc(r.phone || '') + '</div></td>' +
          '<td data-l="أقدم زيارة">' + (r.oldest ? esc(C.fmtDateShort(r.oldest)) : '—') + '</td>' +
          '<td data-l="زيارات" class="num">' + r.visits + '</td>' +
          '<td data-l="المبلغ" class="num"><b>' + C.fmtP(r.totalP) + '</b></td>' +
          '<td class="t-actions">' +
            '<button class="btn sm primary" type="button" data-act="collect-patient" data-id="' + r.patientId + '">تحصيل</button>' +
            (r.phone ? '<button class="btn sm ghost" type="button" data-act="wa" data-id="' + r.patientId + '" data-amount="' +
              r.totalP + '">تذكير</button>' : '') +
          '</td></tr>';
      });
      h += '</tbody></table></div>';
      h += '<div class="card-f"><span class="hint">التذكير بيفتح واتساب برسالة جاهزة فيها المبلغ. مفيش أي حاجة بتتبعت لوحدها.</span></div>';
    }
    h += '</div>';
    return h;
  }

  /* ============================================================
     reports
     ============================================================ */
  VIEWS.reports = function () {
    var kind = App.ui.repKind || 'day';
    var h = '';

    h += '<div class="page-head"><div><h1>التقارير</h1><p>أرقام اليوم والشهر، كلها محسوبة من الزيارات والإيصالات</p></div>' +
      '<div class="page-act"><div class="seg">' +
      '<button type="button" data-act="rep-kind" data-kind="day" class="' + (kind === 'day' ? 'on' : '') + '">يومي</button>' +
      '<button type="button" data-act="rep-kind" data-kind="month" class="' + (kind === 'month' ? 'on' : '') + '">شهري</button>' +
      '</div></div></div>';

    if (kind === 'day') {
      var date = App.ui.repDate || C.today();
      var r = C.dayReport(App.S, date);
      var series = [];
      for (var i = 13; i >= 0; i--) {
        var d = C.addDays(date, -i);
        series.push({ date: d, collectedP: C.dayReport(App.S, d).collectedP, visits: C.dayReport(App.S, d).visits });
      }
      var max = Math.max.apply(null, series.map(function (s) { return s.collectedP; }).concat([1]));

      h += '<div class="card"><div class="card-h">' +
        '<input class="input" id="repDate" type="date" value="' + esc(date) + '" style="max-width:170px">' +
        '<span class="sub">' + esc(C.longDate(date)) + '</span>' +
        '<div class="sp"><button class="btn sm" type="button" data-act="print-report" data-kind="day" data-key="' + esc(date) + '">' +
        icon('print') + ' طباعة</button></div></div><div class="card-b">';

      h += '<div class="stats" style="grid-template-columns:repeat(3,1fr)">' +
        '<div class="stat"><span class="stat-l">مواعيد</span><span class="stat-v">' + r.visits + '</span>' +
          '<span class="stat-s">' + r.count.done + ' خلص · ' + r.count.noshow + ' مجاش</span></div>' +
        '<div class="stat ok"><span class="stat-l">محصّل</span><span class="stat-v sm">' + UI.money(r.collectedP) + '</span>' +
          '<span class="stat-s">' + r.paymentsCount + ' إيصال</span></div>' +
        '<div class="stat"><span class="stat-l">مستحق</span><span class="stat-v sm">' + UI.money(r.chargedP) + '</span>' +
          '<span class="stat-s">متوسط ' + C.fmtShort(r.avgFeeP) + ' ج.م</span></div>' +
        '</div>';

      h += '<div class="grid2" style="gap:16px;margin-top:14px">' +
        '<div><h3 style="font-size:var(--t-sm);color:var(--muted);margin-bottom:8px">التحصيل بالطريقة</h3>' +
        barRows([{ label: 'كاش', v: r.byMethod.cash }, { label: 'محفظة', v: r.byMethod.wallet, wallet: true }], r.collectedP) + '</div>' +
        '<div><h3 style="font-size:var(--t-sm);color:var(--muted);margin-bottom:8px">آخر ١٤ يوم</h3>' +
        '<div class="spark">' + series.map(function (s) {
          var hh = Math.round((s.collectedP / max) * 68);
          return '<i class="' + (s.date === date ? 'on' : '') + '" style="height:' + Math.max(3, hh) + 'px" title="' +
            esc(C.fmtDateShort(s.date) + ' · ' + C.fmtP(s.collectedP) + ' ج.م') + '"></i>';
        }).join('') + '</div></div>' +
        '</div>';

      h += '<table class="table" style="margin-top:16px"><tbody>' +
        row('مرضى جدد', String(r.newPatients)) +
        row('إجمالي المتأخرات عند نهاية اليوم', C.fmtP(r.arrearsP) + ' ج.م') +
        row('نسبة اللي مجوش', r.noShowRate + '%') +
        '</tbody></table>';
      h += '</div></div>';
      return h;
    }

    var month = App.ui.repMonth || C.mNow();
    var m = C.monthReport(App.S, month);
    var s6 = C.monthSeries(App.S, month, 6);
    var maxM = Math.max.apply(null, s6.map(function (s) { return s.collectedP; }).concat([1]));
    var maxDay = Math.max.apply(null, m.days.map(function (s) { return s.collectedP; }).concat([1]));

    h += '<div class="card"><div class="card-h">' +
      '<input class="input" id="repMonth" type="month" value="' + esc(month) + '" style="max-width:170px">' +
      '<span class="sub">' + esc(C.mLabel(month)) + '</span>' +
      '<div class="sp"><button class="btn sm" type="button" data-act="print-report" data-kind="month" data-key="' + esc(month) + '">' +
      icon('print') + ' طباعة</button></div></div><div class="card-b">';

    h += '<div class="stats" style="grid-template-columns:repeat(3,1fr)">' +
      '<div class="stat brand"><span class="stat-l">محصّل في الشهر</span><span class="stat-v sm">' + UI.money(m.collectedP) + '</span>' +
        '<span class="stat-s">' + m.paymentsCount + ' إيصال</span></div>' +
      '<div class="stat"><span class="stat-l">مستحق على زيارات الشهر</span><span class="stat-v sm">' + UI.money(m.chargedP) + '</span>' +
        '<span class="stat-s">' + m.chargedVisits + ' كشف</span></div>' +
      '<div class="stat' + (m.unSettledP > 0 ? ' warn' : ' ok') + '"><span class="stat-l">لسه متحصّلش</span>' +
        '<span class="stat-v sm">' + UI.money(m.unSettledP) + '</span></div>' +
      '</div>';

    h += '<div class="stats" style="grid-template-columns:repeat(4,1fr)">' +
      '<div class="stat"><span class="stat-l">مواعيد</span><span class="stat-v sm">' + m.visits + '</span></div>' +
      '<div class="stat"><span class="stat-l">مرضى جدد</span><span class="stat-v sm">' + m.newPatients + '</span></div>' +
      '<div class="stat"><span class="stat-l">متوسط الكشف</span><span class="stat-v sm">' + UI.money(m.avgFeeP) + '</span></div>' +
      '<div class="stat"><span class="stat-l">متوسط يوم العمل</span><span class="stat-v sm">' + UI.money(m.avgPerDayP) + '</span></div>' +
      '</div>';

    h += '<div class="grid2" style="gap:16px;margin-top:4px">' +
      '<div><h3 style="font-size:var(--t-sm);color:var(--muted);margin-bottom:8px">التحصيل بالطريقة</h3>' +
      barRows([{ label: 'كاش', v: m.byMethod.cash }, { label: 'محفظة', v: m.byMethod.wallet, wallet: true }], m.collectedP) + '</div>' +
      '<div><h3 style="font-size:var(--t-sm);color:var(--muted);margin-bottom:8px">آخر ٦ شهور</h3>' +
      barRows(s6.map(function (s) { return { label: C.mName(s.month), v: s.collectedP }; }), maxM) + '</div>' +
      '</div>';

    h += '<h3 style="font-size:var(--t-sm);color:var(--muted);margin:16px 0 8px">يوم بيوم</h3>' +
      '<div class="spark" style="height:88px">' + m.days.map(function (s) {
        var hh = Math.round((s.collectedP / maxDay) * 82);
        return '<i class="' + (s.collectedP > 0 ? 'on' : '') + '" style="height:' + Math.max(3, hh) + 'px" title="' +
          esc(C.fmtDateShort(s.date) + ' · ' + C.fmtP(s.collectedP) + ' ج.م · ' + s.visits + ' موعد') + '"></i>';
      }).join('') + '</div>';

    if (m.byType.length) {
      h += '<h3 style="font-size:var(--t-sm);color:var(--muted);margin:16px 0 8px">حسب نوع الزيارة</h3>' +
        '<table class="table resp"><thead><tr><th>النوع</th><th class="num">زيارات</th><th class="num">مستحق</th></tr></thead><tbody>';
      m.byType.forEach(function (t) {
        h += '<tr><td data-l="النوع">' + esc(t.type) + '</td><td data-l="زيارات" class="num">' + t.visits +
          '</td><td data-l="مستحق" class="num">' + C.fmtP(t.chargedP) + '</td></tr>';
      });
      h += '</tbody></table>';
    }

    h += '</div></div>';
    return h;

    function row(label, value) {
      return '<tr><td>' + esc(label) + '</td><td class="num">' + esc(value) + '</td></tr>';
    }
  };

  function barRows(items, max) {
    var top = Math.max(max || 1, 1);
    return '<div class="chart">' + items.map(function (it) {
      var pct = Math.round((it.v / top) * 100);
      return '<div class="bar-row"><span class="bar-lab">' + esc(it.label) + '</span>' +
        '<span class="bar-track"><span class="bar-fill' + (it.wallet ? ' wallet' : '') + '" style="width:' +
        Math.max(1, pct) + '%"></span></span>' +
        '<span class="bar-val">' + C.fmtShort(it.v) + '</span></div>';
    }).join('') + '</div>';
  }

  /* ============================================================
     settings
     ============================================================ */
  VIEWS.settings = function () {
    var s = App.S.settings;
    var a = C.audit(App.S);
    var h = '';

    h += '<div class="page-head"><div><h1>الإعدادات</h1><p>بيانات العيادة، كود الدخول، والنسخة الاحتياطية</p></div></div>';

    h += '<div class="card"><div class="card-h"><h2>بيانات العيادة</h2>' +
      '<div class="sp"><span class="sub">بتظهر على الإيصال والروشتة</span></div></div><div class="card-b">' +
      '<form data-form="settings">' +
      '<div class="grid2">' +
        '<label class="field"><span class="label">اسم العيادة <span class="req">*</span></span>' +
          '<input class="input" name="clinicName" value="' + esc(s.clinicName) + '" required maxlength="60"></label>' +
        '<label class="field"><span class="label">اسم الطبيب</span>' +
          '<input class="input" name="doctorName" value="' + esc(s.doctorName) + '" maxlength="60"></label>' +
      '</div>' +
      '<div class="grid2">' +
        '<label class="field"><span class="label">التخصص</span>' +
          '<input class="input" name="specialty" value="' + esc(s.specialty) + '" maxlength="40" placeholder="باطنة · أطفال · أسنان"></label>' +
        '<label class="field"><span class="label">تليفون العيادة</span>' +
          '<input class="input tnum" name="phone" value="' + esc(s.phone) + '" maxlength="20" dir="ltr"></label>' +
      '</div>' +
      '<label class="field"><span class="label">العنوان</span>' +
        '<input class="input" name="address" value="' + esc(s.address) + '" maxlength="90"></label>' +
      '<div class="grid3">' +
        '<label class="field"><span class="label">سعر الكشف الافتراضي</span>' +
          '<input class="input tnum" name="defaultFee" value="' + esc(C.fmtP(s.defaultFeeP)) + '" inputmode="decimal"></label>' +
        '<label class="field"><span class="label">بداية العمل</span>' +
          '<input class="input" name="openTime" type="time" value="' + esc(s.openTime) + '"></label>' +
        '<label class="field"><span class="label">نهاية العمل</span>' +
          '<input class="input" name="closeTime" type="time" value="' + esc(s.closeTime) + '"></label>' +
      '</div>' +
      '<label class="field"><span class="label">المدة بين المواعيد</span>' +
        '<select class="select" name="slotMin">' +
          [10, 15, 20, 30, 45, 60].map(function (n) {
            return '<option value="' + n + '"' + (s.slotMin === n ? ' selected' : '') + '>' + n + ' دقيقة</option>';
          }).join('') +
        '</select></label>' +
      '<div class="err" data-err></div>' +
      '<button class="btn primary" type="submit">حفظ الإعدادات</button>' +
      '</form></div></div>';

    h += '<div class="card"><div class="card-h"><h2>كود الدخول</h2></div><div class="card-b">' +
      '<p class="hint" style="margin-bottom:12px">الكود ده باب للبرنامج، مش تشفير: البيانات بتتخزن على الجهاز ده زي ما هي. ' +
      'اللي يقعد على الجهاز ويعرف يفتح أدوات المتصفح يقدر يقراها. النسخة الاحتياطية هي اللي بتحميك من ضياع الشغل.</p>' +
      '<form data-form="code">' +
      '<div class="grid2">' +
        '<label class="field"><span class="label">الكود الحالي</span>' +
          '<input class="input" name="current" type="password" inputmode="numeric" autocomplete="off" maxlength="12"></label>' +
        '<label class="field"><span class="label">الكود الجديد (٤–١٢ رقم)</span>' +
          '<input class="input" name="next" type="password" inputmode="numeric" autocomplete="off" maxlength="12"></label>' +
      '</div>' +
      '<div class="err" data-err></div>' +
      '<button class="btn" type="submit">' + icon('lock') + ' تغيير الكود</button>' +
      '</form></div></div>';

    h += '<div class="card"><div class="card-h"><h2>النسخة الاحتياطية</h2></div><div class="card-b">' +
      '<p class="hint" style="margin-bottom:12px">البيانات على الجهاز ده بس. نزّل نسخة كل فترة واحتفظ بيها — ' +
      'لو الجهاز اتغير أو اتمسح، النسخة دي هي اللي ترجّع كل حاجة.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="btn" type="button" data-act="backup">' + icon('down') + ' تنزيل نسخة</button>' +
        '<button class="btn" type="button" data-act="restore">' + icon('up') + ' استرجاع من ملف</button>' +
        '<input type="file" id="restoreFile" accept="application/json,.json" hidden>' +
      '</div></div></div>';

    h += '<div class="card"><div class="card-h"><h2>فحص البيانات</h2>' +
      '<div class="sp">' + (a.errors === 0 && a.warnings === 0
        ? '<span class="tag ok">سليمة</span>'
        : '<span class="tag ' + (a.errors ? 'bad' : 'warn') + '">' + a.errors + ' خطأ · ' + a.warnings + ' تنبيه</span>') +
      '</div></div><div class="card-b">' +
      '<p class="hint" style="margin-bottom:10px">فحص بيتأكد إن كل دفعة موزعة على زيارة، وإن المدفوع + الرصيد = مجموع الإيصالات.</p>' +
      '<dl class="kv">' +
        '<dt>إجمالي المستحق</dt><dd class="tnum">' + C.fmtP(a.totals.chargedP) + ' ج.م</dd>' +
        '<dt>إجمالي المدفوع</dt><dd class="tnum">' + C.fmtP(a.totals.paidP) + ' ج.م</dd>' +
        '<dt>أرصدة للمرضى</dt><dd class="tnum">' + C.fmtP(a.totals.creditP) + ' ج.م</dd>' +
        '<dt>مجموع الإيصالات</dt><dd class="tnum">' + C.fmtP(a.totals.cashP) + ' ج.م</dd>' +
      '</dl>' +
      (a.issues.length ? '<ul style="margin-top:10px">' + a.issues.slice(0, 12).map(function (i) {
        return '<li style="font-size:var(--t-sm);color:' + (i.level === 'error' ? 'var(--bad)' : 'var(--warn)') +
          ';padding:3px 0">· ' + esc(i.message) + '</li>';
      }).join('') + '</ul>' : '') +
      '</div></div>';

    h += '<div class="card"><div class="card-h"><h2>الجهاز</h2></div><div class="card-b">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="btn" type="button" data-act="theme">' + icon('moon') + ' الوضع الليلي / النهاري</button>' +
        '<button class="btn" type="button" data-act="lock">' + icon('lock') + ' قفل البرنامج</button>' +
        '<button class="btn danger" type="button" data-act="wipe">' + icon('trash') + ' مسح كل البيانات</button>' +
      '</div>' +
      '<p class="hint" style="margin-top:12px">المسح بيشيل كل المرضى والزيارات والإيصالات من الجهاز ده، والكود بيفضل زي ما هو. ' +
      'نزّل نسخة احتياطية الأول.</p>' +
      '</div></div>';

    return h;
  };
})();
