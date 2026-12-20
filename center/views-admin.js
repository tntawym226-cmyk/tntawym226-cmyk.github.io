/* ============================================================
   MADAR — views-admin.js
   Arrears, the monthly report, and settings (including the data
   check and the backup, because a center that loses its books is
   out of business).
   ============================================================ */
window.VIEWS = window.VIEWS || {};
window.ACT = window.ACT || {};

(function () {
  'use strict';
  var C = window.MADAR, UI = window.UI, esc = UI.esc;
  function S() { return window.App.S; }
  function go(h) { window.App.go(h); }
  function studentOf(id) {
    return S().students.filter(function (x) { return x.id === id; })[0] || null;
  }
  function methodLabel(m) { return window.methodLabel(m); }

  /* ============================================================
     arrears
     ============================================================ */
  window.VIEWS.arrears = function () {
    var st = S(), m = C.mNow();
    var arr = C.arrears(st, m);

    var body = '<div class="grid g-3 sec">' +
      '<div class="stat ' + (arr.totalP ? 'tone-bad' : 'tone-ok') + '"><div class="stat-l">' + UI.icon('alert') + ' إجمالي المتأخرات</div>' +
        '<div class="stat-v">' + UI.money(arr.totalP) + '</div>' +
        '<div class="stat-h">لحد ' + esc(C.mLabel(m)) + '</div></div>' +
      '<div class="stat"><div class="stat-l">' + UI.icon('users') + ' طلاب عليهم فلوس</div>' +
        '<div class="stat-v num">' + arr.count + '</div>' +
        '<div class="stat-h">من ' + st.students.length + ' طالب</div></div>' +
      '<div class="stat"><div class="stat-l">' + UI.icon('chart') + ' أقدم شهر</div>' +
        '<div class="stat-v" style="font-size:1.2rem">' +
          (arr.rows.length && arr.rows[0].oldestMonth ? esc(C.mLabel(arr.rows.reduce(function (a, r) {
            return !a || r.oldestMonth < a ? r.oldestMonth : a;
          }, null))) : '—') + '</div>' +
        '<div class="stat-h">أول شهر لسه متسددش</div></div>' +
    '</div>';

    var rep = C.monthReport(st, m);
    var dueDay = C.dueDay(st);
    var late = C.isOverdue(m, st);
    if (rep.remainingP > 0) {
      body += '<div class="card" style="margin-bottom:14px"><div class="row"><div class="row-main">' +
        '<b>' + (late ? 'شهر ' + esc(C.mName(m)) + ' اتأخر' : 'شهر ' + esc(C.mName(m)) + ' مستحق، مش متأخر') + '</b>' +
        '<span class="row-sub">' + C.fmtP(rep.remainingP) + ' ج.م لسه متسددين · يوم التحصيل ' + dueDay + ' ' + esc(C.mName(m)) +
          (late ? ' — عدّى' : ' — لسه مجاش') + '</span></div>' +
        '<div class="row-end"><button class="btn ghost sm" type="button" data-act="goto" data-go="#/settings">غيّر اليوم</button></div>' +
        '</div></div>';
    }

    if (!arr.rows.length) {
      body += '<div class="card"><div class="empty">' + UI.icon('check') +
        '<b>مفيش متأخرات</b><p>كل الطلاب متظبطين لحد ' + esc(C.mLabel(m)) + '. ده رقم بيتحسب من الشهور والدفعات، مش من الذاكرة.</p></div></div>';
    } else {
      body += '<div class="card"><div class="card-head"><h3>مين عليه كام</h3>' +
        '<div class="card-act"><button class="btn ghost sm" type="button" data-act="arrears-print">' + UI.icon('print') + ' طباعة</button>' +
        '<button class="btn ghost sm" type="button" data-act="arrears-csv">' + UI.icon('down') + ' تصدير</button></div></div>' +
        '<div class="tw"><table class="t"><thead><tr><th>الطالب</th><th class="hide-sm">الشهور</th>' +
        '<th class="end">عليه</th><th class="end"></th></tr></thead><tbody>';
      arr.rows.forEach(function (r) {
        var chips = r.months.map(function (x) {
          return '<span class="badge bad">' + esc(C.mName(x.month)) + ' ' + C.fmtP(x.dueP) + '</span>';
        }).join(' ');
        body += '<tr>' +
          '<td><div class="t-name">' + UI.avatar(r.name, 'sm') +
            '<div><b>' + esc(r.name) + '</b><div class="row-sub">' + esc(r.phone || 'من غير رقم') + '</div></div></div></td>' +
          '<td class="hide-sm"><div class="chips">' + chips + '</div></td>' +
          '<td class="end"><b class="num" style="color:var(--bad)">' + C.fmtP(r.totalP) + '</b></td>' +
          '<td class="end"><div class="btn-row" style="justify-content:flex-end">' +
            '<button class="btn soft sm" type="button" data-act="pay-new" data-id="' + r.studentId + '">دفعة</button>' +
            '<button class="btn ghost icon sm" type="button" data-act="student-wa" data-id="' + r.studentId + '" aria-label="واتساب">' + UI.icon('wa') + '</button>' +
          '</div></td></tr>';
      });
      body += '</tbody></table></div></div>';
      body += '<p class="hint" style="margin-top:10px">المتأخرات = مجموع (المستحق − المدفوع) لكل شهر لحد ' + esc(C.mLabel(m)) + '. الدفعة بتتحسب على أقدم شهر ناقص الأول.</p>';
    }

    return {
      title: 'المتأخرات',
      sub: arr.count ? arr.count + ' طالب عليهم ' + C.fmtP(arr.totalP) + ' ج.م' : 'كله متظبط',
      actions: '<button class="btn ghost" type="button" data-act="arrears-print">' + UI.icon('print') + '<span class="lbl">طباعة</span></button>',
      body: body
    };
  };

  window.ACT['arrears-print'] = function () {
    var st = S(), arr = C.arrears(st, C.mNow());
    var rows = arr.rows.map(function (r) {
      return '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.phone || '') + '</td>' +
        '<td>' + esc(r.months.map(function (x) { return C.mName(x.month); }).join('، ')) + '</td>' +
        '<td>' + C.fmtP(r.totalP) + '</td></tr>';
    }).join('');
    UI.printHTML('<div class="p-doc"><div class="p-head">' +
      '<div class="p-brand"><b>' + esc(st.settings.centerName || 'السنتر') + '</b><span>' + esc(st.settings.phone || '') + '</span></div>' +
      '<div class="p-kind"><b>كشف المتأخرات</b><span>' + esc(C.fmtDate(C.today())) + '</span></div></div>' +
      '<table class="p-t"><thead><tr><th>الطالب</th><th>التليفون</th><th>الشهور</th><th>المبلغ</th></tr></thead>' +
      '<tbody>' + rows + '</tbody><tfoot><tr><td colspan="3">الإجمالي</td><td>' + C.fmtP(arr.totalP) + '</td></tr></tfoot></table>' +
      '<p class="p-note">لحد ' + esc(C.mLabel(C.mNow())) + ' · ' + arr.count + ' طالب.</p></div>');
  };

  window.ACT['arrears-csv'] = function () {
    var st = S(), arr = C.arrears(st, C.mNow());
    var rows = [['الطالب', 'التليفون', 'عدد الشهور', 'أقدم شهر', 'المبلغ']];
    arr.rows.forEach(function (r) {
      rows.push([r.name, r.phone || '', r.monthsCount, r.oldestMonth || '', C.fmtP(r.totalP)]);
    });
    rows.push(['الإجمالي', '', '', '', C.fmtP(arr.totalP)]);
    UI.downloadCSV('متأخرات-' + C.mNow() + '.csv', rows);
  };

  /* ============================================================
     reports
     ============================================================ */
  window.VIEWS.reports = function (params) {
    var st = S();
    var q = params.q || {};
    var month = C.isMonth(q.m || '') ? q.m : C.mNow();
    var rep = C.monthReport(st, month);
    var series = C.monthSeries(st, month, 6);
    var maxV = Math.max.apply(null, series.map(function (x) { return Math.max(x.collectedP, x.expensesP); }).concat([1]));

    var body = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:16px;flex-wrap:wrap">' +
      '<button class="btn icon sm" type="button" data-act="goto" data-go="#/reports?m=' + C.mAdd(month, -1) + '">' + UI.icon('prev') + '</button>' +
      '<span class="chip active" style="pointer-events:none">' + esc(C.mLabel(month)) + '</span>' +
      '<button class="btn icon sm" type="button" data-act="goto" data-go="#/reports?m=' + C.mAdd(month, 1) + '">' + UI.icon('next') + '</button>' +
      (month !== C.mNow() ? '<button class="btn ghost sm" type="button" data-act="goto" data-go="#/reports">الشهر الحالي</button>' : '') +
      '<div class="btn-row" style="margin-inline-start:auto">' +
        '<button class="btn sm" type="button" data-act="report-csv" data-m="' + month + '">' + UI.icon('down') + ' تصدير</button>' +
        '<button class="btn sm" type="button" data-act="report-print" data-m="' + month + '">' + UI.icon('print') + ' طباعة</button>' +
      '</div></div>';

    body += '<div class="grid g-3 sec">' +
      '<div class="stat tone-brand"><div class="stat-l">' + UI.icon('cash') + ' محصّل نقدًا</div>' +
        '<div class="stat-v">' + UI.money(rep.collectedP) + '</div>' +
        '<div class="stat-h">' + rep.paymentsCount + ' دفعة في الشهر</div></div>' +
      '<div class="stat"><div class="stat-l">' + UI.icon('chart') + ' مستحق الشهر</div>' +
        '<div class="stat-v">' + UI.money(rep.chargedP) + '</div>' +
        '<div class="stat-h">اتسدد منه ' + C.fmtP(rep.allocatedP) + ' · ناقص ' + C.fmtP(rep.remainingP) + '</div></div>' +
      '<div class="stat ' + (rep.arrearsP ? 'tone-bad' : 'tone-ok') + '"><div class="stat-l">' + UI.icon('alert') + ' متأخرات لحد الشهر</div>' +
        '<div class="stat-v">' + UI.money(rep.arrearsP) + '</div>' +
        '<div class="stat-h">' + (month > C.mNow() ? 'لحد النهارده · ' : '') + rep.arrearsStudents + ' طالب</div></div>' +
    '</div>';

    body += '<div class="grid g-2 sec">' +
      '<div class="card"><div class="card-head"><h3>المحصّل والمصروف</h3><span class="card-act card-sub">6 شهور</span></div>' +
        '<div class="card-body"><div class="chart">' +
          series.map(function (x) {
            var h1 = Math.round((x.collectedP / maxV) * 100);
            var h2 = Math.round((x.expensesP / maxV) * 100);
            return '<div class="m" title="' + esc(C.mLabel(x.month)) + ': محصّل ' + C.fmtP(x.collectedP) + ' · مصروف ' + C.fmtP(x.expensesP) + '">' +
              '<div class="pairs"><i class="c" style="height:' + Math.max(1, h1) + '%"></i>' +
              '<i class="e" style="height:' + Math.max(0, h2) + '%"></i></div>' +
              '<span>' + esc(C.mName(x.month)) + '</span></div>';
          }).join('') +
        '</div>' +
        '<div class="row-sub" style="margin-top:10px;gap:14px">' +
          '<span><span style="display:inline-block;width:9px;height:9px;border-radius:3px;background:var(--brand)"></span> محصّل</span>' +
          '<span><span style="display:inline-block;width:9px;height:9px;border-radius:3px;background:var(--line-2)"></span> مصروف</span>' +
        '</div></div></div>' +

      '<div class="card"><div class="card-head"><h3>المصروفات</h3>' +
        '<button class="btn soft sm card-act" type="button" data-act="expense-new" data-m="' + month + '">' + UI.icon('plus') + ' مصروف</button></div>';
    var exps = (st.expenses || []).filter(function (e) { return C.mKey(e.date) === month; })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (!exps.length) {
      body += '<div class="empty" style="padding:22px 16px"><p>مفيش مصروفات مسجلة الشهر ده.</p></div>';
    } else {
      exps.forEach(function (e) {
        body += '<div class="row"><div class="row-main"><b>' + esc(e.category || 'مصروف') + '</b>' +
          '<span class="row-sub">' + esc(C.fmtDateShort(e.date)) + (e.note ? ' · ' + esc(e.note) : '') + '</span></div>' +
          '<div class="row-end"><b class="num">' + C.fmtP(e.amountP) + '</b>' +
          '<button class="btn ghost icon sm" type="button" data-act="expense-del" data-id="' + e.id + '" aria-label="مسح">' + UI.icon('x') + '</button></div></div>';
      });
    }
    body += '<div class="row" style="background:var(--surface-2)"><div class="row-main"><b>الإجمالي</b></div>' +
      '<div class="row-end"><b class="num">' + C.fmtP(rep.expensesP) + '</b></div></div>' +
      '<div class="row" style="background:var(--surface-2)"><div class="row-main"><b>الصافي (محصّل − مصروف)</b></div>' +
      '<div class="row-end"><b class="num" style="color:' + (rep.netP >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + C.fmtP(rep.netP) + '</b></div></div>' +
      '</div></div>';

    body += '<div class="grid g-2">';
    body += '<div class="card"><div class="card-head"><h3>المجموعات</h3></div>';
    if (!rep.byGroup.length) {
      body += '<div class="empty" style="padding:22px 16px"><p>مفيش مجموعات مشتركة الشهر ده.</p></div>';
    } else {
      body += '<div class="tw"><table class="t"><thead><tr><th>المجموعة</th><th class="end">طلاب</th>' +
        '<th class="end">مستحق</th><th class="end">اتسدد</th><th class="end">ناقص</th></tr></thead><tbody>';
      rep.byGroup.forEach(function (g) {
        body += '<tr class="click" data-act="goto" data-go="#/group/' + g.groupId + '">' +
          '<td><b>' + esc(g.name) + '</b></td><td class="end num">' + g.students + '</td>' +
          '<td class="end num">' + C.fmtP(g.chargedP) + '</td>' +
          '<td class="end num">' + C.fmtP(g.allocatedP) + '</td>' +
          '<td class="end num"' + (g.remainingP ? ' style="color:var(--bad)"' : '') + '>' + C.fmtP(g.remainingP) + '</td></tr>';
      });
      body += '</tbody></table></div>';
    }
    body += '</div>';

    body += '<div class="card"><div class="card-head"><h3>الحضور والتحصيل</h3></div><div class="card-body">' +
      '<dl class="kv">' +
        '<dt>حصص متسجل فيها حضور</dt><dd class="num">' + rep.attendance.sessions + '</dd>' +
        '<dt>نسبة الحضور</dt><dd class="num">' + (rep.attendance.ratePct === null ? '—' : rep.attendance.ratePct + '%') + '</dd>' +
        '<dt>غياب</dt><dd class="num">' + rep.attendance.absent + '</dd>' +
        '<dt>كاش</dt><dd class="num">' + C.fmtP(rep.byMethod.cash || 0) + '</dd>' +
        '<dt>محفظة</dt><dd class="num">' + C.fmtP(rep.byMethod.wallet || 0) + '</dd>' +
        '<dt>تحويل بنكي</dt><dd class="num">' + C.fmtP(rep.byMethod.bank || 0) + '</dd>' +
        '<dt>طلاب جدد</dt><dd class="num">' + rep.newStudents + '</dd>' +
        '<dt>طلاب مشتركين</dt><dd class="num">' + rep.activeStudents + '</dd>' +
      '</dl></div></div>';
    body += '</div>';

    return {
      title: 'التقارير',
      sub: C.mLabel(month) + ' · صافي ' + C.fmtP(rep.netP) + ' ج.م',
      actions: '',
      body: body
    };
  };

  window.ACT['report-print'] = function (btn) {
    var st = S(), month = btn.dataset.m || C.mNow();
    var rep = C.monthReport(st, month);
    var rows = rep.byGroup.map(function (g) {
      return '<tr><td>' + esc(g.name) + '</td><td>' + g.students + '</td><td>' + C.fmtP(g.chargedP) + '</td>' +
        '<td>' + C.fmtP(g.allocatedP) + '</td><td>' + C.fmtP(g.remainingP) + '</td></tr>';
    }).join('');
    UI.printHTML('<div class="p-doc"><div class="p-head">' +
      '<div class="p-brand"><b>' + esc(st.settings.centerName || 'السنتر') + '</b><span>' + esc(st.settings.phone || '') + '</span></div>' +
      '<div class="p-kind"><b>تقرير شهر ' + esc(C.mLabel(month)) + '</b><span>' + esc(C.fmtDate(C.today())) + '</span></div></div>' +
      '<table class="p-t"><thead><tr><th>المجموعة</th><th>طلاب</th><th>مستحق</th><th>اتسدد</th><th>ناقص</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<div class="p-tot"><span>محصّل نقدًا</span><b>' + C.fmtP(rep.collectedP) + ' ج.م</b></div>' +
      '<div class="p-tot"><span>مصروفات</span><b>' + C.fmtP(rep.expensesP) + ' ج.م</b></div>' +
      '<div class="p-tot"><span>الصافي</span><b>' + C.fmtP(rep.netP) + ' ج.م</b></div>' +
      '<div class="p-tot"><span>متأخرات لحد الشهر</span><b>' + C.fmtP(rep.arrearsP) + ' ج.م (' + rep.arrearsStudents + ' طالب)</b></div>' +
      '<p class="p-note">الحضور: ' + rep.attendance.sessions + ' حصة · نسبة الحضور ' +
      (rep.attendance.ratePct === null ? '—' : rep.attendance.ratePct + '%') + '.</p></div>');
  };

  window.ACT['report-csv'] = function (btn) {
    var st = S(), month = btn.dataset.m || C.mNow();
    var al = C.allocate(st, C.horizon(st));
    var rows = [['الطالب', 'المجموعة', 'الشهر', 'المستحق', 'المدفوع', 'المتبقي']];
    al.charges.filter(function (c) { return c.month === month; }).forEach(function (c) {
      var s = studentOf(c.studentId);
      var g = st.groups.filter(function (x) { return x.id === c.groupId; })[0];
      rows.push([s ? s.name : '', g ? g.name : '', C.mLabel(month),
        C.fmtP(c.amountP), C.fmtP(c.paidP), C.fmtP(c.amountP - c.paidP)]);
    });
    UI.downloadCSV('تقرير-' + month + '.csv', rows);
  };

  /* expenses */
  window.ACT['expense-new'] = function (btn) {
    var month = btn.dataset.m || C.mNow();
    var cats = ['إيجار', 'مرتبات', 'كهربا ومياه', 'نت', 'صيانة', 'مستلزمات', 'أخرى'];
    UI.modal({
      title: 'مصروف جديد', slim: true,
      body: '<form data-form="expense">' +
        '<label class="field"><span>البند</span><select class="select" name="category">' +
          cats.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>المبلغ (ج.م)</span><div class="money-in"><span class="cur">ج.م</span>' +
          '<input class="input num" name="amount" inputmode="decimal" required></div></label>' +
        '<label class="field"><span>التاريخ</span><input class="input" type="date" name="date" value="' +
          (C.mNow() === month ? C.today() : month + '-01') + '"></label>' +
        '<label class="field"><span>ملاحظة</span><input class="input" name="note" placeholder="اختياري"></label>' +
        '<div class="modal-foot" style="margin:12px -18px -18px;padding:14px 18px">' +
          '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
          '<button class="btn primary" type="submit">حفظ</button></div></form>'
    });
  };

  window.ACT['form:expense'] = function (form) {
    var st = S();
    var amountP = C.toP(form.elements.amount.value);
    if (amountP === null || amountP <= 0) { UI.toast('اكتب مبلغ صحيح', { kind: 'bad' }); return; }
    var date = form.elements.date.value || C.today();
    if (!C.isDate(date)) { UI.toast('التاريخ مش صحيح', { kind: 'bad' }); return; }
    st.expenses.push({
      id: C.uid('ex'), date: date, category: form.elements.category.value,
      amountP: amountP, note: form.elements.note.value.trim()
    });
    UI.closeModal();
    window.App.commit('اتسجل مصروف ' + C.fmtP(amountP) + ' ج.م');
  };

  window.ACT['expense-del'] = function (btn) {
    var st = S();
    var e = st.expenses.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!e) return;
    UI.confirm({ title: 'حذف المصروف', body: 'هيتشال ' + C.fmtP(e.amountP) + ' ج.م من مصروفات الشهر.', ok: 'احذف', danger: true })
      .then(function (yes) {
        if (!yes) return;
        st.expenses = st.expenses.filter(function (x) { return x.id !== e.id; });
        window.App.commit('اتحذف المصروف');
      });
  };

  /* ============================================================
     settings
     ============================================================ */
  window.VIEWS.settings = function () {
    var st = S();
    var set = st.settings;
    var aud = C.audit(st);

    var body = '';

    body += '<div class="grid g-2 sec">' +
      '<div class="card"><div class="card-head"><h3>بيانات السنتر</h3></div><div class="card-body">' +
        '<form data-form="settings">' +
          '<label class="field"><span>اسم السنتر</span><input class="input" name="centerName" value="' + esc(set.centerName || '') + '" placeholder="مثال: سنتر النور"></label>' +
          '<div class="form-2">' +
            '<label class="field"><span>تليفون</span><input class="input num" name="phone" value="' + esc(set.phone || '') + '"></label>' +
            '<label class="field"><span>بداية أرقام الإيصالات</span><input class="input num" name="receiptSeq" inputmode="numeric" value="' + (set.receiptSeq || 0) + '">' +
              '<span class="hint">آخر رقم مستخدم. اللي بعده ' + C.nextReceiptNo(st) + '.</span></label>' +
          '</div>' +
          '<label class="field"><span>يوم التحصيل في الشهر</span><input class="input num" name="dueDay" inputmode="numeric" value="' + C.dueDay(st) + '">' +
            '<span class="hint">شهر ما بيتحولش لمتأخرات غير بعد اليوم ده. المستحق قبل كده اسمه «مستحق»، مش «متأخر».</span></label>' +
          '<label class="field"><span>العنوان</span><input class="input" name="address" value="' + esc(set.address || '') + '"></label>' +
          '<button class="btn primary" type="submit">حفظ البيانات</button>' +
        '</form>' +
      '</div></div>' +

      '<div class="card"><div class="card-head"><h3>المدرسين</h3>' +
        '<button class="btn soft sm card-act" type="button" data-act="teacher-new">' + UI.icon('plus') + ' مدرس</button></div>';
    if (!st.teachers.length) {
      body += '<div class="empty" style="padding:24px 16px"><p>ضيف المدرسين عشان تربطهم بالمجموعات.</p></div>';
    } else {
      st.teachers.forEach(function (t) {
        var groups = st.groups.filter(function (g) { return g.teacherId === t.id; }).length;
        body += '<div class="row"><div class="row-main"><b>' + esc(t.name) + '</b>' +
          '<span class="row-sub">' + esc(t.phone || '') + ' · ' + groups + ' مجموعة</span></div>' +
          '<div class="row-end">' +
            '<button class="btn ghost icon sm" type="button" data-act="teacher-edit" data-id="' + t.id + '" aria-label="تعديل">' + UI.icon('edit') + '</button>' +
            '<button class="btn ghost icon sm" type="button" data-act="teacher-del" data-id="' + t.id + '" aria-label="حذف">' + UI.icon('trash') + '</button>' +
          '</div></div>';
      });
    }
    body += '</div></div>';

    body += '<div class="grid g-2 sec">' +
      '<div class="card"><div class="card-head"><h3>الأمان</h3></div><div class="card-body">' +
        '<form data-form="code">' +
          '<label class="field"><span>الكود الحالي</span><input class="input code-in" type="password" name="old" inputmode="numeric" placeholder="••••"></label>' +
          '<label class="field"><span>أو كلمات الاسترجاع (١٢ كلمة)</span><input class="input" type="text" name="rec" autocomplete="off" spellcheck="false" placeholder="لو ناسي الكود الحالي"></label>' +
          '<div class="form-2">' +
            '<label class="field"><span>كود جديد</span><input class="input code-in" type="password" name="new1" inputmode="numeric" placeholder="••••"></label>' +
            '<label class="field"><span>تأكيد الكود</span><input class="input code-in" type="password" name="new2" inputmode="numeric" placeholder="••••"></label>' +
          '</div>' +
          '<p class="hint" style="margin-bottom:12px">الكود ده بيتطلب كل ما تفتح البرنامج. وهو باب مش تشفير: البيانات على الجهاز ده زي ما هي، وأي حد يعرف يفتح أدوات المتصفح على الجهاز يقدر يقراها. <b>تغيير الكود مش بيغيّر كلمات الاسترجاع</b> — دول بيفضلوا زي ما هم لحد ما تعمل غيرهم.</p>' +
          '<button class="btn" type="submit">تغيير الكود</button>' +
        '</form>' +
        '<div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px">' +
          '<div class="row" style="padding:0 0 12px;border:0">' +
            '<div class="row-main"><b>كلمات الاسترجاع</b>' +
            '<span class="row-sub">' + (set.recoveryHash ? 'متسجل ✓ — لو نسيت الكود هتحتاج الكلمات الـ١٢' : 'مش متسجل — مفيش طريقة ترجع لو نسيت الكود') + '</span></div>' +
            '<div class="row-end"><button class="btn sm ' + (set.recoveryHash ? '' : 'primary') + '" type="button" data-act="recovery-new">' +
              (set.recoveryHash ? 'كلمات استرجاع جديدة' : 'اعمل كلمات استرجاع') + '</button></div></div>' +
          '<label class="field"><span>القفل التلقائي</span>' +
            '<select class="select" data-act="lockmin">' +
              [[0, 'مقفولش'], [5, 'بعد 5 دقايق'], [15, 'بعد ربع ساعة'], [30, 'بعد نص ساعة'], [60, 'بعد ساعة']].map(function (o) {
                return '<option value="' + o[0] + '"' + ((set.lockMin || 0) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
              }).join('') +
            '</select></label>' +
          '<div class="btn-row">' +
            '<button class="btn sm" type="button" data-act="theme">' + UI.icon('moon') + ' الوضع الليلي</button>' +
            '<button class="btn sm" type="button" data-act="lock">' + UI.icon('lock') + ' قفل دلوقتي</button>' +
          '</div>' +
        '</div>' +
      '</div></div>' +

      '<div class="card"><div class="card-head"><h3>النسخ الاحتياطي</h3></div><div class="card-body">' +
        '<p class="card-sub" style="margin-bottom:12px">البيانات محفوظة على الجهاز ده بس، ومفيش سيرفر بيحتفظ بنسخة. الملف اللي بتنزله من هنا هو أمانك الحقيقي: نزّله كل أسبوع، وقبل أي تحديث للمتصفح أو تغيير موبايل.</p>' +
        (set.lastBackupAt ? '<p class="row-sub" style="margin-bottom:10px">آخر نسخة نزلت: ' + esc(C.fmtDate(set.lastBackupAt.slice(0, 10))) + '</p>' : '<p class="row-sub" style="margin-bottom:10px">لسه مفيش نسخة نزلت من الجهاز ده.</p>') +
        '<div class="btn-row" style="margin-bottom:14px">' +
          '<button class="btn primary" type="button" data-act="backup-export">' + UI.icon('down') + ' نزّل نسخة</button>' +
          '<button class="btn" type="button" data-act="backup-import">' + UI.icon('up') + ' استرجع من ملف</button>' +
        '</div>' +
        '<dl class="kv">' +
          '<dt>طلاب</dt><dd class="num">' + st.students.length + '</dd>' +
          '<dt>مجموعات</dt><dd class="num">' + st.groups.length + '</dd>' +
          '<dt>اشتراكات</dt><dd class="num">' + st.enrollments.length + '</dd>' +
          '<dt>دفعات</dt><dd class="num">' + st.payments.length + '</dd>' +
          '<dt>سجلات حضور</dt><dd class="num">' + st.attendance.length + '</dd>' +
        '</dl>' +
        '<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:12px">' +
          '<button class="btn danger sm" type="button" data-act="wipe">' + UI.icon('trash') + ' مسح كل البيانات</button>' +
        '</div>' +
      '</div></div>' +
    '</div>';

    body += '<div class="card"><div class="card-head"><h3>فحص الحسابات</h3>' +
      '<span class="card-act badge ' + (aud.errors ? 'bad' : 'ok') + '">' + (aud.errors ? aud.errors + ' مشكلة' : 'سليم') + '</span></div>' +
      '<div class="card-body">' +
        '<div class="grid g-4" style="margin-bottom:14px">' +
          '<div><div class="stat-l">إجمالي المستحق</div><div class="stat-v" style="font-size:1.1rem">' + UI.money(aud.totals.chargedP) + '</div></div>' +
          '<div><div class="stat-l">موزّع على الشهور</div><div class="stat-v" style="font-size:1.1rem">' + UI.money(aud.totals.paidP) + '</div></div>' +
          '<div><div class="stat-l">أرصدة للطلاب</div><div class="stat-v" style="font-size:1.1rem">' + UI.money(aud.totals.creditP) + '</div></div>' +
          '<div><div class="stat-l">إجمالي الدفعات</div><div class="stat-v" style="font-size:1.1rem">' + UI.money(aud.totals.cashP) + '</div></div>' +
        '</div>' +
        (aud.issues.length
          ? '<ul style="display:grid;gap:6px">' + aud.issues.slice(0, 12).map(function (i) {
              return '<li class="badge ' + (i.level === 'error' ? 'bad' : 'warn') + '" style="height:auto;padding:6px 10px;white-space:normal;justify-content:flex-start">' + esc(i.message) + '</li>';
            }).join('') + '</ul>'
          : '<p class="card-sub">كل دفعة موزعة على شهرها، ومجموع المدفوع + الأرصدة = مجموع الدفعات. الأرقام متفقة.</p>') +
      '</div></div>';

    return {
      title: 'الإعدادات',
      sub: 'البيانات على الجهاز ده',
      actions: '',
      body: body
    };
  };

  window.ACT['form:settings'] = function (form) {
    var st = S();
    st.settings.centerName = form.elements.centerName.value.trim();
    st.settings.phone = form.elements.phone.value.trim();
    st.settings.address = form.elements.address.value.trim();
    var seq = parseInt(form.elements.receiptSeq.value, 10);
    if (!isNaN(seq) && seq >= 0) st.settings.receiptSeq = seq;
    var dd = parseInt(form.elements.dueDay.value, 10);
    st.settings.dueDay = (!isNaN(dd) && dd >= 1 && dd <= 28) ? dd : 5;
    window.App.commit('اتحفظت بيانات السنتر');
  };

  document.addEventListener('change', function (e) {
    if (e.target && e.target.dataset && e.target.dataset.act === 'lockmin') {
      var v = parseInt(e.target.value, 10);
      S().settings.lockMin = v;
      window.App.save();
      UI.toast(v ? 'هيتقفل بعد ' + v + ' دقيقة من غير استخدام' : 'القفل التلقائي مقفول', { kind: 'ok' });
    }
  });

  /* teachers */
  function teacherForm(t) {
    t = t || {};
    return '<form data-form="teacher" data-id="' + esc(t.id || '') + '">' +
      '<label class="field"><span>اسم المدرس</span><input class="input" name="name" required value="' + esc(t.name || '') + '"></label>' +
      '<label class="field"><span>التليفون</span><input class="input num" name="phone" inputmode="tel" value="' + esc(t.phone || '') + '"></label>' +
      '<div class="modal-foot" style="margin:12px -18px -18px;padding:14px 18px">' +
        '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
        '<button class="btn primary" type="submit">حفظ</button></div></form>';
  }
  window.ACT['teacher-new'] = function () { UI.modal({ title: 'مدرس جديد', slim: true, body: teacherForm(null) }); };
  window.ACT['teacher-edit'] = function (btn) {
    var t = S().teachers.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (t) UI.modal({ title: 'تعديل المدرس', slim: true, body: teacherForm(t) });
  };
  window.ACT['form:teacher'] = function (form) {
    var st = S();
    var name = form.elements.name.value.trim();
    if (!name) { UI.toast('اكتب اسم المدرس', { kind: 'bad' }); return; }
    var id = form.dataset.id;
    if (id) {
      var t = st.teachers.filter(function (x) { return x.id === id; })[0];
      if (t) { t.name = name; t.phone = form.elements.phone.value.trim(); }
    } else {
      st.teachers.push({ id: C.uid('tc'), name: name, phone: form.elements.phone.value.trim() });
    }
    UI.closeModal();
    window.App.commit('اتحفظ المدرس');
  };
  window.ACT['teacher-del'] = function (btn) {
    var st = S();
    var t = st.teachers.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!t) return;
    var used = st.groups.filter(function (g) { return g.teacherId === t.id; });
    if (used.length) {
      UI.toast('المدرس ده مربوط بـ ' + used.length + ' مجموعة. غيّر المدرس فيهم الأول.', { kind: 'bad', ms: 5000 });
      return;
    }
    UI.confirm({ title: 'حذف المدرس', body: 'هيتشال ' + t.name + ' من القائمة.', ok: 'احذف', danger: true }).then(function (yes) {
      if (!yes) return;
      st.teachers = st.teachers.filter(function (x) { return x.id !== t.id; });
      window.App.commit('اتحذف المدرس');
    });
  };

  /* code change */
  window.ACT['form:code'] = function (form) {
    var old = form.elements.old.value.trim();
    var rec = (form.elements.rec && form.elements.rec.value || '').trim();
    var n1 = form.elements.new1.value.trim();
    var n2 = form.elements.new2.value.trim();
    if (!old && !rec) { UI.toast('اكتب الكود الحالي أو كلمات الاسترجاع', { kind: 'bad' }); return; }
    if (!/^\d{4,12}$/.test(n1)) { UI.toast('الكود الجديد لازم يكون من 4 لـ 12 رقم', { kind: 'bad' }); return; }
    if (n1 !== n2) { UI.toast('الكود الجديد مش زي التأكيد', { kind: 'bad' }); return; }
    /* زي الدواجن بالظبط: الكود القديم أو كلمات الاسترجاع — عشان اللي ناسي
       الكود يقدر يغيّره من غير ما يمشي على مسار «نسيت الكود» كله */
    (old ? window.App.verifyCode(old) : Promise.resolve(false)).then(function (okv) {
      if (okv) return true;
      if (!rec) return false;
      return window.App.checkRecovery(rec);
    }).then(function (ok) {
      if (!ok) { UI.toast('الكود القديم أو كلمات الاسترجاع غلط', { kind: 'bad' }); return; }
      return window.App.setCode(n1).then(function () {
        UI.toast('اتغير الكود. كلمات الاسترجاع زي ما هي.', { kind: 'ok', ms: 7000 });
        form.reset();
      });
    });
  };

  /* backup */
  window.ACT['backup-export'] = function () {
    var st = S();
    var name = 'madar-backup-' + C.today() + '.json';
    UI.download(name, JSON.stringify(st, null, 1), 'application/json');
    st.settings.lastBackupAt = new Date().toISOString();
    window.App.save();
    UI.toast('نزلت النسخة: ' + name, { kind: 'ok', ms: 5000 });
  };

  window.ACT['backup-import'] = function () {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json';
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var data;
        try { data = JSON.parse(String(r.result)); } catch (e) { UI.toast('الملف مش صالح', { kind: 'bad' }); return; }
        if (!data || typeof data !== 'object' || !Array.isArray(data.students) || !Array.isArray(data.payments) || !data.settings) {
          UI.toast('الملف ده مش نسخة احتياطية من البرنامج', { kind: 'bad' });
          return;
        }
        var counts = (data.students || []).length + ' طالب، ' + (data.payments || []).length + ' دفعة';
        /* النسخة بترجّع معاها الكود وكلمات الاسترجاع اللي كانت وقت أخذها.
           العميل اللي بيسترجع غالباً مش حافظ حاجة، فلازم يعرف ده قبل ما يوافق. */
        var hasRec = !!(data.settings && data.settings.recoveryHash);
        var warn = hasRec
          ? ' وكمان الكود وكلمات الاسترجاع هيرجعوا زي ما كانوا في النسخة — لو مش فاكرهم، هتحتاج النسخة تاني.'
          : ' والكود هيرجع لكود النسخة، والنسخة دي مش فيها كلمات استرجاع — لو مش فاكر كود النسخة، هتحتاج النسخة تاني.';
        UI.confirm({
          title: 'استرجاع نسخة',
          body: 'الملف فيه ' + counts + '. الاسترجاع هيمسح البيانات الحالية ويحل محلها.' + warn,
          ok: 'استرجع', danger: true
        }).then(function (yes) {
          if (!yes) return;
          window.App.replace(data);
          UI.toast(hasRec
            ? 'تم الاسترجاع — الكود وكلمات الاسترجاع بقوا بتوع النسخة. لو مش فاكرهم، هتحتاج النسخة تاني.'
            : 'تم الاسترجاع — الكود بقى بتاع النسخة. لو مش فاكره، هتحتاج النسخة تاني.',
            { kind: 'ok', ms: 9000 });
        });
      };
      r.readAsText(f);
    });
    inp.click();
  };

  window.ACT['recovery-new'] = function () {
    UI.confirm({
      title: 'كلمات استرجاع جديدة',
      body: 'هنطلع ١٢ كلمة جديدة وتكتبهم على ورق. الكلمات القديمة هتبطل تشتغل. ده مش كود الدخول — كود الدخول بيتغيّر من «تغيير الكود» فوق.',
      ok: 'اطلع الكلمات'
    }).then(function (yes) {
      if (!yes) return;
      var words = window.App.makePhrase();
      UI.modal({
        title: 'كلمات الاسترجاع',
        slim: true,
        body: '<p class="card-sub" style="margin-bottom:10px">اكتبهم على ورق دلوقتي. هيظهروا مرة واحدة بس، ومتحفظهمش في صورة ولا تبعتهم لحد — أي حد يشوفهم يقدر يفتح البرنامج.</p>' +
          '<div class="phrase">' + words.map(function (w, i) {
            return '<span><i>' + (i + 1) + '</i>' + esc(w) + '</span>';
          }).join('') + '</div>',
        foot: '<button class="btn primary" type="button" data-act="recovery-save">كتبتهم</button>'
      });
      window._newWords = words;
    });
  };
  window.ACT['recovery-save'] = function () {
    var words = window._newWords;
    if (!words) return;
    window.App.setRecovery(words).then(function () {
      window._newWords = null;
      UI.closeModal();
      window.App.commit('اتسجل كود استرجاع جديد');
    });
  };

  window.ACT['wipe'] = function () {
    UI.confirm({
      title: 'مسح كل البيانات',
      body: 'هيتشال كل حاجة: الطلاب، المجموعات، الاشتراكات، الدفعات، والحضور. الخطوة دي مش بترجع، ومفيش استرجاع إلا من نسخة احتياطية عندك.',
      ok: 'امسح كل حاجة', danger: true
    }).then(function (yes) {
      if (!yes) return;
      window.App.wipe();
    });
  };
})();
