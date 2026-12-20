/* ============================================================
   MADAR — views-main.js
   The dashboard, the students list, and one student's whole file.
   Every number here comes from MADAR (core.js); nothing is added
   up in this file.
   ============================================================ */
window.VIEWS = window.VIEWS || {};
window.ACT = window.ACT || {};

(function () {
  'use strict';
  var C = window.MADAR, UI = window.UI, esc = UI.esc;
  function S() { return window.App.S; }
  function go(h) { window.App.go(h); }

  function monthNow() { return C.mNow(); }

  function studentName(id) {
    var s = S().students.filter(function (x) { return x.id === id; })[0];
    return s ? s.name : '—';
  }
  function groupOf(id) {
    return S().groups.filter(function (x) { return x.id === id; })[0] || null;
  }
  function enrollmentsOf(id) {
    return C.enrollmentsOf(S(), id);
  }
  function groupsOfStudent(id, month) {
    return enrollmentsOf(id).filter(function (e) { return C.enrollmentCovers(e, month || monthNow()); });
  }
  function studentArrears(id) {
    var acc = C.studentAccount(S(), id);
    return acc;
  }

  /* ============================================================
     home
     ============================================================ */
  window.VIEWS.home = function () {
    var st = S();
    var m = monthNow();
    var rep = C.monthReport(st, m);
    var arr = C.arrears(st, m);
    var hasGroups = st.groups.length > 0;

    var body = '';

    if (!hasGroups) {
      body += '<div class="card pad" style="margin-bottom:18px">' +
        '<div class="sec-title"><span class="dot"></span><h2>أول خطوة: اعمل مجموعة</h2></div>' +
        '<p class="card-sub" style="margin-bottom:14px">المجموعة هي اللي بتحدد سعر الشهر ومواعيد الحصة. بعدها تضيف الطلاب عليها، والاشتراك بيتحسب لوحده كل شهر.</p>' +
        '<div class="btn-row"><button class="btn primary" type="button" data-act="group-new">' + UI.icon('plus') + ' مجموعة جديدة</button>' +
        '<button class="btn" type="button" data-act="student-new">' + UI.icon('users') + ' طالب جديد</button></div></div>';
    }

    var bk = st.settings.lastBackupAt ? new Date(st.settings.lastBackupAt) : null;
    var bkDays = bk ? Math.floor((Date.now() - bk.getTime()) / 86400000) : null;
    if (!bk || bkDays >= 7) {
      body += '<div class="card" style="margin-bottom:14px"><div class="row">' +
        '<div class="row-main"><span class="row-sub">' +
          (bk ? 'آخر نسخة احتياطية من ' + bkDays + ' يوم — البيانات على الجهاز ده بس' : 'لسه مفيش نسخة احتياطية من الشغل ده') +
        '</span></div>' +
        '<div class="row-end"><button class="btn soft sm" type="button" data-act="backup-export">' + UI.icon('down') + ' نزّل نسخة</button></div>' +
        '</div></div>';
    }

    var pct = rep.chargedP > 0 ? Math.round((rep.allocatedP / rep.chargedP) * 100) : 0;
    var attTxt = rep.attendance.ratePct === null ? 'لسه' : rep.attendance.ratePct + '%';

    body += '<div class="grid dash-top">' +
      '<div class="hero">' +
        '<div class="hero-l">' + UI.icon('cash') + ' محصّل ' + esc(C.mLabel(m)) + ' نقدًا</div>' +
        '<div class="hero-v">' + C.fmtP(rep.collectedP) + '<small>ج.م</small></div>' +
        '<div class="hero-h">' + rep.paymentsCount + ' دفعة · صافي بعد المصروفات: ' + C.fmtP(rep.netP) + ' ج.م</div>' +
        '<div class="hero-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="hero-foot">' +
          '<span>اتسدد من مستحق الشهر: <b>' + C.fmtP(rep.allocatedP) + '</b></span>' +
          '<span>الباقي: <b>' + C.fmtP(rep.remainingP) + '</b></span>' +
        '</div>' +
      '</div>' +
      todayCard() +
    '</div>';

    body += '<div class="grid g-4" style="margin-top:14px">' +
      '<div class="stat"><div class="stat-l">' + UI.icon('chart') + ' مستحق الشهر</div>' +
        '<div class="stat-v">' + UI.money(rep.chargedP) + '</div>' +
        '<div class="stat-h">' + rep.activeStudents + ' طالب مشترك</div></div>' +
      '<div class="stat ' + (arr.totalP > 0 ? 'tone-bad' : 'tone-ok') + '"><div class="stat-l">' + UI.icon('alert') + ' متأخرات</div>' +
        '<div class="stat-v">' + UI.money(arr.totalP) + '</div>' +
        '<div class="stat-h">' + (arr.count ? arr.count + ' طالب عليهم فلوس' : 'مفيش متأخرات') + '</div></div>' +
      '<div class="stat"><div class="stat-l">' + UI.icon('users') + ' طلاب مسجلين</div>' +
        '<div class="stat-v num">' + st.students.length + '</div>' +
        '<div class="stat-h">' + st.groups.length + ' مجموعة · ' + (rep.newStudents ? rep.newStudents + ' جديد الشهر ده' : 'مفيش جدد الشهر ده') + '</div></div>' +
      '<div class="stat"><div class="stat-l">' + UI.icon('check') + ' حضور الشهر</div>' +
        '<div class="stat-v num">' + attTxt + '</div>' +
        '<div class="stat-h">' + rep.attendance.sessions + ' حصة · ' + rep.attendance.absent + ' غياب</div></div>' +
    '</div>';

    body += '<div class="grid g-2" style="margin-top:14px">' +
      recentCard() + owingCard() +
    '</div>';

    return {
      title: 'الرئيسية',
      sub: UI.todayLabel() + ' · ' + esc(st.settings.centerName || 'سنترك'),
      actions: '<button class="btn soft" type="button" data-act="goto" data-go="#/attendance">' + UI.icon('check') + '<span class="lbl">تحضير</span></button>' +
        '<button class="btn primary" type="button" data-act="pay-new">' + UI.icon('plus') + '<span class="lbl">دفعة جديدة</span></button>',
      body: body
    };
  };

  function todayCard() {
    var st = S(), today = C.today(), dow = C.dayOf(today);
    var groups = st.groups.filter(function (g) {
      return g.active !== false && (g.sessions || []).some(function (s) { return +s.d === dow; });
    });
    var html = '<div class="card"><div class="card-head"><h3>حصص النهارده</h3>' +
      '<span class="card-act badge">' + esc(C.DAYS_AR[dow]) + '</span></div>';
    if (!groups.length) {
      html += '<div class="empty" style="padding:24px 16px">' + UI.icon('check') +
        '<b>مفيش حصص النهارده</b><p>يوم راحة.</p></div>';
    } else {
      html += '<div class="today-list">';
      groups.forEach(function (g) {
        var students = C.studentsOfGroup(st, g.id);
        var done = (st.attendance || []).some(function (a) { return a.groupId === g.id && a.date === today; });
        html += '<div class="row click" data-act="goto" data-go="#/attendance?g=' + g.id + '&d=' + today + '">' +
          '<span class="time-pill">' + esc(C.groupTimeLabel(g) || '—') + '</span>' +
          '<div class="row-main"><b>' + esc(g.name) + '</b>' +
            '<span class="row-sub">' + students.length + ' طالب' + (g.room ? ' · ' + esc(g.room) : '') + '</span></div>' +
          '<div class="row-end">' + (done ? '<span class="badge ok dot">اتحضر</span>' : '<span class="badge warn dot">مستني</span>') + '</div>' +
        '</div>';
      });
      html += '</div>';
    }
    return html + '</div>';
  }

  function owingCard() {
    var st = S();
    var arr = C.arrears(st, C.mNow());
    var html = '<div class="card"><div class="card-head"><h3>أكبر المتأخرات</h3>' +
      '<button class="btn ghost sm card-act" type="button" data-act="goto" data-go="#/arrears">الكل</button></div>';
    if (!arr.rows.length) {
      html += '<div class="empty" style="padding:24px 16px">' + UI.icon('check') +
        '<b>مفيش متأخرات</b><p>كل الطلاب متظبطين.</p></div>';
    } else {
      arr.rows.slice(0, 5).forEach(function (r) {
        html += '<div class="row">' +
          UI.avatar(r.name, 'sm') +
          '<div class="row-main"><b>' + esc(r.name) + '</b>' +
            '<span class="row-sub">' + r.monthsCount + ' شهر · من ' + esc(C.mName(r.oldestMonth)) + '</span></div>' +
          '<div class="row-end"><b class="num" style="color:var(--bad)">' + C.fmtP(r.totalP) + '</b>' +
            '<button class="btn ghost icon sm" type="button" data-act="student-wa" data-id="' + r.studentId + '" aria-label="تذكير">' + UI.icon('wa') + '</button></div></div>';
      });
    }
    return html + '</div>';
  }

  function recentCard() {
    var st = S();
    var pays = st.payments.filter(function (p) { return !p.voided; })
      .sort(function (a, b) { return a.date === b.date ? (b.no || 0) - (a.no || 0) : (a.date < b.date ? 1 : -1); })
      .slice(0, 5);
    var html = '<div class="card"><div class="card-head"><h3>آخر الدفعات</h3>' +
      '<button class="btn ghost sm card-act" type="button" data-act="goto" data-go="#/payments">الكل</button></div>';
    if (!pays.length) {
      html += '<div class="empty" style="padding:24px 16px">' + UI.icon('wallet') +
        '<b>لسه مفيش دفعات</b><p>أول ما تسجل دفعة هتلاقيها هنا.</p></div>';
    } else {
      html += '<div>';
      pays.forEach(function (p) {
        html += '<div class="row click" data-act="goto" data-go="#/student/' + p.studentId + '">' +
          UI.avatar(studentName(p.studentId), 'sm') +
          '<div class="row-main"><b>' + esc(studentName(p.studentId)) + '</b>' +
          '<span class="row-sub">' + esc(C.fmtDateShort(p.date)) + ' · إيصال ' + esc(p.no) + '</span></div>' +
          '<div class="row-end"><b class="num">' + C.fmtP(p.amountP) + '</b></div></div>';
      });
      html += '</div>';
    }
    return html + '</div>';
  }

  /* ============================================================
     students list
     ============================================================ */
  window.VIEWS.students = function (params) {
    var st = S(), m = monthNow();
    var term = (window.App.ui.term || '').trim();
    var filter = window.App.ui.filter || 'all';

    var rows = st.students.map(function (s) {
      var acc = C.studentAccount(st, s.id);
      var gs = groupsOfStudent(s.id, m);
      var anyGroup = enrollmentsOf(s.id).length > 0;
      return {
        s: s, arrearsP: acc.arrearsP, creditP: acc.creditP, groups: gs,
        active: gs.length > 0, anyGroup: anyGroup, nextDue: acc.rows.filter(function (r) { return r.dueP > 0 && !r.future; })[0]
      };
    });

    if (term) {
      var t = term.toLowerCase();
      rows = rows.filter(function (r) {
        return (r.s.name || '').toLowerCase().indexOf(t) >= 0 ||
          (r.s.phone || '').indexOf(t) >= 0 ||
          (r.s.guardianPhone || '').indexOf(t) >= 0 ||
          (r.s.guardian || '').toLowerCase().indexOf(t) >= 0 ||
          (r.s.school || '').toLowerCase().indexOf(t) >= 0;
      });
    }
    if (filter === 'owing') rows = rows.filter(function (r) { return r.arrearsP > 0; });
    if (filter === 'active') rows = rows.filter(function (r) { return r.active; });
    if (filter === 'idle') rows = rows.filter(function (r) { return !r.active; });

    rows.sort(function (a, b) {
      if ((b.arrearsP > 0) !== (a.arrearsP > 0)) return b.arrearsP > 0 ? 1 : -1;
      if (b.arrearsP !== a.arrearsP) return b.arrearsP - a.arrearsP;
      return a.s.name.localeCompare(b.s.name, 'ar');
    });

    var owingCount = st.students.filter(function (s) { return C.studentAccount(st, s.id).arrearsP > 0; }).length;

    var body = '<div class="chips" style="margin-bottom:14px">' +
      chip('all', 'الكل', st.students.length, filter) +
      chip('owing', 'عليهم متأخرات', owingCount, filter) +
      chip('active', 'مشتركين', st.students.filter(function (s) { return groupsOfStudent(s.id, m).length; }).length, filter) +
      chip('idle', 'مش مشتركين', st.students.filter(function (s) { return !groupsOfStudent(s.id, m).length; }).length, filter) +
      '</div>';

    if (!st.students.length) {
      body += '<div class="card"><div class="empty">' + UI.icon('users') +
        '<b>مفيش طلاب لسه</b><p>ضيف أول طالب، وبعدها اشتركه في مجموعة عشان الاشتراك الشهري يبدأ يتحسب.</p>' +
        '<button class="btn primary" type="button" data-act="student-new">' + UI.icon('plus') + ' طالب جديد</button></div></div>';
    } else if (!rows.length) {
      body += '<div class="card"><div class="empty">' + UI.icon('search') +
        '<b>مفيش نتايج</b><p>جرّب اسم تاني أو غيّر الفلتر.</p></div></div>';
    } else {
      body += '<div class="card"><div class="tw"><table class="t"><thead><tr>' +
        '<th>الطالب</th><th class="hide-sm">المجموعات</th><th class="hide-sm">ولي الأمر</th>' +
        '<th class="end">عليه</th><th class="end"></th>' +
        '</tr></thead><tbody>';
      rows.forEach(function (r) {
        var gNames = r.groups.map(function (e) {
          var g = groupOf(e.groupId);
          return g ? g.name : '—';
        }).join(' · ');
        body += '<tr class="click" data-act="goto" data-go="#/student/' + r.s.id + '">' +
          '<td><div class="t-name">' + UI.avatar(r.s.name, 'sm') +
            '<div><b>' + esc(r.s.name) + '</b>' +
            '<div class="row-sub">' + (r.s.grade ? esc(r.s.grade) : '') +
            (r.active ? '' : (r.anyGroup ? ' <span class="badge">موقوف</span>' : ' <span class="badge">مش مشترك</span>')) + '</div></div></div></td>' +
          '<td class="hide-sm">' + (gNames ? '<span class="row-sub">' + esc(gNames) + '</span>' : '<span class="muted">—</span>') + '</td>' +
          '<td class="hide-sm"><span class="row-sub">' + esc(r.s.guardian || '—') +
            (r.s.guardianPhone ? ' · <span class="num">' + esc(r.s.guardianPhone) + '</span>' : '') + '</span></td>' +
          '<td class="end">' + (r.arrearsP > 0
            ? '<span class="badge bad">' + C.fmtP(r.arrearsP) + '</span>'
            : (r.creditP > 0 ? '<span class="badge ok">رصيد ' + C.fmtP(r.creditP) + '</span>' : '<span class="badge ok dot">منتظم</span>')) + '</td>' +
          '<td class="end"><button class="btn ghost icon sm" type="button" data-act="student-edit" data-id="' + r.s.id + '" aria-label="تعديل">' + UI.icon('edit') + '</button></td>' +
        '</tr>';
      });
      body += '</tbody></table></div></div>';
    }

    return {
      title: 'الطلاب',
      sub: st.students.length + ' طالب مسجل',
      actions: '<input class="input" id="stuSearch" type="search" placeholder="ابحث باسم أو رقم" value="' + esc(term) + '" autocomplete="off" style="height:38px;max-width:210px">' +
        (term ? '<button class="btn sm ghost" type="button" data-act="stu-clear">امسح البحث</button>' : '') +
        '<button class="btn primary" type="button" data-act="student-new">' + UI.icon('plus') + '<span class="lbl">طالب جديد</span></button>',
      body: body
    };
  };

  function chip(key, label, count, current) {
    return '<button class="chip' + (current === key ? ' active' : '') + '" type="button" data-act="filter" data-k="' + key + '">' +
      esc(label) + ' <span class="n">' + count + '</span></button>';
  }

  window.ACT.filter = function (btn) {
    window.App.ui.filter = btn.dataset.k;
    window.App.render();
  };

  /* ============================================================
     one student
     ============================================================ */
  window.VIEWS.student = function (params) {
    var st = S(), id = params.id;
    var s = st.students.filter(function (x) { return x.id === id; })[0];
    if (!s) return { title: 'الطالب', body: '<div class="card pad">الطالب مش موجود. <a href="#/students">رجوع للطلاب</a></div>' };

    var acc = studentArrears(id);
    var enrs = enrollmentsOf(id);
    var m = monthNow();
    var att = C.attendanceStats(st, '2000-01-01', '2099-12-31');
    var mine = att.perStudent[id] || { present: 0, absent: 0, late: 0, excused: 0 };
    var marked = mine.present + mine.absent + mine.late + mine.excused;
    var rate = marked ? Math.round(((mine.present + mine.late) / marked) * 1000) / 10 : null;

    var body = '';

    /* header card */
    body += '<div class="card pad" style="margin-bottom:16px">' +
      '<div class="stu-head">' +
        '<div class="who">' + UI.avatar(s.name, 'lg') +
          '<div><h2>' + esc(s.name) + '</h2>' +
          '<div class="stu-meta">' +
            (s.grade ? '<span>' + esc(s.grade) + '</span>' : '') +
            (s.school ? '<span>' + esc(s.school) + '</span>' : '') +
            (s.phone ? '<span>' + UI.icon('phone') + '<span class="num">' + esc(s.phone) + '</span></span>' : '') +
          '</div></div>' +
        '</div>' +
        '<div class="stu-acts">' +
          '<button class="btn primary" type="button" data-act="pay-new" data-id="' + s.id + '">' + UI.icon('plus') + ' دفعة</button>' +
          '<button class="btn" type="button" data-act="student-edit" data-id="' + s.id + '">' + UI.icon('edit') + ' تعديل</button>' +
          '<button class="btn ghost icon" type="button" data-act="student-menu" data-id="' + s.id + '" aria-label="المزيد">' + UI.icon('dots') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid g-4" style="margin-top:16px">' +
        '<div class="stat" style="box-shadow:none"><div class="stat-l">إجمالي المستحق</div><div class="stat-v">' + UI.money(acc.chargedP) + '</div></div>' +
        '<div class="stat" style="box-shadow:none"><div class="stat-l">إجمالي المدفوع</div><div class="stat-v">' + UI.money(acc.paidP) + '</div></div>' +
        '<div class="stat" style="box-shadow:none"><div class="stat-l">عليه دلوقتي</div><div class="stat-v ' + (acc.arrearsP > 0 ? 'bad' : '') + '" style="color:' + (acc.arrearsP > 0 ? 'var(--bad)' : 'var(--ok)') + '">' + UI.money(acc.arrearsP) + '</div></div>' +
        '<div class="stat" style="box-shadow:none"><div class="stat-l">' + (acc.creditP > 0 ? 'رصيد له' : 'الحضور') + '</div>' +
          '<div class="stat-v">' + (acc.creditP > 0 ? UI.money(acc.creditP) : (rate === null ? '<span class="num">—</span>' : '<span class="num">' + rate + '%</span>')) + '</div></div>' +
      '</div>' +
    '</div>';

    /* statement */
    body += '<div class="card sec"><div class="card-head"><h3>كشف الحساب</h3>' +
      '<div class="card-act">' +
        '<button class="btn ghost sm" type="button" data-act="student-print" data-id="' + s.id + '">' + UI.icon('print') + ' طباعة</button>' +
        '<button class="btn ghost sm" type="button" data-act="student-wa" data-id="' + s.id + '">' + UI.icon('wa') + ' تذكير</button>' +
      '</div></div>';
    if (!acc.rows.length) {
      body += '<div class="empty" style="padding:26px 16px">' + UI.icon('groups') +
        '<b>مفيش اشتراك لسه</b><p>لما تشترك الطالب في مجموعة، الشهور هتظهر هنا بالسعر المستحق والمدفوع.</p>' +
        '<button class="btn soft" type="button" data-act="enroll-new" data-id="' + s.id + '">' + UI.icon('plus') + ' اشترك في مجموعة</button></div>';
    } else {
      body += '<div class="tw"><table class="t stmt"><thead><tr>' +
        '<th class="c-m">الشهر</th><th class="hide-sm">المجموعات</th>' +
        '<th class="end c-c">المستحق</th><th class="end c-p hide-sm">المدفوع</th>' +
        '<th class="end c-d">المتبقي</th><th class="end c-s">الحالة</th></tr></thead><tbody>';
      acc.rows.forEach(function (r) {
        var gnames = r.groups.map(function (g) {
          var gg = groupOf(g.groupId); return gg ? gg.name : '—';
        }).join(' · ');
        var stt = r.dueP === 0 ? '<span class="badge ok dot">مدفوع</span>'
          : r.paidP > 0 ? '<span class="badge warn dot">جزئي</span>'
          : r.future ? '<span class="badge">جاي</span>'
          : '<span class="badge bad dot">غير مدفوع</span>';
        body += '<tr>' +
          '<td class="c-m"><b>' + esc(C.mLabel(r.month)) + '</b></td>' +
          '<td class="hide-sm"><span class="row-sub">' + esc(gnames) + '</span></td>' +
          '<td class="end num c-c">' + C.fmtP(r.chargedP) + '</td>' +
          '<td class="end num c-p hide-sm">' + C.fmtP(r.paidP) + '</td>' +
          '<td class="end num c-d"' + (r.dueP > 0 ? ' style="color:var(--bad);font-weight:700"' : '') + '>' + C.fmtP(r.dueP) + '</td>' +
          '<td class="end c-s">' + stt + '</td>' +
        '</tr>';
      });
      body += '</tbody><tfoot><tr><td class="c-m">الإجمالي</td><td class="hide-sm"></td>' +
        '<td class="end num c-c">' + C.fmtP(acc.chargedP) + '</td>' +
        '<td class="end num c-p hide-sm">' + C.fmtP(acc.paidP) + '</td>' +
        '<td class="end num c-d">' + C.fmtP(acc.arrearsP) + '</td><td class="c-s"></td></tr></tfoot></table></div>';
    }
    body += '</div>';

    /* enrollments */
    body += '<div class="card sec"><div class="card-head"><h3>المجموعات</h3>' +
      '<div class="card-act"><button class="btn soft sm" type="button" data-act="enroll-new" data-id="' + s.id + '">' + UI.icon('plus') + ' اشتراك</button></div></div>';
    if (!enrs.length) {
      body += '<div class="empty" style="padding:22px 16px"><p>مشترك في ولا مجموعة.</p></div>';
    } else {
      body += '<div class="tw"><table class="t"><thead><tr><th>المجموعة</th><th class="hide-sm">من</th><th class="hide-sm">لحد</th>' +
        '<th class="end">السعر/شهر</th><th class="end"></th></tr></thead><tbody>';
      enrs.forEach(function (e) {
        var g = groupOf(e.groupId);
        var active = C.enrollmentCovers(e, m);
        body += '<tr>' +
          '<td><b>' + esc(g ? g.name : '—') + '</b>' + (active ? '' : ' <span class="badge">منتهي</span>') + '</td>' +
          '<td class="num hide-sm">' + esc(C.mLabel(e.fromMonth)) + '</td>' +
          '<td class="num hide-sm">' + (e.toMonth ? esc(C.mLabel(e.toMonth)) : '<span class="muted">مفتوح</span>') + '</td>' +
          '<td class="end num">' + C.fmtP(C.priceFor(e, m)) + '</td>' +
          '<td class="end"><button class="btn ghost icon sm" type="button" data-act="enroll-menu" data-id="' + e.id + '" aria-label="خيارات">' + UI.icon('dots') + '</button></td>' +
        '</tr>';
      });
      body += '</tbody></table></div>';
    }
    body += '</div>';

    /* payments */
    body += '<div class="card sec"><div class="card-head"><h3>المدفوعات</h3>' +
      '<span class="card-act badge">' + acc.payments.length + ' دفعة</span></div>';
    if (!acc.payments.length && !acc.voidedPayments.length) {
      body += '<div class="empty" style="padding:22px 16px"><p>لسه مفيش دفعات.</p></div>';
    } else {
      body += '<div>';
      acc.payments.forEach(function (p) {
        var cover = p.parts.map(function (x) { return C.mLabel(x.month); });
        body += '<div class="row">' +
          '<span class="badge info">#' + esc(p.no) + '</span>' +
          '<div class="row-main"><b class="num">' + C.fmtP(p.amountP) + ' ج.م</b>' +
            '<span class="row-sub">' + esc(C.fmtDate(p.date)) + ' · ' + methodLabel(p.method) +
            (cover.length ? ' · ' + esc(cover.join('، ')) : '') + '</span></div>' +
          '<div class="row-end">' +
            '<button class="btn ghost icon sm" type="button" data-act="receipt-show" data-id="' + p.id + '" aria-label="الإيصال">' + UI.icon('print') + '</button>' +
            '<button class="btn ghost icon sm" type="button" data-act="payment-void" data-id="' + p.id + '" aria-label="إلغاء">' + UI.icon('x') + '</button>' +
          '</div></div>';
      });
      acc.voidedPayments.forEach(function (p) {
        body += '<div class="row" style="opacity:.6"><span class="badge">ملغي</span>' +
          '<div class="row-main"><b class="num" style="text-decoration:line-through">' + C.fmtP(p.amountP) + ' ج.م</b>' +
          '<span class="row-sub">' + esc(C.fmtDate(p.date)) + ' · ' + esc(p.voidReason || 'ملغي') + '</span></div></div>';
      });
      body += '</div>';
    }
    body += '</div>';

    /* attendance */
    body += '<div class="card sec"><div class="card-head"><h3>الحضور</h3>' +
      '<span class="card-act badge">' + (rate === null ? 'لسه' : rate + '%') + '</span></div>' +
      '<div class="card-body"><div class="grid g-4">' +
        '<div><div class="stat-l">حاضر</div><div class="stat-v num">' + mine.present + '</div></div>' +
        '<div><div class="stat-l">متأخر</div><div class="stat-v num">' + mine.late + '</div></div>' +
        '<div><div class="stat-l">غايب</div><div class="stat-v num" style="color:var(--bad)">' + mine.absent + '</div></div>' +
        '<div><div class="stat-l">بعذر</div><div class="stat-v num">' + mine.excused + '</div></div>' +
      '</div>' + (s.note ? '<p class="card-sub" style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px">ملاحظات: ' + esc(s.note) + '</p>' : '') +
      '</div></div>';

    return {
      title: s.name,
      sub: 'ملف الطالب',
      actions: '<button class="btn ghost" type="button" data-act="goto" data-go="#/students">' + UI.icon('next') + '<span class="lbl">الطلاب</span></button>',
      body: body
    };
  };

  function methodLabel(m) {
    return m === 'cash' ? 'كاش' : m === 'wallet' ? 'محفظة' : m === 'bank' ? 'تحويل' : 'أخرى';
  }
  window.methodLabel = methodLabel;

  /* ============================================================
     student form
     ============================================================ */
  function studentForm(s) {
    s = s || {};
    return '<form data-form="student" data-id="' + esc(s.id || '') + '">' +
      '<label class="field"><span>اسم الطالب</span>' +
        '<input class="input" name="name" required value="' + esc(s.name || '') + '" placeholder="مثال: أحمد سامي"></label>' +
      '<div class="form-2">' +
        '<label class="field"><span>الصف / السنة</span>' +
          '<input class="input" name="grade" value="' + esc(s.grade || '') + '" placeholder="الثالث الثانوي"></label>' +
        '<label class="field"><span>المدرسة</span>' +
          '<input class="input" name="school" value="' + esc(s.school || '') + '" placeholder="اختياري"></label>' +
      '</div>' +
      '<div class="form-2">' +
        '<label class="field"><span>تليفون الطالب</span>' +
          '<input class="input num" name="phone" inputmode="tel" value="' + esc(s.phone || '') + '" placeholder="01xxxxxxxxx"></label>' +
        '<label class="field"><span>اسم ولي الأمر</span>' +
          '<input class="input" name="guardian" value="' + esc(s.guardian || '') + '" placeholder="اختياري"></label>' +
      '</div>' +
      '<label class="field"><span>تليفون ولي الأمر</span>' +
        '<input class="input num" name="guardianPhone" inputmode="tel" value="' + esc(s.guardianPhone || '') + '" placeholder="01xxxxxxxxx">' +
        '<span class="hint">الرقم ده هو اللي هيتبعت عليه تذكير المتأخرات على واتساب.</span></label>' +
      '<label class="field"><span>ملاحظات</span>' +
        '<textarea class="input" name="note" placeholder="أي حاجة تحب تفتكرها عنه">' + esc(s.note || '') + '</textarea></label>' +
      '<div class="modal-foot" style="margin:0 -18px -18px;padding:14px 18px">' +
        '<button class="btn" type="button" data-act="modal-close">إلغاء</button>' +
        '<span class="spacer"></span>' +
        '<button class="btn primary" type="submit">حفظ</button>' +
      '</div></form>';
  }

  window.ACT['stu-clear'] = function () {
    window.App.ui.term = '';
    window.App.render();
  };

  window.ACT['student-new'] = function () {
    UI.modal({ title: 'طالب جديد', body: studentForm(null) });
  };
  window.ACT['student-edit'] = function (btn) {
    var s = S().students.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!s) return;
    UI.modal({ title: 'تعديل بيانات الطالب', body: studentForm(s) });
  };

  window.ACT['form:student'] = function (form) {
    var st = S();
    var d = {
      name: form.elements.name.value.trim(),
      grade: form.elements.grade.value.trim(),
      school: form.elements.school.value.trim(),
      phone: form.elements.phone.value.trim(),
      guardian: form.elements.guardian.value.trim(),
      guardianPhone: form.elements.guardianPhone.value.trim(),
      note: form.elements.note.value.trim()
    };
    if (!d.name) { UI.toast('اكتب اسم الطالب', { kind: 'bad' }); return; }
    var id = form.dataset.id;
    if (id) {
      var s = st.students.filter(function (x) { return x.id === id; })[0];
      if (!s) return;
      Object.keys(d).forEach(function (k) { s[k] = d[k]; });
      UI.closeModal();
      window.App.commit('تم تحديث بيانات ' + d.name);
    } else {
      var dup = st.students.filter(function (x) {
        return x.name.trim() === d.name && (x.phone || '') === d.phone;
      })[0];
      if (dup) { UI.toast('الطالب ده موجود بالفعل بنفس الاسم والتليفون', { kind: 'bad' }); return; }
      var ns = {
        id: C.uid('st'), name: d.name, grade: d.grade, school: d.school,
        phone: d.phone, guardian: d.guardian, guardianPhone: d.guardianPhone,
        note: d.note, active: true, createdAt: new Date().toISOString()
      };
      st.students.push(ns);
      UI.closeModal();
      window.App.commit('تمت إضافة ' + d.name, function () {
        window.App.go('#/student/' + ns.id);
      });
      setTimeout(function () { window.ACT['enroll-new']({ dataset: { id: ns.id } }); }, 260);
    }
  };

  window.ACT['modal-close'] = function () { UI.closeModal(); };

  /* student menu: archive / delete */
  window.ACT['student-menu'] = function (btn) {
    var st = S(), id = btn.dataset.id;
    var s = st.students.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var acc = C.studentAccount(st, id);
    var hasMoney = acc.payments.length > 0 || acc.chargedP > 0;
    UI.modal({
      title: 'خيارات ' + s.name,
      slim: true,
      body: '<div class="btn-row" style="flex-direction:column;align-items:stretch">' +
        '<button class="btn block" type="button" data-act="student-print" data-id="' + id + '">' + UI.icon('print') + ' طباعة كشف الحساب</button>' +
        '<button class="btn block" type="button" data-act="student-wa" data-id="' + id + '">' + UI.icon('wa') + ' تذكير واتساب</button>' +
        '<button class="btn block danger" type="button" data-act="student-delete" data-id="' + id + '">' + UI.icon('trash') + ' حذف الطالب</button>' +
        '</div>' +
        (hasMoney ? '<p class="hint" style="margin-top:12px">الطالب عليه حسابات، فالحذف مش هينفع. لو مش بيرتاد، أوقف اشتراكاته بدل ما تحذفه، وده يحفظ حساباته القديمة.</p>' : ''),
      foot: '<button class="btn" type="button" data-act="modal-close">إغلاق</button>'
    });
  };

  window.ACT['student-delete'] = function (btn) {
    var st = S(), id = btn.dataset.id;
    var s = st.students.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var acc = C.studentAccount(st, id);
    if (acc.payments.length || acc.chargedP > 0) {
      UI.toast('مش هينفع تحذف ' + s.name + ': عليه كشف حساب. أوقف اشتراكه بدل الحذف.', { kind: 'bad', ms: 6000 });
      return;
    }
    UI.confirm({
      title: 'حذف ' + s.name,
      body: 'هيتحذف الطالب واشتراكاته من البرنامج. الخطوة دي مش بترجع.',
      ok: 'احذف', danger: true
    }).then(function (yes) {
      if (!yes) return;
      var removed = s;
      var backup = JSON.parse(JSON.stringify(st));
      st.students = st.students.filter(function (x) { return x.id !== id; });
      st.enrollments = st.enrollments.filter(function (e) { return e.studentId !== id; });
      st.attendance = st.attendance.filter(function (a) { return a.studentId !== id; });
      UI.closeModal();
      window.App.commit('تم حذف ' + removed.name, function () { window.App.go('#/students'); });
    });
  };

  /* ============================================================
     enrollment
     ============================================================ */
  function enrollForm(studentId, enr) {
    var st = S();
    enr = enr || {};
    /* المجموعات المقفولة مابتظهرش في اشتراك جديد، لكن لو بنعدّل اشتراك
       قديم في مجموعة مقفولة بتفضل ظاهرة عشان مايتغيّرش بالغلط */
    var options = st.groups.filter(function (g) {
      return g.active !== false || g.id === enr.groupId;
    }).map(function (g) {
      return '<option value="' + g.id + '"' + (enr.groupId === g.id ? ' selected' : '') + '>' +
        esc(g.name) + (g.active === false ? ' (مقفولة)' : '') + ' — ' + C.fmtP(g.priceP) + ' ج.م/شهر</option>';
    }).join('');
    var months = C.mRange(C.mAdd(monthNow(), -18), C.mAdd(monthNow(), 6));
    function monthOpts(sel) {
      return months.map(function (m) {
        return '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + esc(C.mLabel(m)) + '</option>';
      }).join('');
    }
    return '<form data-form="enroll" data-id="' + esc(enr.id || '') + '" data-student="' + esc(studentId) + '">' +
      '<label class="field"><span>المجموعة</span>' +
        '<select class="select" name="groupId" required>' + (options || '<option value="">مفيش مجموعات</option>') + '</select>' +
        (st.groups.length ? '' : '<span class="hint">اعمل مجموعة الأول من صفحة المجموعات.</span>') + '</label>' +
      '<div class="form-2">' +
        '<label class="field"><span>يبدأ من شهر</span><select class="select" name="fromMonth">' + monthOpts(enr.fromMonth || monthNow()) + '</select></label>' +
        '<label class="field"><span>السعر الشهري (ج.م)</span>' +
          '<input class="input num" name="price" inputmode="decimal" value="' +
            esc(enr.id ? C.fmtP(enr.priceP).replace(/,/g, '') : '') + '" placeholder="يتحدد من المجموعة"></label>' +
      '</div>' +
      '<p class="hint" style="margin-bottom:14px">الشهر اللي يبدأ منه الاشتراك بيتحسب كامل. لو عايز شهر أول بنص السعر، اكتب السعر هنا وعدّله بعد كده.</p>' +
      '<div class="modal-foot" style="margin:0 -18px -18px;padding:14px 18px">' +
        '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
        '<button class="btn primary" type="submit">حفظ الاشتراك</button>' +
      '</div></form>';
  }

  window.ACT['enroll-new'] = function (btn) {
    var st = S();
    if (!st.groups.length) {
      UI.toast('اعمل مجموعة الأول', { kind: 'bad' });
      window.App.go('#/groups');
      return;
    }
    UI.modal({ title: 'اشتراك في مجموعة', body: enrollForm(btn.dataset.id) });
  };

  window.ACT['form:enroll'] = function (form) {
    var st = S();
    var studentId = form.dataset.student;
    var groupId = form.elements.groupId.value;
    var fromMonth = form.elements.fromMonth.value;
    var g = st.groups.filter(function (x) { return x.id === groupId; })[0];
    if (!g) { UI.toast('اختار مجموعة', { kind: 'bad' }); return; }
    var priceRaw = form.elements.price.value.trim();
    var priceP = priceRaw ? C.toP(priceRaw) : g.priceP;
    if (priceP === null || priceP < 0) { UI.toast('السعر مش صحيح', { kind: 'bad' }); return; }

    var dup = st.enrollments.filter(function (e) {
      return e.studentId === studentId && e.groupId === groupId && !e.toMonth;
    })[0];
    var id = form.dataset.id;
    if (id) {
      var e = st.enrollments.filter(function (x) { return x.id === id; })[0];
      if (!e) return;
      e.groupId = groupId; e.fromMonth = fromMonth; e.priceP = priceP;
    } else {
      if (dup) { UI.toast('الطالب مشترك في المجموعة دي بالفعل', { kind: 'bad' }); return; }
      st.enrollments.push({
        id: C.uid('en'), studentId: studentId, groupId: groupId,
        fromMonth: fromMonth, toMonth: null, priceP: priceP, priceChanges: []
      });
    }
    UI.closeModal();
    window.App.commit('تم حفظ الاشتراك');
  };

  window.ACT['enroll-menu'] = function (btn) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!e) return;
    var g = groupOf(e.groupId);
    UI.modal({
      title: 'اشتراك ' + (g ? g.name : ''),
      slim: true,
      body: '<div class="btn-row" style="flex-direction:column;align-items:stretch">' +
        '<button class="btn block" type="button" data-act="enroll-price" data-id="' + e.id + '">' + UI.icon('edit') + ' تغيير السعر من شهر</button>' +
        (e.toMonth ? '' : '<button class="btn block" type="button" data-act="enroll-move" data-id="' + e.id + '">' + UI.icon('groups') + ' نقل لمجموعة تانية</button>') +
        (e.toMonth ? '' : '<button class="btn block" type="button" data-act="enroll-stop" data-id="' + e.id + '">' + UI.icon('x') + ' إيقاف الاشتراك</button>') +
        '<button class="btn block danger" type="button" data-act="enroll-remove" data-id="' + e.id + '">' + UI.icon('trash') + ' حذف الاشتراك</button>' +
        '</div>' +
        '<p class="hint" style="margin-top:12px">حذف الاشتراك بيمسح شهوره من الحساب. لو الطالب ساب المجموعة، «إيقاف» أنضف: بيحسب الشهور اللي فاتت وبيوقف اللي جاي.</p>',
      foot: '<button class="btn" type="button" data-act="modal-close">إغلاق</button>'
    });
  };

  window.ACT['enroll-price'] = function (btn) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!e) return;
    var months = C.mRange(C.mAdd(monthNow(), -6), C.mAdd(monthNow(), 6));
    UI.modal({
      title: 'تغيير سعر الاشتراك',
      slim: true,
      body: '<form data-form="enroll-price" data-id="' + e.id + '">' +
        '<label class="field"><span>السعر الجديد (ج.م/شهر)</span>' +
          '<input class="input num" name="price" inputmode="decimal" required value="' + C.fmtP(C.priceFor(e, monthNow())).replace(/,/g, '') + '"></label>' +
        '<label class="field"><span>يسري من شهر</span><select class="select" name="fromMonth">' +
          months.map(function (m) { return '<option value="' + m + '">' + esc(C.mLabel(m)) + '</option>'; }).join('') +
        '</select></label>' +
        '<p class="hint">الشهور اللي فاتت بتفضل بسعرها القديم، والجديد بيسري من الشهر اللي تختاره.</p>' +
        '<div class="modal-foot" style="margin:12px -18px -18px;padding:14px 18px">' +
          '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
          '<button class="btn primary" type="submit">حفظ</button></div></form>'
    });
  };

  window.ACT['form:enroll-price'] = function (form) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === form.dataset.id; })[0];
    if (!e) return;
    var p = C.toP(form.elements.price.value);
    if (p === null || p < 0) { UI.toast('السعر مش صحيح', { kind: 'bad' }); return; }
    var from = form.elements.fromMonth.value;
    e.priceChanges = (e.priceChanges || []).filter(function (c) { return c.fromMonth !== from; });
    e.priceChanges.push({ fromMonth: from, priceP: p });
    if (from <= e.fromMonth) e.priceP = p;
    UI.closeModal();
    window.App.commit('السعر بقى ' + C.fmtP(p) + ' ج.م من ' + C.mLabel(from));
  };

  window.ACT['enroll-move'] = function (btn) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!e) return;
    var others = st.groups.filter(function (g) { return g.id !== e.groupId && g.active !== false; });
    if (!others.length) { UI.toast('مفيش مجموعة تانية تنقله عليها', { kind: 'bad' }); return; }
    var months = C.mRange(C.mAdd(monthNow(), -6), C.mAdd(monthNow(), 3));
    var from = monthNow() < e.fromMonth ? e.fromMonth : monthNow();
    UI.modal({
      title: 'نقل لمجموعة تانية',
      slim: true,
      body: '<form data-form="enroll-move" data-id="' + e.id + '">' +
        '<label class="field"><span>المجموعة الجديدة</span><select class="select" name="groupId">' +
          others.map(function (g) {
            return '<option value="' + g.id + '">' + esc(g.name) + ' — ' + C.fmtP(g.priceP) + ' ج.م/شهر</option>';
          }).join('') + '</select></label>' +
        '<label class="field"><span>ينقل من شهر</span><select class="select" name="fromMonth">' +
          months.map(function (m) {
            return '<option value="' + m + '"' + (m === from ? ' selected' : '') + '>' + esc(C.mLabel(m)) + '</option>';
          }).join('') + '</select></label>' +
        '<p class="hint">الشهر اللي بيتنقل فيه بيتحسب بسعر المجموعة الجديدة مرة واحدة، والمجموعة القديمة بتوقف الشهر اللي قبله. مش بيتحسب شهرين ولا بيتشال شهر.</p>' +
        '<div class="modal-foot" style="margin:12px -18px -18px;padding:14px 18px">' +
          '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
          '<button class="btn primary" type="submit">انقل</button></div></form>'
    });
  };

  window.ACT['form:enroll-move'] = function (form) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === form.dataset.id; })[0];
    if (!e) return;
    var toGroupId = form.elements.groupId.value;
    var month = form.elements.fromMonth.value;
    var g = st.groups.filter(function (x) { return x.id === toGroupId; })[0];
    if (!g) { UI.toast('اختار مجموعة', { kind: 'bad' }); return; }
    if (month < e.fromMonth) { UI.toast('مينفعش ينقل قبل أول شهر في الاشتراك', { kind: 'bad' }); return; }
    var dup = st.enrollments.filter(function (x) {
      return x.studentId === e.studentId && x.groupId === toGroupId && !x.toMonth &&
        x.fromMonth <= month;
    })[0];
    if (dup) { UI.toast('الطالب مشترك في المجموعة دي بالفعل', { kind: 'bad' }); return; }
    // the old subscription ends the month before, so the moving month is billed once
    e.toMonth = C.mAdd(month, -1);
    st.enrollments.push({
      id: C.uid('en'), studentId: e.studentId, groupId: toGroupId,
      fromMonth: month, toMonth: null, priceP: g.priceP, priceChanges: []
    });
    UI.closeModal();
    window.App.commit('اتنقل لـ ' + g.name + ' من ' + C.mLabel(month));
  };

  window.ACT['enroll-stop'] = function (btn) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!e) return;
    var months = C.mRange(e.fromMonth, C.mAdd(monthNow(), 6));
    UI.modal({
      title: 'إيقاف الاشتراك',
      slim: true,
      body: '<form data-form="enroll-stop" data-id="' + e.id + '">' +
        '<label class="field"><span>آخر شهر محسوب</span><select class="select" name="toMonth">' +
          months.map(function (m) {
            return '<option value="' + m + '"' + (m === monthNow() ? ' selected' : '') + '>' + esc(C.mLabel(m)) + '</option>';
          }).join('') +
        '</select><span class="hint">الشهر ده هيتحسب عليه، واللي بعده لأ.</span></label>' +
        '<div class="modal-foot" style="margin:12px -18px -18px;padding:14px 18px">' +
          '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
          '<button class="btn primary" type="submit">إيقاف</button></div></form>'
    });
  };

  window.ACT['form:enroll-stop'] = function (form) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === form.dataset.id; })[0];
    if (!e) return;
    var to = form.elements.toMonth.value;
    if (to < e.fromMonth) { UI.toast('آخر شهر قبل أول شهر', { kind: 'bad' }); return; }
    e.toMonth = to;
    UI.closeModal();
    window.App.commit('الاشتراك واقف من بعد ' + C.mLabel(to));
  };

  window.ACT['enroll-remove'] = function (btn) {
    var st = S();
    var e = st.enrollments.filter(function (x) { return x.id === btn.dataset.id; })[0];
    if (!e) return;
    var charged = C.chargesFor(st, C.horizon(st)).filter(function (c) { return c.enrollmentId === e.id; }).length;
    var paid = st.payments.some(function (p) { return !p.voided && p.studentId === e.studentId; });
    UI.confirm({
      title: 'حذف الاشتراك',
      body: 'هيتشال ' + charged + ' شهر من حساب الطالب' + (paid ? '، والمدفوع هيفضل على الشهور التانية أو كرصيد.' : '.'),
      ok: 'احذف', danger: true
    }).then(function (yes) {
      if (!yes) return;
      st.enrollments = st.enrollments.filter(function (x) { return x.id !== e.id; });
      UI.closeModal();
      window.App.commit('تم حذف الاشتراك');
    });
  };

  /* ============================================================
     student print + reminder
     ============================================================ */
  window.ACT['student-print'] = function (btn) {
    var st = S(), id = btn.dataset.id;
    var s = st.students.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var acc = C.studentAccount(st, id);
    var rows = acc.rows.map(function (r) {
      return '<tr><td>' + esc(C.mLabel(r.month)) + '</td><td>' + C.fmtP(r.chargedP) + '</td>' +
        '<td>' + C.fmtP(r.paidP) + '</td><td>' + C.fmtP(r.dueP) + '</td></tr>';
    }).join('');
    var html = '<div class="p-doc">' +
      '<div class="p-head"><div class="p-brand"><b>' + esc(st.settings.centerName || 'السنتر') + '</b>' +
        '<span>' + esc(st.settings.phone || '') + (st.settings.address ? ' · ' + esc(st.settings.address) : '') + '</span></div>' +
        '<div class="p-kind"><b>كشف حساب طالب</b><span>' + esc(C.fmtDate(C.today())) + '</span></div></div>' +
      '<p style="font-size:11pt;margin:0 0 8px"><b>' + esc(s.name) + '</b>' +
        (s.grade ? ' — ' + esc(s.grade) : '') + (s.guardianPhone ? ' · ' + esc(s.guardianPhone) : '') + '</p>' +
      '<table class="p-t"><thead><tr><th>الشهر</th><th>المستحق</th><th>المدفوع</th><th>المتبقي</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td>الإجمالي</td><td>' + C.fmtP(acc.chargedP) + '</td><td>' + C.fmtP(acc.paidP) + '</td><td>' + C.fmtP(acc.arrearsP) + '</td></tr></tfoot></table>' +
      '<div class="p-tot"><span>المطلوب سداده</span><b>' + C.fmtP(acc.arrearsP) + ' ج.م</b></div>' +
      (acc.creditP > 0 ? '<p class="p-note">رصيد للطالب: ' + C.fmtP(acc.creditP) + ' ج.م (بيتخصم من الشهور الجاية).</p>' : '') +
      '<p class="p-note">الأرقام دي محسوبة من الاشتراكات والدفعات المسجلة في البرنامج.</p>' +
      '<div class="p-sign"><div>توقيع المستلم</div><div>إدارة السنتر</div></div></div>';
    UI.printHTML(html);
  };

  window.ACT['student-wa'] = function (btn) {
    var st = S(), id = btn.dataset.id;
    var s = st.students.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var acc = C.studentAccount(st, id);
    var phone = s.guardianPhone || s.phone;
    if (acc.arrearsP <= 0) {
      UI.toast('الطالب مش عليه متأخرات، مفيش حاجة تتذكر بيها', { kind: 'ok' });
      return;
    }
    var months = acc.rows.filter(function (r) { return r.dueP > 0 && !r.future; })
      .map(function (r) { return C.mLabel(r.month) + ' (' + C.fmtP(r.dueP) + ')'; });
    var text = 'السلام عليكم،\n' + (st.settings.centerName || 'السنتر') +
      '\nتذكير بسيط: المطلوب من ' + s.name + ' ' + C.fmtP(acc.arrearsP) + ' ج.م' +
      (months.length ? '\nعن: ' + months.join('، ') : '') +
      '\nشكرًا لتعاونكم.';
    UI.waOpen(phone, text);
  };
})();
