/* ============================================================
   نبض — views.js
   The working screens: today's queue, the patient list, the patient
   file. Every screen returns HTML; app.js wires the clicks.
   ============================================================ */
window.VIEWS = window.VIEWS || {};
(function () {
  'use strict';
  var C = window.NABD, UI = window.UI, esc = UI.esc, icon = UI.icon;

  function empty(ic, title, sub, act) {
    return '<div class="empty">' + icon(ic) + '<b>' + esc(title) + '</b><p>' + esc(sub || '') + '</p>' +
      (act || '') + '</div>';
  }

  function statusDot(status) {
    return '<span class="dot ' + status + '">' + esc(C.STATUS[status] || status) + '</span>';
  }

  function patientOf(id) {
    return (App.S.patients || []).filter(function (p) { return p.id === id; })[0] || null;
  }

  function ageLine(p) {
    if (!p) return '';
    var bits = [];
    if (p.ageYears) bits.push(p.ageYears + ' سنة');
    if (p.gender === 'm') bits.push('ذكر');
    else if (p.gender === 'f') bits.push('أنثى');
    if (p.phone) bits.push(p.phone);
    return bits.join(' · ');
  }

  /* ============================================================
     today
     ============================================================ */
  VIEWS.day = function () {
    var date = App.ui.date;
    var r = C.dayReport(App.S, date);
    var visits = C.visitsOn(App.S, date);
    var isToday = date === C.today();

    var h = '';

    h += '<div class="page-head">' +
      '<div><h1>مواعيد اليوم</h1><p>' + esc(C.longDate(date)) +
        (isToday ? ' · النهاردة' : '') + '</p></div>' +
      '<div class="page-act">' +
        '<button class="btn" type="button" data-act="collect-open">' + icon('cash') + ' تحصيل</button>' +
        '<button class="btn primary" type="button" data-act="book">' + icon('plus') + ' حجز موعد</button>' +
      '</div></div>';

    h += '<div class="daterail">' +
      '<button class="btn icon sm" type="button" data-act="day-prev" aria-label="اليوم السابق">' + icon('prev') + '</button>' +
      '<button class="btn datebtn" type="button" data-act="pick-day" aria-label="اختار اليوم">' +
        icon('calendar') + '<span>' + esc(C.fmtNumDateAr(date)) + '</span></button>' +
      '<button class="btn icon sm" type="button" data-act="day-next" aria-label="اليوم التالي">' + icon('next') + '</button>' +
      '<button class="btn sm ghost" type="button" data-act="day-today"' + (isToday ? ' disabled' : '') + '>النهاردة</button>' +
      '<span class="daytag">' + esc(C.arDigits(C.dayName(date))) + '</span>' +
      '</div>';

    var bk = App.S.settings.lastBackupAt ? new Date(App.S.settings.lastBackupAt) : null;
    var bkDays = bk ? Math.floor((Date.now() - bk.getTime()) / 86400000) : null;
    if (!bk || bkDays >= 7) {
      h += '<div class="card" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:12px;padding:10px 14px">' +
        '<span style="flex:1;font-size:var(--t-sm);color:var(--muted)">' +
          (bk ? 'آخر نسخة احتياطية من ' + C.arDigits(bkDays) + ' يوم' : 'لسه مفيش نسخة احتياطية') +
        '</span>' +
        '<button class="btn sm" type="button" data-act="backup">' + icon('down') + ' نزّل نسخة</button>' +
        '</div></div>';
    }

    h += '<div class="stats">' +
      '<div class="stat brand"><span class="stat-l">' + icon('list') + ' مواعيد</span>' +
        '<span class="stat-v">' + r.visits + '</span>' +
        '<span class="stat-s">' + r.count.done + ' خلصوا · ' + r.count.waiting + ' منتظر</span></div>' +
      '<div class="stat ok"><span class="stat-l">' + icon('cash') + ' محصّل اليوم</span>' +
        '<span class="stat-v sm">' + UI.money(r.collectedP) + '</span>' +
        '<span class="stat-s">' + r.paymentsCount + ' إيصال</span></div>' +
      '<div class="stat"><span class="stat-l">' + icon('receipt') + ' مستحق اليوم</span>' +
        '<span class="stat-v sm">' + UI.money(r.chargedP) + '</span>' +
        '<span class="stat-s">' + r.chargedVisits + ' كشف</span></div>' +
      '<div class="stat' + (r.arrearsP > 0 ? ' warn' : '') + '"><span class="stat-l">' + icon('alert') + ' متأخرات</span>' +
        '<span class="stat-v sm">' + UI.money(r.arrearsP) + '</span>' +
        '<span class="stat-s">' + r.arrearsCount + ' مريض</span></div>' +
      '</div>';

    h += '<div class="card"><div class="card-h">' +
      '<h2>الطابور</h2><span class="sub">' + esc(C.dayName(date)) + ' · ' + esc(C.fmtDateShort(date)) + '</span>' +
      '<div class="sp">' +
        (r.count.waiting ? '<span class="tag warn">' + r.count.waiting + ' منتظر</span>' : '') +
        (r.count.in ? '<span class="tag brand">' + r.count.in + ' داخل</span>' : '') +
        (r.count.done ? '<span class="tag ok">' + r.count.done + ' خلص</span>' : '') +
      '</div></div>';

    if (!visits.length) {
      h += empty('calendar', 'مفيش مواعيد في اليوم ده',
        'اضغط «حجز موعد» وتقدر تحجز لمريض موجود أو تسجل مريض جديد في نفس الخطوة.',
        '<button class="btn primary" type="button" data-act="book" style="margin-top:14px">' + icon('plus') + ' حجز موعد</button>');
    } else {
      h += '<div class="queue">' + visits.map(function (v) {
        var p = patientOf(v.patientId);
        var acc = null;
        return '<div class="qrow s-' + esc(v.status) + '">' +
          '<div class="qno">' + (v.queueNo || '—') + '</div>' +
          '<div class="row-main">' +
            '<div class="qname">' + esc(p ? p.name : 'مريض محذوف') +
              (p && p.code ? '<span class="tag">' + esc(p.code) + '</span>' : '') +
            '</div>' +
            '<div class="qmeta">' +
              '<span>' + icon('clock') + ' ' + UI.time(v.time) + '</span>' +
              '<span class="tag">' + esc(v.type || 'كشف') + '</span>' +
              (p && p.phone ? '<b dir="ltr">' + esc(p.phone) + '</b>' : '') +
              (v.dx ? '<span>' + esc(v.dx) + '</span>' : '') +
              (v.rx && v.rx.filter(function (x) { return x.drug; }).length
                ? '<span>' + v.rx.filter(function (x) { return x.drug; }).length + ' دواء</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="qside">' +
            statusDot(v.status) +
            '<span class="money">' + C.fmtShort(v.feeP) + '<i>ج.م</i></span>' +
            (v.status === 'waiting'
              ? '<button class="btn sm primary" type="button" data-act="visit-status" data-id="' + v.id + '" data-status="in">دخل</button>'
              : '') +
            (v.status === 'in'
              ? '<button class="btn sm primary" type="button" data-act="visit-status" data-id="' + v.id + '" data-status="done">خلص</button>'
              : '') +
            '<button class="btn sm" type="button" data-act="open-visit" data-id="' + v.id + '">كشف</button>' +
          '</div>' +
          '</div>';
      }).join('') + '</div>';
    }
    h += '</div>';

    return h;
  };

  /* ============================================================
     patients
     ============================================================ */
  VIEWS.patients = function () {
    var term = (App.ui.term || '').trim();
    var all = (App.S.patients || []).slice();
    var ar = C.arrears(App.S);
    var owedBy = {};
    ar.rows.forEach(function (r) { owedBy[r.patientId] = r.totalP; });

    var list = all.filter(function (p) {
      if (!term) return true;
      var hay = [p.name, p.phone, p.code].join(' ').toLowerCase();
      return hay.indexOf(term.toLowerCase()) >= 0;
    }).sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });

    var h = '';
    h += '<div class="page-head"><div><h1>المرضى</h1><p>' + all.length + ' مريض مسجل' +
      (ar.count ? ' · ' + ar.count + ' عليهم متأخرات' : '') + '</p></div>' +
      '<div class="page-act"><button class="btn primary" type="button" data-act="new-patient">' +
      icon('plus') + ' مريض جديد</button></div></div>';

    h += '<div class="card"><div class="card-h">' +
      '<div class="search" style="flex:1 1 auto;max-width:340px">' + icon('search') +
        '<input class="input" id="patSearch" type="search" placeholder="اسم أو تليفون أو كود" value="' + esc(term) + '">' +
      '</div>' +
      '<div class="sp"><span class="sub">' + list.length + ' نتيجة</span></div></div>';

    if (!list.length) {
      h += empty('users', term ? 'مفيش مريض بالاسم ده' : 'لسه مفيش مرضى',
        term ? 'جرّب جزء من الاسم أو رقم التليفون.' : 'أول مريض يتسجل من هنا أو من حجز موعد.');
    } else {
      h += '<div class="queue">' + list.map(function (p) {
        var owed = owedBy[p.id] || 0;
        return '<div class="qrow" style="grid-template-columns:44px 1fr auto">' +
          '<div style="display:grid;place-items:center">' + UI.avatar(p.name) + '</div>' +
          '<div class="row-main">' +
            '<div class="qname">' + esc(p.name) + (p.code ? '<span class="tag">' + esc(p.code) + '</span>' : '') + '</div>' +
            '<div class="qmeta">' + (ageLine(p) ? '<span>' + esc(ageLine(p)) + '</span>' : '<span>مفيش بيانات</span>') + '</div>' +
          '</div>' +
          '<div class="qside">' +
            (owed > 0 ? '<span class="tag bad">عليه ' + C.fmtShort(owed) + ' ج.م</span>' : '') +
            '<button class="btn sm" type="button" data-act="patient" data-id="' + p.id + '">الملف</button>' +
          '</div></div>';
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;
  };

  /* ============================================================
     one patient
     ============================================================ */
  VIEWS.patient = function (id) {
    var p = patientOf(id);
    if (!p) return '<div class="card"><div class="card-b">' + empty('users', 'المريض مش موجود', 'يمكن اتمسح أو اللينك قديم.') + '</div></div>';

    var acc = C.patientAccount(App.S, id);
    var visits = (App.S.visits || []).filter(function (v) { return v.patientId === id; })
      .sort(function (a, b) { return (a.date + a.time) > (b.date + b.time) ? -1 : 1; });
    var tab = App.ui.ptab || 'visits';

    var h = '';
    h += '<div class="page-head">' +
      '<div><h1>' + esc(p.name) + '</h1><p>' +
        esc([p.code, p.ageYears ? p.ageYears + ' سنة' : '', p.gender === 'm' ? 'ذكر' : p.gender === 'f' ? 'أنثى' : '',
          p.phone].filter(Boolean).join(' · ')) + '</p></div>' +
      '<div class="page-act">' +
        '<button class="btn" type="button" data-act="patients">' + icon('back') + ' المرضى</button>' +
        '<button class="btn" type="button" data-act="collect-patient" data-id="' + p.id + '">' + icon('cash') + ' تحصيل</button>' +
        '<button class="btn primary" type="button" data-act="new-visit" data-id="' + p.id + '">' + icon('plus') + ' زيارة جديدة</button>' +
      '</div></div>';

    h += '<div class="stats c4">' +
      '<div class="stat"><span class="stat-l">' + icon('receipt') + ' مستحق</span>' +
        '<span class="stat-v sm">' + UI.money(acc.chargedP) + '</span><span class="stat-s">' + acc.rows.length + ' زيارة</span></div>' +
      '<div class="stat ok"><span class="stat-l">' + icon('cash') + ' مدفوع</span>' +
        '<span class="stat-v sm">' + UI.money(acc.paidP) + '</span></div>' +
      '<div class="stat' + (acc.arrearsP > 0 ? ' bad' : '') + '"><span class="stat-l">' + icon('alert') + ' متأخر</span>' +
        '<span class="stat-v sm">' + UI.money(acc.arrearsP) + '</span></div>' +
      '<div class="stat"><span class="stat-l">' + icon('wallet') + ' رصيد له</span>' +
        '<span class="stat-v sm">' + UI.money(acc.creditP) + '</span></div>' +
      '</div>';

    h += '<div class="card"><div class="card-h">' +
      '<div class="seg">' +
        '<button type="button" data-act="ptab" data-tab="visits" class="' + (tab === 'visits' ? 'on' : '') + '">الزيارات</button>' +
        '<button type="button" data-act="ptab" data-tab="money" class="' + (tab === 'money' ? 'on' : '') + '">الفلوس</button>' +
        '<button type="button" data-act="ptab" data-tab="data" class="' + (tab === 'data' ? 'on' : '') + '">البيانات</button>' +
      '</div>' +
      '<div class="sp"><button class="btn sm ghost" type="button" data-act="edit-patient" data-id="' + p.id + '">' +
      icon('edit') + ' تعديل</button></div></div><div class="card-b">';

    if (tab === 'visits') {
      if (!visits.length) {
        h += empty('calendar', 'مفيش زيارات', 'أول زيارة تتسجل من زر «زيارة جديدة».');
      } else {
        h += '<table class="table resp"><thead><tr>' +
          '<th>التاريخ</th><th>النوع</th><th>التشخيص</th><th class="num">الكشف</th><th class="num">المدفوع</th><th class="num">الباقي</th><th>الحالة</th><th></th>' +
          '</tr></thead><tbody>';
        visits.forEach(function (v) {
          var row = acc.rows.filter(function (r) { return r.visitId === v.id; })[0];
          h += '<tr>' +
            '<td data-l="التاريخ">' + esc(C.fmtDateShort(v.date)) + ' <span class="tnum" style="color:var(--muted)">' +
              esc(C.timeLabel(v.time)) + '</span></td>' +
            '<td data-l="النوع">' + esc(v.type || 'كشف') + '</td>' +
            '<td data-l="التشخيص">' + esc(v.dx || '—') + '</td>' +
            '<td data-l="الكشف" class="num">' + C.fmtShort(v.feeP) + '</td>' +
            '<td data-l="المدفوع" class="num">' + (row ? C.fmtShort(row.paidP) : '0') + '</td>' +
            '<td data-l="الباقي" class="num">' + (row ? C.fmtShort(row.dueP) : '0') + '</td>' +
            '<td data-l="الحالة">' + statusDot(v.status) + '</td>' +
            '<td class="t-actions"><button class="btn sm" type="button" data-act="open-visit" data-id="' + v.id + '">كشف</button></td>' +
            '</tr>';
        });
        h += '</tbody></table>';
      }
    } else if (tab === 'money') {
      if (!acc.payments.length && !acc.rows.length) {
        h += empty('cash', 'مفيش فلوس مسجلة', 'الزيارات والدفعات بتظهر هنا أول ما تتسجل.');
      } else {
        h += '<h3 style="font-size:var(--t-sm);color:var(--muted);margin-bottom:8px">الدفعات</h3>';
        if (!acc.payments.length) {
          h += '<p class="hint" style="margin-bottom:14px">مفيش دفعات لسه.</p>';
        } else {
          h += '<table class="table resp"><thead><tr><th>إيصال</th><th>التاريخ</th><th class="num">المبلغ</th>' +
            '<th>الطريقة</th><th>على زيارات</th><th></th></tr></thead><tbody>';
          acc.payments.forEach(function (y) {
            h += '<tr' + (y.voided ? ' style="opacity:.55"' : '') + '>' +
              '<td data-l="إيصال" class="tnum">#' + y.no + '</td>' +
              '<td data-l="التاريخ">' + esc(C.fmtDateShort(y.date)) + '</td>' +
              '<td data-l="المبلغ" class="num">' + C.fmtP(y.amountP) + '</td>' +
              '<td data-l="الطريقة">' + (y.method === 'wallet' ? 'محفظة' : 'كاش') + '</td>' +
              '<td data-l="على زيارات">' + (y.parts.length
                ? y.parts.map(function (x) { return esc(C.fmtDateShort(x.date)) + ' (' + C.fmtShort(x.amountP) + ')'; }).join('، ')
                : (y.voided ? 'ملغي' : 'رصيد')) + '</td>' +
              '<td class="t-actions">' +
                '<button class="btn sm" type="button" data-act="print-receipt" data-id="' + y.id + '">إيصال</button>' +
              '</td></tr>';
          });
          h += '</tbody></table>';
        }
        if (acc.rows.length) {
          h += '<h3 style="font-size:var(--t-sm);color:var(--muted);margin:16px 0 8px">الزيارات والمستحق</h3>' +
            '<table class="table resp"><thead><tr><th>التاريخ</th><th class="num">الكشف</th><th class="num">مدفوع</th>' +
            '<th class="num">باقي</th></tr></thead><tbody>';
          acc.rows.forEach(function (r) {
            h += '<tr><td data-l="التاريخ">' + esc(C.fmtDateShort(r.date)) + '</td>' +
              '<td data-l="الكشف" class="num">' + C.fmtP(r.chargedP) + '</td>' +
              '<td data-l="مدفوع" class="num">' + C.fmtP(r.paidP) + '</td>' +
              '<td data-l="باقي" class="num">' + (r.dueP > 0 ? '<b style="color:var(--bad)">' + C.fmtP(r.dueP) + '</b>' : C.fmtP(r.dueP)) + '</td></tr>';
          });
          h += '</tbody></table>';
        }
      }
    } else {
      h += '<dl class="kv">' +
        '<dt>الكود</dt><dd class="tnum">' + esc(p.code || '—') + '</dd>' +
        '<dt>التليفون</dt><dd class="tnum">' + esc(p.phone || '—') + '</dd>' +
        '<dt>السن</dt><dd>' + (p.ageYears ? esc(p.ageYears) + ' سنة' : '—') + '</dd>' +
        '<dt>النوع</dt><dd>' + (p.gender === 'm' ? 'ذكر' : p.gender === 'f' ? 'أنثى' : '—') + '</dd>' +
        '<dt>العنوان</dt><dd>' + esc(p.address || '—') + '</dd>' +
        '<dt>حساسية</dt><dd>' + (p.allergies ? '<span class="tag bad">' + esc(p.allergies) + '</span>' : '—') + '</dd>' +
        '<dt>أمراض مزمنة</dt><dd>' + esc(p.chronic || '—') + '</dd>' +
        '<dt>ملاحظات</dt><dd>' + esc(p.notes || '—') + '</dd>' +
        '<dt>مسجل من</dt><dd>' + esc(C.fmtDate(String(p.createdAt || '').slice(0, 10))) + '</dd>' +
        '</dl>';
    }

    h += '</div></div>';
    return h;
  };

  VIEWS._helpers = { empty: empty, statusDot: statusDot, patientOf: patientOf, ageLine: ageLine };
})();
