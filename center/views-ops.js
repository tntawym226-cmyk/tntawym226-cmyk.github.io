/* ============================================================
   MADAR — views-ops.js
   Groups, attendance, and taking money.
   ============================================================ */
window.VIEWS = window.VIEWS || {};
window.ACT = window.ACT || {};

(function () {
  'use strict';
  var C = window.MADAR, UI = window.UI, esc = UI.esc;
  function S() { return window.App.S; }
  function go(h) { window.App.go(h); }
  function groupOf(id) {
    return S().groups.filter(function (x) { return x.id === id; })[0] || null;
  }
  function studentOf(id) {
    return S().students.filter(function (x) { return x.id === id; })[0] || null;
  }
  function methodLabel(m) { return window.methodLabel(m); }

  // What a payment covered, read from the live books (never a stored copy).
  function coverOf(pay, al) {
    al = al || C.allocate(S(), C.horizon(S()));
    return al.partsByPayment[pay.id] || pay.parts || [];
  }

  /* ============================================================
     groups
     ============================================================ */
  window.VIEWS.groups = function () {
    var st = S(), m = C.mNow();
    var rep = C.monthReport(st, m);
    var byGroup = {};
    rep.byGroup.forEach(function (g) { byGroup[g.groupId] = g; });

    var body = '';
    if (!st.groups.length) {
      body = '<div class="card"><div class="empty">' + UI.icon('groups') +
        '<b>مفيش مجموعات</b><p>المجموعة بتحمل اسم المدرس والمواعيد وسعر الشهر. ابدأ بواحدة، وبعدها ضيف عليها الطلاب.</p>' +
        '<button class="btn primary" type="button" data-act="group-new">' + UI.icon('plus') + ' مجموعة جديدة</button></div></div>';
    } else {
      body += '<div class="grid g-auto">';
      st.groups.forEach(function (g) {
        var students = C.studentsOfGroup(st, g.id);
        var info = byGroup[g.id] || { chargedP: 0, allocatedP: 0, remainingP: 0 };
        var teacher = st.teachers.filter(function (t) { return t.id === g.teacherId; })[0];
        var cap = g.capacity || 0;
        var pct = cap ? Math.min(100, Math.round((students.length / cap) * 100)) : null;
        body += '<div class="card" style="overflow:hidden;cursor:pointer" data-act="goto" data-go="#/group/' + g.id + '">' +
          '<div style="padding:16px 16px 12px">' +
            '<h3 style="font-size:1.05rem;line-height:1.45">' + esc(g.name) +
              (g.active === false ? ' <span class="badge">مقفولة</span>' : '') + '</h3>' +
            '<div class="row-sub" style="margin-top:5px">' +
              (teacher ? esc(teacher.name) : 'من غير مدرس') +
              (g.subject ? ' · ' + esc(g.subject) : '') +
              ' · <b style="color:var(--brand)">' + C.fmtP(g.priceP) + ' ج.م/شهر</b>' +
            '</div>' +
            '<div class="chips" style="margin-top:11px">' +
              '<span class="chip sm" style="pointer-events:none">' + UI.icon('clock') + esc(C.groupDaysLabel(g) || 'من غير مواعيد') + '</span>' +
              '<span class="chip sm" style="pointer-events:none">' + UI.time(C.groupTimeLabel(g)) + '</span>' +
            '</div>' +
            (pct !== null ? '<div style="margin-top:12px"><div class="progress"><i style="width:' + pct + '%"></i></div>' +
              '<div class="row-sub" style="margin-top:5px">' + students.length + ' من ' + cap + ' كرسي</div></div>'
              : '<div class="row-sub" style="margin-top:12px">' + students.length + ' طالب</div>') +
          '</div>' +
          '<div style="display:flex;gap:12px;flex-wrap:wrap;padding:11px 16px;border-top:1px solid var(--line);background:var(--surface-2);font-size:var(--t-xs);white-space:nowrap">' +
            '<span>مستحق <b class="num">' + C.fmtP(info.chargedP) + '</b></span>' +
            '<span>اتسدد <b class="num">' + C.fmtP(info.allocatedP) + '</b></span>' +
            '<span style="color:' + (info.remainingP > 0 ? 'var(--bad)' : 'var(--ok)') + ';font-weight:700">' +
              (info.remainingP > 0 ? 'ناقص ' + C.fmtP(info.remainingP) : 'متكفل') + '</span>' +
          '</div></div>';
      });
      body += '</div>';
    }

    return {
      title: 'المجموعات',
      sub: st.groups.length + ' مجموعة · ' + C.mLabel(C.mNow()),
      actions: '<button class="btn primary" type="button" data-act="group-new">' + UI.icon('plus') + '<span class="lbl">مجموعة جديدة</span></button>',
      body: body
    };
  };

  var DAYS = [0, 1, 2, 3, 4, 5, 6];

  function groupForm(g) {
    g = g || {};
    var st = S();
    var sessions = g.sessions && g.sessions.length ? g.sessions : [{ d: 6, f: '16:00', t: '18:00' }];
    var tOpts = '<option value="">من غير مدرس</option>' + st.teachers.map(function (t) {
      return '<option value="' + t.id + '"' + (g.teacherId === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>';
    }).join('');

    function row(s, i) {
      return '<div class="session-row" data-i="' + i + '" style="display:grid;grid-template-columns:1fr auto auto auto;gap:8px;margin-bottom:8px">' +
        '<select class="select" data-f="d">' + DAYS.map(function (d) {
          return '<option value="' + d + '"' + (+s.d === d ? ' selected' : '') + '>' + C.DAYS_AR[d] + '</option>';
        }).join('') + '</select>' +
        '<input class="input" type="time" data-f="f" value="' + esc(s.f || '16:00') + '">' +
        '<input class="input" type="time" data-f="t" value="' + esc(s.t || '18:00') + '">' +
        '<button class="btn ghost icon sm" type="button" data-act="session-del" aria-label="مسح">' + UI.icon('x') + '</button>' +
      '</div>';
    }

    return '<form data-form="group" data-id="' + esc(g.id || '') + '">' +
      '<label class="field"><span>اسم المجموعة</span>' +
        '<input class="input" name="name" required value="' + esc(g.name || '') + '" placeholder="مثال: تالتة ثانوي — رياضة"></label>' +
      '<div class="form-2">' +
        '<label class="field"><span>المدرس</span><select class="select" name="teacherId">' + tOpts + '</select></label>' +
        '<label class="field"><span>المادة</span><input class="input" name="subject" value="' + esc(g.subject || '') + '" placeholder="رياضة / عربي / إنجليزي"></label>' +
      '</div>' +
      '<div class="form-3">' +
        '<label class="field"><span>السعر الشهري (ج.م)</span>' +
          '<input class="input num" name="price" inputmode="decimal" required value="' + (g.priceP ? C.fmtP(g.priceP).replace(/,/g, '') : '') + '" placeholder="600"></label>' +
        '<label class="field"><span>عدد الكراسي</span>' +
          '<input class="input num" name="capacity" inputmode="numeric" value="' + esc(g.capacity || '') + '" placeholder="اختياري"></label>' +
        '<label class="field"><span>القاعة</span>' +
          '<input class="input" name="room" value="' + esc(g.room || '') + '" placeholder="اختياري"></label>' +
      '</div>' +
      '<div class="field"><span style="display:block;font-size:var(--t-sm);font-weight:600;color:var(--ink-2);margin-bottom:6px">مواعيد الحصص</span>' +
        '<div id="sessions">' + sessions.map(row).join('') + '</div>' +
        '<button class="btn ghost sm" type="button" data-act="session-add">' + UI.icon('plus') + ' موعد تاني</button></div>' +
      '<div class="modal-foot" style="margin:0 -18px -18px;padding:14px 18px">' +
        '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
        '<button class="btn primary" type="submit">حفظ</button></div></form>';
  }

  window.ACT['group-new'] = function () {
    UI.modal({ title: 'مجموعة جديدة', body: groupForm(null) });
  };
  /* قفل المجموعة = أرشفة: تختفي من قوايم الاشتراك الجديدة، وتفضل في ملفات
     الطلاب وحساباتهم ودفعاتهم زي ما هي. الحذف النهائي للمجموعة الفاضية بس. */
  function groupSubs(st, id) {
    return st.enrollments.filter(function (e) { return e.groupId === id; });
  }
  window.ACT['group-archive'] = function (btn) {
    var st = S();
    var g = groupOf(btn.dataset.id);
    if (!g) return;
    var closed = g.active === false;
    var subs = groupSubs(st, g.id).length;
    UI.confirm({
      title: closed ? 'فتح المجموعة' : 'قفل المجموعة',
      body: closed
        ? '«' + g.name + '» هترجع تظهر في قوايم الاشتراك الجديدة.'
        : '«' + g.name + '» هتختفي من قوايم الاشتراك الجديدة' +
          (subs ? '، وفيها ' + subs + ' اشتراك.' : '.') +
          ' ملفات الطلاب وحساباتهم والدفعات اللي اتسجلت بتفضل زي ما هي.',
      ok: closed ? 'افتح' : 'اقفل'
    }).then(function (yes) {
      if (!yes) return;
      g.active = closed;
      window.App.commit(closed ? 'اتفتحت ' + g.name : 'اتقفلت ' + g.name);
    });
  };

  window.ACT['group-del'] = function (btn) {
    var st = S();
    var g = groupOf(btn.dataset.id);
    if (!g) return;
    var subs = groupSubs(st, g.id).length;
    if (subs) {
      UI.toast('فيها ' + subs + ' طالب مشتركين — اقفلها بدل ما تحذفها', { kind: 'bad', ms: 8000 });
      return;
    }
    UI.confirm({
      title: 'حذف المجموعة',
      body: '«' + g.name + '» هتتشال خالص. فيها ٠ طالب مشترك. الدفعات المسجلة مابتتمسحش.',
      ok: 'احذف', danger: true
    }).then(function (yes) {
      if (!yes) return;
      st.groups = st.groups.filter(function (x) { return x.id !== g.id; });
      st.attendance = st.attendance.filter(function (a) { return a.groupId !== g.id; });
      window.App.commit('اتحذفت ' + g.name, function () { go('#/groups'); });
    });
  };

  window.ACT['group-edit'] = function (btn) {
    var g = groupOf(btn.dataset.id);
    if (!g) return;
    UI.modal({ title: 'تعديل المجموعة', body: groupForm(g) });
  };
  window.ACT['session-add'] = function () {
    var host = document.getElementById('sessions');
    if (!host) return;
    var div = document.createElement('div');
    div.className = 'session-row';
    div.style.cssText = 'display:grid;grid-template-columns:1fr auto auto auto;gap:8px;margin-bottom:8px';
    div.innerHTML = '<select class="select" data-f="d">' + DAYS.map(function (d) {
        return '<option value="' + d + '"' + (d === 6 ? ' selected' : '') + '>' + C.DAYS_AR[d] + '</option>';
      }).join('') + '</select>' +
      '<input class="input" type="time" data-f="f" value="16:00">' +
      '<input class="input" type="time" data-f="t" value="18:00">' +
      '<button class="btn ghost icon sm" type="button" data-act="session-del">' + UI.icon('x') + '</button>';
    host.appendChild(div);
  };
  window.ACT['session-del'] = function (btn) {
    var row = btn.closest('.session-row');
    if (row) row.remove();
  };

  window.ACT['form:group'] = function (form) {
    var st = S();
    var name = form.elements.name.value.trim();
    var priceP = C.toP(form.elements.price.value);
    if (!name) { UI.toast('اكتب اسم المجموعة', { kind: 'bad' }); return; }
    if (priceP === null || priceP <= 0) { UI.toast('اكتب سعر شهري صحيح', { kind: 'bad' }); return; }
    var sessions = Array.prototype.map.call(form.querySelectorAll('.session-row'), function (r) {
      return {
        d: +r.querySelector('[data-f="d"]').value,
        f: r.querySelector('[data-f="f"]').value || '16:00',
        t: r.querySelector('[data-f="t"]').value || '18:00'
      };
    });
    if (!sessions.length) { UI.toast('ضيف موعد واحد على الأقل', { kind: 'bad' }); return; }
    var data = {
      name: name,
      teacherId: form.elements.teacherId.value,
      subject: form.elements.subject.value.trim(),
      priceP: priceP,
      capacity: parseInt(form.elements.capacity.value, 10) || 0,
      room: form.elements.room.value.trim(),
      sessions: sessions
    };
    var id = form.dataset.id;
    if (id) {
      var g = groupOf(id);
      if (!g) return;
      Object.keys(data).forEach(function (k) { g[k] = data[k]; });
      UI.closeModal();
      window.App.commit('تم تحديث ' + name);
    } else {
      var ng = Object.assign({ id: C.uid('gr'), active: true, createdAt: new Date().toISOString() }, data);
      st.groups.push(ng);
      UI.closeModal();
      window.App.commit('تمت إضافة ' + name, function () { go('#/group/' + ng.id); });
    }
  };

  /* ============================================================
     one group
     ============================================================ */
  window.VIEWS.group = function (params) {
    var st = S(), m = C.mNow();
    var g = groupOf(params.id);
    if (!g) return { title: 'المجموعة', body: '<div class="card pad">المجموعة مش موجودة. <a href="#/groups">رجوع</a></div>' };
    var students = C.studentsOfGroup(st, g.id);
    var teacher = st.teachers.filter(function (t) { return t.id === g.teacherId; })[0];
    var rep = C.monthReport(st, m);
    var info = rep.byGroup.filter(function (x) { return x.groupId === g.id; })[0] || { chargedP: 0, allocatedP: 0, remainingP: 0, students: 0 };
    var today = C.today();
    var meetsToday = C.groupMeetsOn(g, today);

    var body = '<div class="card pad" style="margin-bottom:16px">' +
      '<div class="stu-head"><div class="who"><div>' +
        '<h2>' + esc(g.name) + '</h2>' +
        '<div class="stu-meta">' +
          '<span>' + esc(teacher ? teacher.name : 'من غير مدرس') + '</span>' +
          (g.subject ? '<span>' + esc(g.subject) + '</span>' : '') +
          '<span>' + UI.icon('clock') + esc(C.groupDaysLabel(g)) + ' · ' + esc(C.groupTimeLabel(g)) + '</span>' +
          (g.room ? '<span>' + esc(g.room) + '</span>' : '') +
        '</div></div></div>' +
        '<div class="stu-acts">' +
          '<button class="btn primary" type="button" data-act="goto" data-go="#/attendance?g=' + g.id + '">' + UI.icon('check') + ' تحضير</button>' +
          '<button class="btn" type="button" data-act="group-add-students" data-id="' + g.id + '">' + UI.icon('plus') + ' طلاب</button>' +
          '<button class="btn ghost icon" type="button" data-act="group-edit" data-id="' + g.id + '" aria-label="تعديل">' + UI.icon('edit') + '</button>' +
          '<button class="btn ghost icon" type="button" data-act="group-archive" data-id="' + g.id + '" aria-label="' + (g.active === false ? 'فتح المجموعة' : 'قفل المجموعة') + '">' + UI.icon('lock') + '</button>' +
          '<button class="btn ghost icon" type="button" data-act="group-del" data-id="' + g.id + '" aria-label="حذف المجموعة">' + UI.icon('trash') + '</button>' +
        '</div></div>' +
      '<div class="grid g-4" style="margin-top:16px">' +
        '<div><div class="stat-l">سعر الشهر</div><div class="stat-v">' + UI.money(g.priceP) + '</div></div>' +
        '<div><div class="stat-l">مستحق الشهر</div><div class="stat-v">' + UI.money(info.chargedP) + '</div></div>' +
        '<div><div class="stat-l">اتسدد</div><div class="stat-v" style="color:var(--ok)">' + UI.money(info.allocatedP) + '</div></div>' +
        '<div><div class="stat-l">ناقص</div><div class="stat-v" style="color:' + (info.remainingP ? 'var(--bad)' : 'var(--ok)') + '">' + UI.money(info.remainingP) + '</div></div>' +
      '</div></div>';

    body += '<div class="card"><div class="card-head"><h3>الطلاب</h3>' +
      '<span class="card-act badge">' + students.length + (g.capacity ? ' / ' + g.capacity : '') + '</span></div>';
    if (!students.length) {
      body += '<div class="empty" style="padding:26px 16px">' + UI.icon('users') +
        '<b>المجموعة فاضية</b><p>ضيف الطلاب اللي بيحضروا المجموعة دي، وسعر الشهر بيتحسب عليهم أوتوماتيك.</p>' +
        '<button class="btn primary" type="button" data-act="group-add-students" data-id="' + g.id + '">' + UI.icon('plus') + ' ضيف طلاب</button></div>';
    } else {
      body += '<div>';
      students.forEach(function (s) {
        var acc = C.studentAccount(st, s.id);
        var mine = acc.rows.filter(function (r) { return r.month === m; })[0];
        body += '<div class="row click" data-act="goto" data-go="#/student/' + s.id + '">' +
          UI.avatar(s.name, 'sm') +
          '<div class="row-main"><b>' + esc(s.name) + '</b>' +
            '<span class="row-sub">' + esc(s.grade || '') + (s.guardianPhone ? ' · ' + esc(s.guardianPhone) : '') + '</span></div>' +
          '<div class="row-end">' +
            (mine && mine.dueP > 0 ? '<span class="badge bad">' + C.fmtP(mine.dueP) + '</span>'
              : '<span class="badge ok dot">مدفوع</span>') +
          '</div></div>';
      });
      body += '</div>';
    }
    body += '</div>';

    /* recent sessions */
    var dates = {};
    (st.attendance || []).forEach(function (a) { if (a.groupId === g.id) dates[a.date] = 1; });
    var recent = Object.keys(dates).sort().reverse().slice(0, 6);
    body += '<div class="card sec" style="margin-top:16px"><div class="card-head"><h3>آخر الحصص</h3></div>';
    if (!recent.length) {
      body += '<div class="empty" style="padding:22px 16px"><p>لسه مفيش حصص متسجل فيها حضور.</p>' +
        (meetsToday ? '<button class="btn soft" type="button" data-act="goto" data-go="#/attendance?g=' + g.id + '">تحضير النهارده</button>' : '') +
        '</div>';
    } else {
      recent.forEach(function (d) {
        var stats = C.attendanceStats(st, d, d, g.id);
        body += '<div class="row click" data-act="goto" data-go="#/attendance?g=' + g.id + '&d=' + d + '">' +
          '<span class="badge">' + esc(C.dayNameShort(C.dayOf(d))) + '</span>' +
          '<div class="row-main"><b>' + esc(C.fmtDate(d)) + '</b>' +
            '<span class="row-sub">' + stats.present + ' حاضر · ' + stats.late + ' متأخر · ' + stats.absent + ' غايب</span></div>' +
          '<div class="row-end"><span class="badge ' + (stats.absent > 0 ? 'warn' : 'ok') + '">' + (stats.ratePct === null ? '—' : stats.ratePct + '%') + '</span></div>' +
        '</div>';
      });
    }
    body += '</div>';

    return {
      title: g.name,
      sub: (teacher ? teacher.name : 'مجموعة') + ' · ' + C.fmtP(g.priceP) + ' ج.م/شهر',
      actions: '<button class="btn ghost" type="button" data-act="goto" data-go="#/groups">' + UI.icon('next') + '<span class="lbl">المجموعات</span></button>',
      body: body
    };
  };

  /* add several students to a group at once */
  window.ACT['group-add-students'] = function (btn) {
    var st = S(), g = groupOf(btn.dataset.id);
    if (!g) return;
    var month = C.mNow();
    var inGroup = {};
    st.enrollments.forEach(function (e) {
      if (e.groupId === g.id && C.enrollmentCovers(e, month)) inGroup[e.studentId] = 1;
    });
    var avail = st.students.filter(function (s) { return !inGroup[s.id]; });
    if (!avail.length) {
      UI.toast(st.students.length ? 'كل الطلاب مشتركين في المجموعة دي' : 'ضيف طلاب الأول من صفحة الطلاب', { kind: 'bad' });
      return;
    }
    var body = '<form data-form="group-add" data-id="' + g.id + '">' +
      '<p class="hint" style="margin-bottom:10px">اللي تختاره بيتشترك من ' + esc(C.mLabel(month)) + ' بسعر ' + C.fmtP(g.priceP) + ' ج.م/شهر.</p>' +
      '<div style="max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:12px">';
    avail.forEach(function (s) {
      body += '<label class="row click" style="cursor:pointer">' +
        '<input type="checkbox" name="ids" value="' + s.id + '" style="width:18px;height:18px;accent-color:var(--brand)">' +
        UI.avatar(s.name, 'sm') +
        '<div class="row-main"><b>' + esc(s.name) + '</b><span class="row-sub">' + esc(s.grade || '') + '</span></div></label>';
    });
    body += '</div><div class="modal-foot" style="margin:12px -18px -18px;padding:14px 18px">' +
      '<button class="btn" type="button" data-act="modal-close">إلغاء</button><span class="spacer"></span>' +
      '<button class="btn primary" type="submit">اشترك المختارين</button></div></form>';
    UI.modal({ title: 'ضيف طلاب لـ ' + g.name, body: body });
  };

  window.ACT['form:group-add'] = function (form) {
    var st = S();
    var g = groupOf(form.dataset.id);
    if (!g) return;
    var ids = Array.prototype.map.call(form.querySelectorAll('input[name=ids]:checked'), function (i) { return i.value; });
    if (!ids.length) { UI.toast('اختار طالب واحد على الأقل', { kind: 'bad' }); return; }
    var month = C.mNow();
    var cap = g.capacity || 0;
    var current = C.studentsOfGroup(st, g.id, month).length;
    if (cap && current + ids.length > cap) {
      UI.toast('المجموعة هتعدي عدد الكراسي (' + cap + '). كبّر العدد أو قلل الطلاب.', { kind: 'bad', ms: 5000 });
      return;
    }
    ids.forEach(function (id) {
      st.enrollments.push({
        id: C.uid('en'), studentId: id, groupId: g.id,
        fromMonth: month, toMonth: null, priceP: g.priceP, priceChanges: []
      });
    });
    UI.closeModal();
    window.App.commit('تم اشتراك ' + ids.length + ' طالب في ' + g.name);
  };

  /* ============================================================
     attendance
     ============================================================ */
  window.VIEWS.attendance = function (params) {
    var st = S();
    var q = params.q || {};
    var today = C.today();
    var date = C.isDate(q.d || '') ? q.d : today;
    var groupId = q.g || (st.groups[0] ? st.groups[0].id : '');
    var g = groupOf(groupId);
    var dow = C.dayOf(date);

    var chips = st.groups.map(function (x) {
      var meets = C.groupMeetsOn(x, date);
      return '<button class="chip' + (x.id === groupId ? ' active' : '') + '" type="button" data-act="att-group" data-id="' + x.id + '">' +
        esc(x.name) + (meets ? ' <span class="n num">' + esc(C.groupTimeLabel(x)) + '</span>' : '') + '</button>';
    }).join('');

    var body = '<div class="attend-head">' +
      '<input class="input" type="date" id="attDateIn" value="' + date + '" style="max-width:190px" aria-label="تاريخ الحصة">' +
      '<div class="chips" style="flex:1">' + chips + '</div>' +
      '</div>';

    if (!st.groups.length) {
      return {
        title: 'التحضير', sub: '', actions: '',
        body: '<div class="card"><div class="empty">' + UI.icon('check') +
          '<b>محتاج مجموعة الأول</b><p>التحضير بيتسجل لكل مجموعة على حدة.</p>' +
          '<button class="btn primary" type="button" data-act="group-new">مجموعة جديدة</button></div></div>'
      };
    }
    if (!g) { g = st.groups[0]; groupId = g.id; }

    var students = C.studentsOfGroup(st, g.id, date.slice(0, 7));
    var existing = C.attendanceOf(st, g.id, date);
    var meets = C.groupMeetsOn(g, date);

    body += '<div class="card">' +
      '<div class="card-head"><h3>' + esc(g.name) + '</h3>' +
        '<span class="card-act badge">' + esc(C.DAYS_AR[dow]) + ' · ' + esc(C.fmtDateShort(date)) + '</span></div>';

    if (!students.length) {
      body += '<div class="empty" style="padding:26px 16px"><p>المجموعة دي مفيهاش طلاب.</p></div></div>';
      return { title: 'التحضير', sub: g.name, actions: '', body: body };
    }

    body += '<div style="display:flex;gap:8px;padding:12px 16px;border-bottom:1px solid var(--line);flex-wrap:wrap">' +
      '<button class="btn sm" type="button" data-act="att-all" data-v="present">' + UI.icon('check2') + ' الكل حاضر</button>' +
      '<button class="btn sm" type="button" data-act="att-all" data-v="absent">' + UI.icon('x') + ' الكل غايب</button>' +
      '<span class="badge ' + (meets ? 'ok' : 'warn') + '" style="margin-inline-start:auto;align-self:center">' +
        (meets ? 'يوم حصة' : 'مش يوم المجموعة') + '</span>' +
      '</div>';

    body += '<div id="attList">';
    students.forEach(function (s) {
      var cur = existing[s.id] ? existing[s.id].status : '';
      body += attRow(s, cur);
    });
    body += '</div>';

    var counts = { present: 0, late: 0, excused: 0, absent: 0, none: 0 };
    students.forEach(function (s) {
      var k = existing[s.id] ? existing[s.id].status : 'none';
      counts[k] = (counts[k] || 0) + 1;
    });
    body += '<div style="padding:14px 16px;border-top:1px solid var(--line);display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:var(--surface-2)">' +
      '<span class="card-sub" id="attSummary">' + counts.present + ' حاضر · ' + counts.late + ' متأخر · ' +
        counts.excused + ' بعذر · ' + counts.absent + ' غايب' + (counts.none ? ' · ' + counts.none + ' لسه' : '') + '</span>' +
      '<button class="btn primary" type="button" data-act="att-save" data-g="' + g.id + '" data-d="' + date + '" style="margin-inline-start:auto">' +
        UI.icon('check') + ' حفظ التحضير</button></div>';
    body += '</div>';

    return {
      title: 'التحضير',
      sub: g.name + ' · ' + C.DAYS_AR[dow] + ' ' + C.fmtDateShort(date),
      actions: '',
      body: body
    };
  };

  var ATT_STATES = [['present', 'حاضر'], ['late', 'متأخر'], ['excused', 'بعذر'], ['absent', 'غايب']];

  function attRow(s, cur) {
    return '<div class="attend-row" data-sid="' + s.id + '" data-status="' + esc(cur) + '">' +
      '<div class="ar-who">' + UI.avatar(s.name, 'sm') + '<span class="nm">' + esc(s.name) + '</span></div>' +
      '<span class="st-seg">' +
        ATT_STATES.map(function (o) {
          return '<button type="button" data-st="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') +
            '" data-act="att-set" data-id="' + s.id + '" data-v="' + o[0] + '">' + o[1] + '</button>';
        }).join('') +
      '</span></div>';
  }

  window.ACT['att-set'] = function (btn) {
    var row = btn.closest('.attend-row');
    var seg = row.querySelector('.st-seg');
    Array.prototype.forEach.call(seg.children, function (c) { c.classList.remove('on'); });
    btn.classList.add('on');
    row.dataset.status = btn.dataset.v;
    updateAttSummary();
  };
  window.ACT['att-all'] = function (btn) {
    var v = btn.dataset.v;
    UI.$$('#attList .attend-row').forEach(function (row) {
      row.dataset.status = v;
      Array.prototype.forEach.call(row.querySelectorAll('.st-seg button'), function (c) {
        c.classList.toggle('on', c.dataset.st === v);
      });
    });
    updateAttSummary();
  };
  function updateAttSummary() {
    var rows = UI.$$('#attList .attend-row');
    var c = { present: 0, absent: 0, late: 0, excused: 0, none: 0 };
    rows.forEach(function (r) { c[r.dataset.status || 'none'] = (c[r.dataset.status || 'none'] || 0) + 1; });
    var el = document.getElementById('attSummary');
    if (el) el.textContent = c.present + ' حاضر · ' + c.late + ' متأخر · ' + c.excused + ' بعذر · ' + c.absent + ' غايب' +
      (c.none ? ' · ' + c.none + ' لسه' : '');
  }

  window.ACT['att-save'] = function (btn) {
    var st = S();
    var groupId = btn.dataset.g, date = btn.dataset.d;
    var rows = UI.$$('#attList .attend-row');
    var marked = rows.filter(function (r) { return !!r.dataset.status; });
    if (!marked.length) { UI.toast('حدد حضور طالب واحد على الأقل', { kind: 'bad' }); return; }

    function saveAtt() {
      var before = st.attendance.filter(function (a) { return a.groupId === groupId && a.date === date; });
      var snapshot = JSON.parse(JSON.stringify(before));
      st.attendance = st.attendance.filter(function (a) { return !(a.groupId === groupId && a.date === date); });
      marked.forEach(function (r) {
        st.attendance.push({
          id: C.uid('at'), groupId: groupId, date: date,
          studentId: r.dataset.sid, status: r.dataset.status
        });
      });
      window.App.commit('اتحفظ تحضير ' + marked.length + ' طالب', null, function () {
        st.attendance = st.attendance.filter(function (a) { return !(a.groupId === groupId && a.date === date); });
        snapshot.forEach(function (a) { st.attendance.push(a); });
        window.App.save(); window.App.render();
      });
      updateAttSummary();
    }

    /* يوم مش من مواعيد المجموعة: بنسأل بدل ما نمنع — السنتر بيعمل حصص تعويضية */
    var g = st.groups.filter(function (x) { return x.id === groupId; })[0];
    if (!g || C.groupMeetsOn(g, date)) { saveAtt(); return; }
    UI.confirm({
      title: 'مش يوم المجموعة',
      body: 'المجموعة دي مش بتجتمع ' + C.DAYS_AR[C.dayOf(date)] + '. متأكد إنك عايز تسجل حضور ' +
        C.fmtDateShort(date) + '؟ لو دي حصة تعويضية سجّلها عادي.',
      ok: 'سجّل الحضور'
    }).then(function (yes) { if (yes) saveAtt(); });
  };

  window.ACT['att-group'] = function (btn) {
    var d = document.getElementById('attDateIn');
    go('#/attendance?g=' + btn.dataset.id + '&d=' + (d ? d.value : C.today()));
  };
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'attDateIn') {
      var g = document.querySelector('.attend-head .chip.active');
      go('#/attendance' + (g ? '?g=' + g.dataset.id + '&d=' : '?d=') + e.target.value);
    }
  });

  /* ============================================================
     taking a payment
     ============================================================ */
  window.VIEWS.pay = function (params) {
    var st = S();
    var m = C.mNow();
    var preId = params.q && params.q.id;
    var term = window.App.ui.payTerm || '';
    var chosen = preId ? studentOf(preId) : null;

    var body = '';
    if (!st.students.length) {
      return {
        title: 'دفعة جديدة', sub: '', actions: '',
        body: '<div class="card"><div class="empty">' + UI.icon('wallet') +
          '<b>مفيش طلاب</b><p>ضيف طالب الأول عشان تسجل له دفعة.</p>' +
          '<button class="btn primary" type="button" data-act="student-new">طالب جديد</button></div></div>'
      };
    }

    if (!chosen) {
      var list = st.students.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
      if (term) {
        var t = term.toLowerCase();
        list = list.filter(function (s) {
          return (s.name || '').toLowerCase().indexOf(t) >= 0 || (s.phone || '').indexOf(t) >= 0 ||
            (s.guardianPhone || '').indexOf(t) >= 0;
        });
      }
      body += '<div class="card"><div class="card-head"><h3>اختار الطالب</h3>' +
        '<span class="card-act card-sub">' + st.students.length + ' طالب</span></div>' +
        '<div style="padding:12px 16px;border-bottom:1px solid var(--line);display:flex;gap:8px;align-items:center">' +
          '<input class="input" id="paySearch" placeholder="اكتب اسم الطالب أو رقمه" value="' + esc(term) + '" autocomplete="off">' +
          (term ? '<button class="btn sm ghost" type="button" data-act="pay-clear">امسح البحث</button>' : '') + '</div>';
      if (!list.length) {
        body += '<div class="empty" style="padding:24px"><p>مفيش نتايج.</p></div>';
      } else {
        body += '<div>';
        list.forEach(function (s) {
          var acc = C.studentAccount(st, s.id);
          body += '<div class="row click" data-act="goto" data-go="#/pay?id=' + s.id + '">' +
            UI.avatar(s.name, 'sm') +
            '<div class="row-main"><b>' + esc(s.name) + '</b>' +
              '<span class="row-sub">' + esc(s.grade || '') + (s.guardianPhone ? ' · ' + esc(s.guardianPhone) : '') + '</span></div>' +
            '<div class="row-end">' + (acc.arrearsP > 0
              ? '<span class="badge bad">عليه ' + C.fmtP(acc.arrearsP) + '</span>'
              : '<span class="badge ok dot">منتظم</span>') + '</div></div>';
        });
        body += '</div>';
      }
      body += '</div>';
      return {
        title: 'دفعة جديدة',
        sub: 'اختار الطالب اللي بيدفع',
        actions: '<button class="btn ghost" type="button" data-act="goto" data-go="#/payments">' + UI.icon('wallet') + '<span class="lbl">الدفعات</span></button>',
        body: body
      };
    }

    /* chosen student: the payment card */
    /* وقت فتح الشاشة: الضغطة التانية بسرعة على «غيّر» بتتجاهل (دبل تاب) */
    window.App.ui.payAt = Date.now();
    var acc = C.studentAccount(st, chosen.id);
    var due = acc.rows.filter(function (r) { return r.dueP > 0 && !r.future; });
    var dueTotal = due.reduce(function (a, r) { return a + r.dueP; }, 0);
    var nextMonth = C.mAdd(m, 1);
    var nextCharge = acc.rows.filter(function (r) { return r.month === nextMonth; })[0];
    var suggest = dueTotal > 0 ? dueTotal : (nextCharge ? nextCharge.chargedP : 0);

    body += '<div class="pay-grid">' +
      '<div class="card">' +
        '<div class="card-head">' + UI.avatar(chosen.name, 'sm') +
          '<h3>' + esc(chosen.name) + '</h3>' +
          '<button class="btn ghost sm card-act" type="button" data-act="pay-change">غيّر</button></div>' +
        '<div class="card-body">' +
          (acc.creditP > 0 ? '<div class="badge ok" style="margin-bottom:10px">رصيد له ' + C.fmtP(acc.creditP) + ' ج.م</div>' : '') +
          (due.length
            ? '<p class="card-sub" style="margin-bottom:8px">المطلوب منه دلوقتي:</p><div class="due-list">' +
              due.map(function (r) {
                return '<div class="due-item"><span class="m">' + esc(C.mLabel(r.month)) + '</span>' +
                  '<span class="a num">' + C.fmtP(r.dueP) + '</span></div>';
              }).join('') + '</div>' +
              '<div class="due-item" style="margin-top:8px;background:var(--bad-wash);border-color:transparent">' +
                '<span class="m" style="font-weight:700;color:var(--bad)">الإجمالي</span>' +
                '<span class="a num" style="color:var(--bad)">' + C.fmtP(dueTotal) + '</span></div>'
            : '<div class="badge ok dot" style="margin-bottom:10px">مفيش عليه متأخرات</div>' +
              (nextCharge ? '<p class="card-sub">الشهر الجاي (' + esc(C.mLabel(nextMonth)) + ') عليه ' + C.fmtP(nextCharge.chargedP) + ' ج.م. لو دفع دلوقتي بيتحسب مقدم.</p>'
                : '<p class="card-sub">مفيش اشتراك نشط للطالب ده.</p>')) +
        '</div>' +
        '<form data-form="payment" data-student="' + chosen.id + '" data-due="' + dueTotal + '">' +
          '<div class="card-body" style="border-top:1px solid var(--line)">' +
            '<label class="field"><span>المبلغ المدفوع</span>' +
              '<div class="money-in"><span class="cur">ج.م</span>' +
                '<input class="input num" name="amount" inputmode="decimal" required value="' +
                  (suggest ? C.fmtP(suggest).replace(/,/g, '') : '') + '" autocomplete="off"></div>' +
              '<span class="hint" id="payHint">' + (suggest ? 'متظبط على المطلوب. عدّله لو بيدفع مبلغ تاني.' : 'اكتب المبلغ.') + '</span></label>' +
            '<div class="chips" style="margin-bottom:12px">' +
              (dueTotal > 0 ? '<button class="chip sm" type="button" data-act="pay-fill" data-v="' + C.fmtP(dueTotal).replace(/,/g, '') + '">المطلوب كله</button>' : '') +
              (nextCharge ? '<button class="chip sm" type="button" data-act="pay-fill" data-v="' + C.fmtP(nextCharge.chargedP).replace(/,/g, '') + '">شهر ' + esc(C.mName(nextMonth)) + '</button>' : '') +
            '</div>' +
            '<label class="field"><span>طريقة الدفع</span>' +
              '<div class="seg full" id="payMethod">' +
                '<button type="button" class="on" data-v="cash">كاش</button>' +
                '<button type="button" data-v="wallet">محفظة</button>' +
                '<button type="button" data-v="bank">تحويل</button>' +
              '</div></label>' +
            '<label class="field"><span>تاريخ الدفع</span>' +
              '<input class="input" type="date" name="date" value="' + C.today() + '" max="' + C.today() + '">' +
              '<span class="hint" id="payDateText">التاريخ: <b>' + esc(UI.longDate(C.today())) + '</b></span></label>' +
            '<label class="field"><span>ملاحظة (اختياري)</span>' +
              '<input class="input" name="note" placeholder="مثال: دفع مع أخوه"></label>' +
          '</div>' +
          '<div style="padding:0 18px 18px">' +
            '<button class="btn primary block" type="submit" style="height:48px;font-size:1rem">' + UI.icon('check') + ' سجّل الدفعة</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
      '<div class="pay-card">' + statementMini(st, chosen.id) + '</div>' +
    '</div>';

    return {
      title: 'دفعة جديدة',
      sub: chosen.name + ' · إيصال رقم ' + C.nextReceiptNo(st),
      actions: '<button class="btn ghost" type="button" data-act="goto" data-go="#/student/' + chosen.id + '">' + UI.icon('users') + '<span class="lbl">ملف الطالب</span></button>',
      body: body
    };
  };

  function statementMini(st, id) {
    var acc = C.studentAccount(st, id);
    var rows = acc.rows.slice(-6);
    var html = '<div class="card"><div class="card-head"><h3>آخر الشهور</h3></div>';
    if (!rows.length) {
      html += '<div class="empty" style="padding:20px"><p>مفيش اشتراك.</p></div>';
    } else {
      html += '<div>';
      rows.forEach(function (r) {
        html += '<div class="row" style="padding:9px 14px">' +
          '<div class="row-main"><b style="font-size:var(--t-sm)">' + esc(C.mLabel(r.month)) + '</b></div>' +
          '<div class="row-end">' + (r.dueP === 0 ? '<span class="badge ok">مدفوع</span>'
            : '<span class="badge bad">' + C.fmtP(r.dueP) + '</span>') + '</div></div>';
      });
      html += '</div>';
    }
    return html + '</div>';
  }

  window.ACT['pay-clear'] = function () {
    window.App.ui.payTerm = '';
    window.App.render();
  };

  /* دبل تاب على صف الطالب: الضغطة التانية بتقع على «غيّر» اللي في نفس المكان،
     فكانت بترجّع العميل للقايمة وكإن الشاشة باظت. بنتجاهل الضغط لو قريب جداً. */
  window.ACT['pay-change'] = function () {
    if (Date.now() - (window.App.ui.payAt || 0) < 700) return;
    window.App.go('#/pay');
  };

  window.ACT['pay-fill'] = function (btn) {
    var input = document.querySelector('form[data-form="payment"] input[name=amount]');
    if (input) { input.value = btn.dataset.v; input.focus(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#payMethod button');
    if (!b) return;
    Array.prototype.forEach.call(b.parentNode.children, function (c) { c.classList.remove('on'); });
    b.classList.add('on');
  });

  window.ACT['form:payment'] = function (form) {
    var st = S();
    var studentId = form.dataset.student;
    var amountP = C.toP(form.elements.amount.value);
    if (amountP === null || amountP <= 0) { UI.toast('اكتب مبلغ صحيح أكبر من صفر', { kind: 'bad' }); return; }
    var date = form.elements.date.value || C.today();
    if (!C.isDate(date)) { UI.toast('التاريخ مش صحيح', { kind: 'bad' }); return; }
    if (date > C.today()) { UI.toast('مينفعش تسجل دفعة بتاريخ في المستقبل', { kind: 'bad' }); return; }
    var methodBtn = document.querySelector('#payMethod button.on');
    var method = methodBtn ? methodBtn.dataset.v : 'cash';
    var note = form.elements.note.value.trim();

    /* same student, same amount, same day, within two minutes: almost always a double tap */
    var recent = st.payments.filter(function (p) {
      return !p.voided && p.studentId === studentId && p.amountP === amountP && p.date === date &&
        (Date.now() - new Date(p.createdAt || 0).getTime()) < 120000;
    })[0];
    if (recent) {
      UI.confirm({
        title: 'دفعة مكررة؟',
        body: 'فيه دفعة بنفس المبلغ (' + C.fmtP(amountP) + ' ج.م) اتسجلت للطالب ده دلوقتي حالًا، إيصال رقم ' + recent.no + '. تسجلها تاني؟',
        ok: 'أيوه، سجلها', cancel: 'لأ، بلاش'
      }).then(function (yes) { if (yes) doPayment(studentId, amountP, date, method, note, true); });
      return;
    }
    doPayment(studentId, amountP, date, method, note, false);
  };

  function doPayment(studentId, amountP, date, method, note, force) {
    var st = S();
    var before = st.payments.length;
    var no = C.nextReceiptNo(st);
    var pay = {
      id: C.uid('pm'), no: no, studentId: studentId, date: date, amountP: amountP,
      method: method, note: note, voided: false, createdAt: new Date().toISOString()
    };
    st.payments.push(pay);
    st.settings.receiptSeq = no;
    var al = C.allocate(st, C.horizon(st));
    pay.parts = al.partsByPayment[pay.id] || [];
    window.App.save();
    var acc = C.studentAccount(st, studentId);
    window.App.go('#/student/' + studentId);
    paymentDone(pay, acc);
  }

  function paymentDone(pay, acc) {
    var st = S();
    var s = studentOf(pay.studentId);
    var cover = coverOf(pay).map(function (p) { return C.mLabel(p.month) + ' (' + C.fmtP(p.amountP) + ')'; });
    var body = '<div class="receipt-preview" id="rcPreview">' + receiptInner(pay, s) + '</div>' +
      '<div style="margin-top:12px" class="btn-row">' +
        '<button class="btn" type="button" data-act="receipt-print" data-id="' + pay.id + '">' + UI.icon('print') + ' طباعة</button>' +
        '<button class="btn" type="button" data-act="receipt-thermal" data-id="' + pay.id + '">حراري 80مم</button>' +
        '<button class="btn" type="button" data-act="receipt-wa" data-id="' + pay.id + '">' + UI.icon('wa') + ' واتساب</button>' +
      '</div>' +
      (cover.length ? '<p class="hint" style="margin-top:12px">اتحسبت على: ' + esc(cover.join('، ')) + '</p>' : '') +
      '<p class="hint">باقي عليه: <b>' + C.fmtP(acc.arrearsP) + ' ج.م</b>' +
      (acc.creditP > 0 ? ' · رصيد له: <b>' + C.fmtP(acc.creditP) + ' ج.م</b>' : '') + '</p>';

    UI.modal({
      title: 'تم تسجيل الدفعة',
      slim: false,
      body: body,
      foot: '<button class="btn" type="button" data-act="modal-close">تمام</button>' +
        '<span class="spacer"></span>' +
        '<button class="btn soft" type="button" data-act="pay-again" data-id="' + pay.studentId + '">دفعة تانية</button>'
    });
    UI.toast('اتسجلت ' + C.fmtP(pay.amountP) + ' ج.م — إيصال ' + pay.no, {
      kind: 'ok',
      action: {
        label: 'تراجع',
        fn: function () {
          var st2 = S();
          st2.payments = st2.payments.filter(function (p) { return p.id !== pay.id; });
          window.App.save(); window.App.render();
          UI.toast('اتلغت الدفعة', { kind: 'bad' });
        }
      }
    });
  }

  window.ACT['pay-again'] = function (btn) {
    UI.closeModal();
    go('#/pay?id=' + btn.dataset.id);
  };

  function receiptInner(pay, s) {
    var st = S();
    var cover = coverOf(pay).map(function (p) { return C.mLabel(p.month); });
    return '<div class="rc"><h4>' + esc(st.settings.centerName || 'السنتر') + '</h4>' +
      '<p>' + esc(st.settings.phone || '') + '</p></div>' +
      '<div class="big num">' + C.fmtP(pay.amountP) + ' ج.م</div>' +
      '<table>' +
        '<tr><td>رقم الإيصال</td><td>#' + esc(pay.no) + '</td></tr>' +
        '<tr><td>التاريخ</td><td>' + esc(C.fmtDate(pay.date)) + '</td></tr>' +
        '<tr><td>الطالب</td><td>' + esc(s ? s.name : '') + '</td></tr>' +
        '<tr><td>طريقة الدفع</td><td>' + methodLabel(pay.method) + '</td></tr>' +
        (cover.length ? '<tr><td>عن</td><td>' + esc(cover.join('، ')) + '</td></tr>' : '') +
      '</table>' +
      '<div class="thx">شكرًا لكم · ' + esc(st.settings.centerName || '') + '</div>';
  }

  function receiptDoc(pay, opts) {
    var st = S(), s = studentOf(pay.studentId);
    var acc = C.studentAccount(st, pay.studentId);
    var cover = coverOf(pay).map(function (p) { return C.mLabel(p.month) + ' — ' + C.fmtP(p.amountP); });
    return '<div class="p-doc' + (opts && opts.thermal ? ' p-rc' : '') + '">' +
      '<div class="p-head"><div class="p-brand"><b>' + esc(st.settings.centerName || 'السنتر') + '</b>' +
        '<span>' + esc(st.settings.phone || '') + (st.settings.address ? ' · ' + esc(st.settings.address) : '') + '</span></div>' +
        '<div class="p-kind"><b>إيصال استلام</b><span>#' + esc(pay.no) + ' · ' + esc(C.fmtDate(pay.date)) + '</span></div></div>' +
      '<table class="p-t"><tbody>' +
        '<tr><th style="width:34%">الطالب</th><td>' + esc(s ? s.name : '') + '</td></tr>' +
        '<tr><th>طريقة الدفع</th><td>' + methodLabel(pay.method) + '</td></tr>' +
        (cover.length ? '<tr><th>عن</th><td>' + cover.map(esc).join('<br>') + '</td></tr>' : '') +
        (pay.note ? '<tr><th>ملاحظة</th><td>' + esc(pay.note) + '</td></tr>' : '') +
        '<tr><th>المبلغ</th><td><b>' + C.fmtP(pay.amountP) + ' ج.م</b></td></tr>' +
        '<tr><th>المتبقي عليه</th><td>' + C.fmtP(acc.arrearsP) + ' ج.م</td></tr>' +
      '</tbody></table>' +
      '<div class="p-sign"><div>توقيع المستلم</div><div>إيصال رقم ' + esc(pay.no) + '</div></div></div>';
  }

  window.ACT['receipt-print'] = function (btn) {
    var pay = S().payments.filter(function (p) { return p.id === btn.dataset.id; })[0];
    if (!pay) return;
    UI.printHTML(receiptDoc(pay));
  };
  window.ACT['receipt-thermal'] = function (btn) {
    var pay = S().payments.filter(function (p) { return p.id === btn.dataset.id; })[0];
    if (!pay) return;
    UI.printHTML(receiptDoc(pay, { thermal: true }));
  };
  window.ACT['receipt-show'] = function (btn) {
    var pay = S().payments.filter(function (p) { return p.id === btn.dataset.id; })[0];
    if (!pay) return;
    var s = studentOf(pay.studentId);
    UI.modal({
      title: 'إيصال #' + pay.no,
      slim: true,
      body: '<div class="receipt-preview">' + receiptInner(pay, s) + '</div>',
      foot: '<button class="btn" type="button" data-act="receipt-print" data-id="' + pay.id + '">' + UI.icon('print') + ' طباعة</button>' +
        '<button class="btn" type="button" data-act="receipt-wa" data-id="' + pay.id + '">' + UI.icon('wa') + ' واتساب</button>'
    });
  };
  window.ACT['receipt-wa'] = function (btn) {
    var st = S();
    var pay = st.payments.filter(function (p) { return p.id === btn.dataset.id; })[0];
    if (!pay) return;
    var s = studentOf(pay.studentId);
    var cover = coverOf(pay).map(function (p) { return C.mLabel(p.month); });
    var acc = C.studentAccount(st, pay.studentId);
    var text = (st.settings.centerName || 'السنتر') + '\n' +
      'إيصال رقم ' + pay.no + ' — ' + C.fmtDate(pay.date) + '\n' +
      'الطالب: ' + (s ? s.name : '') + '\n' +
      'المبلغ: ' + C.fmtP(pay.amountP) + ' ج.م (' + methodLabel(pay.method) + ')\n' +
      (cover.length ? 'عن: ' + cover.join('، ') + '\n' : '') +
      'المتبقي: ' + C.fmtP(acc.arrearsP) + ' ج.م\nشكرًا لكم.';
    UI.waOpen(s ? (s.guardianPhone || s.phone) : '', text);
  };

  window.ACT['payment-void'] = function (btn) {
    var st = S();
    var pay = st.payments.filter(function (p) { return p.id === btn.dataset.id; })[0];
    if (!pay) return;
    UI.modal({
      title: 'إلغاء الإيصال #' + pay.no,
      slim: true,
      body: '<p class="card-sub" style="margin-bottom:12px">الإيصال هيفضل في السجل برقمه، بس المبلغ هيتشال من الحساب والمحصّل. الرقم مش هيتستخدم تاني.</p>' +
        '<form data-form="void" data-id="' + pay.id + '">' +
        '<label class="field"><span>سبب الإلغاء</span>' +
          '<input class="input" name="reason" required placeholder="مثال: اتسجلت بالغلط / رجع المبلغ"></label>' +
        '<div class="modal-foot" style="margin:12px -18px -18px;padding:14px 18px">' +
          '<button class="btn" type="button" data-act="modal-close">رجوع</button><span class="spacer"></span>' +
          '<button class="btn danger" type="submit">الغي الإيصال</button></div></form>'
    });
  };

  window.ACT['form:void'] = function (form) {
    var st = S();
    var pay = st.payments.filter(function (p) { return p.id === form.dataset.id; })[0];
    if (!pay) return;
    var reason = form.elements.reason.value.trim();
    if (!reason) { UI.toast('اكتب سبب الإلغاء', { kind: 'bad' }); return; }
    pay.voided = true;
    pay.voidReason = reason;
    pay.voidedAt = new Date().toISOString();
    UI.closeModal();
    window.App.commit('اتلغى الإيصال #' + pay.no);
  };

  /* ============================================================
     payments list
     ============================================================ */
  window.VIEWS.payments = function (params) {
    var st = S();
    var q = params.q || {};
    var month = C.isMonth(q.m || '') ? q.m : C.mNow();
    var method = q.t || '';
    var list = st.payments.filter(function (p) { return !p.voided; })
      .filter(function (p) { return C.mKey(p.date) === month; })
      .filter(function (p) { return !method || p.method === method; })
      .sort(function (a, b) { return a.date === b.date ? (b.no || 0) - (a.no || 0) : (a.date < b.date ? 1 : -1); });
    var total = list.reduce(function (a, p) { return a + p.amountP; }, 0);
    var al = C.allocate(st, C.horizon(st));

    var body = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px">' +
      '<div class="btn-row">' +
        '<button class="btn icon sm" type="button" data-act="goto" data-go="#/payments?m=' + C.mAdd(month, -1) + (method ? '&t=' + method : '') + '" aria-label="الشهر السابق">' + UI.icon('prev') + '</button>' +
        '<span class="chip" style="pointer-events:none">' + esc(C.mLabel(month)) + '</span>' +
        '<button class="btn icon sm" type="button" data-act="goto" data-go="#/payments?m=' + C.mAdd(month, 1) + (method ? '&t=' + method : '') + '" aria-label="الشهر التالي">' + UI.icon('next') + '</button>' +
      '</div>' +
      '<div class="chips">' +
        ['', 'cash', 'wallet', 'bank'].map(function (k) {
          return '<button class="chip sm' + (method === k ? ' active' : '') + '" type="button" data-act="goto" data-go="#/payments?m=' + month + (k ? '&t=' + k : '') + '">' +
            (k ? methodLabel(k) : 'الكل') + '</button>';
        }).join('') +
      '</div>' +
      '<span class="badge brand" style="margin-inline-start:auto">' + list.length + ' دفعة · ' + C.fmtP(total) + ' ج.م</span>' +
      '</div>';

    if (!list.length) {
      body += '<div class="card"><div class="empty">' + UI.icon('wallet') +
        '<b>مفيش دفعات في ' + esc(C.mLabel(month)) + '</b><p>الدفعات اللي بتتسجل بتظهر هنا ومعاها الإيصالات.</p>' +
        '<button class="btn primary" type="button" data-act="pay-new">' + UI.icon('plus') + ' دفعة جديدة</button></div></div>';
    } else {
      body += '<div class="card"><div class="tw"><table class="t"><thead><tr>' +
        '<th>#</th><th>الطالب</th><th class="hide-sm">التاريخ</th><th class="hide-sm">عن</th>' +
        '<th>الطريقة</th><th class="end">المبلغ</th><th class="end"></th></tr></thead><tbody>';
      list.forEach(function (p) {
        var s = studentOf(p.studentId);
        var cover = coverOf(p, al).map(function (x) { return C.mName(x.month); }).join(' · ');
        body += '<tr>' +
          '<td><b class="num">' + esc(p.no) + '</b></td>' +
          '<td><div class="t-name">' + UI.avatar(s ? s.name : '؟', 'sm') +
            '<div><b>' + esc(s ? s.name : '—') + '</b></div></div></td>' +
          '<td class="hide-sm num">' + esc(C.fmtDateShort(p.date)) + '</td>' +
          '<td class="hide-sm"><span class="row-sub">' + esc(cover) + '</span></td>' +
          '<td><span class="badge">' + methodLabel(p.method) + '</span></td>' +
          '<td class="end num"><b>' + C.fmtP(p.amountP) + '</b></td>' +
          '<td class="end"><button class="btn ghost icon sm" type="button" data-act="receipt-show" data-id="' + p.id + '" aria-label="الإيصال">' + UI.icon('print') + '</button></td>' +
        '</tr>';
      });
      body += '</tbody></table></div></div>';
    }

    return {
      title: 'الدفعات',
      sub: 'كل دفعة بإيصالها',
      actions: '<button class="btn primary" type="button" data-act="pay-new">' + UI.icon('plus') + '<span class="lbl">دفعة جديدة</span></button>',
      body: body
    };
  };
})();
