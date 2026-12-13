/* ============================================================
   نبض — modals.js
   حجز موعد · تعديل زيارة · مريض · تحصيل
   Each function opens one sheet and commits through App.
   ============================================================ */
window.MODALS = (function () {
  'use strict';
  var C = window.NABD, UI = window.UI, esc = UI.esc, icon = UI.icon;
  var P = window.PRINT;

  function patientOf(id) {
    return (App.S.patients || []).filter(function (p) { return p.id === id; })[0] || null;
  }

  function err(box, msg) {
    var el = document.querySelector('[data-err]');
    if (el) el.textContent = msg || '';
    if (box) box.classList.toggle('bad', !!msg);
  }

  /* ============================================================
     booking
     ============================================================ */
  function book(opts) {
    opts = opts || {};
    var chosen = opts.patientId || null;
    var date = opts.date || App.ui.date || C.today();
    var s = App.S.settings;

    function body() {
      var p = chosen ? patientOf(chosen) : null;
      var h = '';

      h += '<div class="field"><span class="label">المريض <span class="req">*</span></span>';
      if (p) {
        h += '<div style="display:flex;align-items:center;gap:9px;padding:8px 10px;border:1px solid var(--line);' +
          'border-radius:var(--r-sm);background:var(--surface-2)">' + UI.avatar(p.name, 'sm') +
          '<span style="flex:1 1 auto;min-width:0"><b style="display:block;font-size:var(--t-md)">' + esc(p.name) + '</b>' +
          '<span class="hint">' + esc([p.code, p.phone].filter(Boolean).join(' · ')) + '</span></span>' +
          '<button class="btn sm ghost" type="button" data-m="unpick">تغيير</button></div>';
      } else {
        h += '<div class="search">' + icon('search') +
          '<input class="input" id="bookSearch" type="search" placeholder="دوّر باسم المريض أو التليفون" autocomplete="off"></div>' +
          '<div class="pick" id="bookPick" style="margin-top:8px;max-height:172px">' + pickList('') + '</div>' +
          '<button class="btn sm ghost" type="button" data-m="newpat" style="margin-top:6px;align-self:flex-start">' +
          icon('plus') + ' مريض جديد</button>';
      }
      h += '</div>';

      h += '<div id="newPatBox"' + (opts.newPatient ? '' : ' hidden') + '>' +
        '<div class="grid2">' +
          '<label class="field"><span class="label">اسم المريض <span class="req">*</span></span>' +
            '<input class="input" name="pname" maxlength="60" placeholder="الاسم بالكامل"></label>' +
          '<label class="field"><span class="label">التليفون</span>' +
            '<input class="input tnum" name="pphone" inputmode="tel" maxlength="20" dir="ltr" placeholder="01xxxxxxxxx"></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label class="field"><span class="label">السن</span>' +
            '<input class="input tnum" name="page" inputmode="numeric" maxlength="3" placeholder="35"></label>' +
          '<label class="field"><span class="label">النوع</span>' +
            '<select class="select" name="pgender"><option value="m">ذكر</option><option value="f">أنثى</option></select></label>' +
        '</div></div>';

      h += '<div class="grid2" style="margin-top:4px">' +
        '<label class="field"><span class="label">التاريخ <span class="req">*</span></span>' +
          '<input type="hidden" name="date" value="' + esc(date) + '">' +
          '<button class="btn datebtn block" type="button" data-m="pickdate">' + icon('calendar') +
            '<span data-datelabel>' + esc(C.fmtDateAr(date)) + '</span></button></label>' +
        '<label class="field"><span class="label">الوقت <span class="req">*</span></span>' +
          '<input class="input" name="time" type="time" step="' + (s.slotMin * 60) + '" value="' +
          esc(opts.time || s.openTime) + '" required></label>' +
        '</div>';

      h += '<div class="grid2">' +
        '<label class="field"><span class="label">نوع الزيارة</span>' +
          '<select class="select" name="type">' + C.TYPES.map(function (t) {
            return '<option' + (t === 'كشف' ? ' selected' : '') + '>' + esc(t) + '</option>';
          }).join('') + '</select></label>' +
        '<label class="field"><span class="label">قيمة الكشف</span>' +
          '<input class="input tnum" name="fee" inputmode="decimal" value="' + C.fmtP(s.defaultFeeP) + '"></label>' +
        '</div>';

      h += '<label class="field"><span class="label">شكوى / ملاحظة (اختياري)</span>' +
        '<input class="input" name="notes" maxlength="120" placeholder="مثال: صداع من ٣ أيام"></label>' +
        '<div class="err" data-err></div>';
      return h;
    }

    function pickList(term) {
      var list = (App.S.patients || []).filter(function (p) {
        if (!term) return true;
        return [p.name, p.phone, p.code].join(' ').toLowerCase().indexOf(term.toLowerCase()) >= 0;
      }).sort(function (a, b) {
        return String(a.name).localeCompare(String(b.name), 'ar');
      }).slice(0, 40);
      if (!list.length) {
        return '<div style="padding:12px;color:var(--muted);font-size:var(--t-sm)">مفيش مريض بالاسم ده. سجّله من «مريض جديد».</div>';
      }
      return list.map(function (p) {
        return '<button class="pick-item" type="button" data-m="pick" data-id="' + p.id + '">' +
          UI.avatar(p.name, 'sm') +
          '<span class="pi-main"><span class="pi-name">' + esc(p.name) + '</span>' +
          '<span class="pi-meta">' + esc([p.code, p.phone].filter(Boolean).join(' · ')) + '</span></span>' +
          '</button>';
      }).join('');
    }

    function redraw() {
      document.querySelector('.modal-body').innerHTML = body();
      wire();
    }

    function wire() {
      var box = document.querySelector('#bookSearch');
      if (box) {
        box.addEventListener('input', function () {
          var pick = document.querySelector('#bookPick');
          if (pick) pick.innerHTML = pickList(box.value);
        });
      }
    }

    var shut = UI.modal({
      title: 'حجز موعد',
      body: body(),
      foot: '<button class="btn" type="button" data-m="cancel">إلغاء</button>' +
        '<button class="btn primary" type="button" data-m="save">حجز</button>'
    });
    wire();

    var host = document.querySelector('#modalHost');
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]');
      if (!b) return;
      var act = b.getAttribute('data-m');
      if (act === 'cancel') { shut(); return; }
      if (act === 'pick') {
        chosen = b.getAttribute('data-id');
        opts.newPatient = false;
        redraw();
        return;
      }
      if (act === 'unpick') { chosen = null; redraw(); return; }
      if (act === 'pickdate') {
        var hid = document.querySelector('[name=date]');
        var lab = document.querySelector('[data-datelabel]');
        PICKER.day({
          value: hid.value, title: 'يوم الزيارة',
          onPick: function (d) {
            hid.value = d;
            if (lab) lab.textContent = C.fmtDateAr(d);
          }
        });
        return;
      }
      if (act === 'newpat') {
        chosen = null;
        opts.newPatient = true;
        redraw();
        var nm = document.querySelector('[name=pname]');
        if (nm) nm.focus();
        return;
      }
      if (act === 'save') save();
    });

    function save() {
      var bodyEl = document.querySelector('.modal-body');
      var q = function (n) { return bodyEl.querySelector('[name=' + n + ']'); };
      var dateV = q('date').value, timeV = q('time').value;
      var feeP = C.toP(q('fee').value);
      var pname = q('pname') ? q('pname').value.trim() : '';
      var pphone = q('pphone') ? q('pphone').value.trim() : '';

      if (!chosen && !pname) { err(q('fee'), 'اختار مريض من القائمة أو اكتب اسم مريض جديد.'); return; }
      if (!C.isDate(dateV)) { err(null, 'التاريخ مش صحيح.'); return; }
      if (!C.isTime(timeV)) { err(null, 'الوقت مش صحيح.'); return; }
      if (feeP === null || feeP < 0) { err(q('fee'), 'قيمة الكشف مش صحيحة.'); return; }

      var patientId = chosen;
      var created = null;
      if (!patientId) {
        var age = q('page') && q('page').value ? parseInt(q('page').value, 10) : null;
        created = {
          id: C.uid('pt'),
          code: C.nextPatientCode(App.S),
          name: pname,
          phone: pphone,
          ageYears: age && age > 0 && age < 130 ? age : null,
          gender: q('pgender') ? q('pgender').value : 'm',
          address: '', allergies: '', chronic: '', notes: '',
          createdAt: new Date().toISOString()
        };
        App.S.patients.push(created);
        patientId = created.id;
      }

      var visit = {
        id: C.uid('v'),
        patientId: patientId,
        date: dateV,
        time: timeV,
        queueNo: C.nextQueueNo(App.S, dateV),
        type: q('type').value,
        status: 'waiting',
        feeP: feeP,
        notes: q('notes').value.trim(),
        dx: '',
        rx: [],
        createdAt: new Date().toISOString()
      };
      App.S.visits.push(visit);
      App.ui.date = dateV;
      shut();
      App.commit(created
        ? 'اتسجل ' + created.name + ' وحجزنا له موعد الساعة ' + C.timeLabel(timeV)
        : 'اتحجز موعد الساعة ' + C.timeLabel(timeV), function () {
        App.go('#/');
      }, function () {
        App.S.visits = App.S.visits.filter(function (v) { return v.id !== visit.id; });
        if (created) App.S.patients = App.S.patients.filter(function (p) { return p.id !== created.id; });
        App.commit('اتلغى الحجز');
      });
    }
  }

  /* ============================================================
     the visit sheet
     ============================================================ */
  function visit(visitId) {
    var v = (App.S.visits || []).filter(function (x) { return x.id === visitId; })[0];
    if (!v) return;
    var p = patientOf(v.patientId);
    var acc = p ? C.patientAccount(App.S, p.id) : null;
    var row = acc ? acc.rows.filter(function (r) { return r.visitId === v.id; })[0] : null;

    function rxRow(r) {
      r = r || {};
      return '<div class="rxrow" style="display:grid;grid-template-columns:1.4fr 1fr 62px 26px;gap:6px;margin-bottom:6px">' +
        '<input class="input" name="rxdrug" placeholder="اسم الدواء" value="' + esc(r.drug || '') + '" maxlength="60">' +
        '<input class="input" name="rxdose" placeholder="الجرعة" value="' + esc(r.dose || '') + '" maxlength="40">' +
        '<input class="input tnum" name="rxdays" placeholder="أيام" inputmode="numeric" value="' + esc(r.days || '') + '" maxlength="3">' +
        '<button class="btn ghost icon sm" type="button" data-m="rxdel" aria-label="حذف">' + icon('x') + '</button>' +
        '</div>';
    }

    var body = '<form data-form="visit" data-id="' + v.id + '">' +
      '<div style="display:flex;align-items:center;gap:9px;margin-bottom:14px">' + UI.avatar(p ? p.name : '؟') +
        '<div style="min-width:0"><b style="display:block">' + esc(p ? p.name : '—') + '</b>' +
        '<span class="hint">' + esc([p && p.code, C.longDate(v.date), C.timeLabel(v.time), 'دور ' + (v.queueNo || '—')]
          .filter(Boolean).join(' · ')) + '</span></div></div>' +

      '<div class="grid3">' +
        '<label class="field"><span class="label">الحالة</span><select class="select" name="status">' +
          Object.keys(C.STATUS).map(function (k) {
            return '<option value="' + k + '"' + (v.status === k ? ' selected' : '') + '>' + esc(C.STATUS[k]) + '</option>';
          }).join('') + '</select></label>' +
        '<label class="field"><span class="label">النوع</span><select class="select" name="type">' +
          C.TYPES.map(function (t) {
            return '<option' + (v.type === t ? ' selected' : '') + '>' + esc(t) + '</option>';
          }).join('') + '</select></label>' +
        '<label class="field"><span class="label">الكشف</span>' +
          '<input class="input tnum" name="fee" inputmode="decimal" value="' + C.fmtP(v.feeP) + '"></label>' +
      '</div>' +

      '<label class="field"><span class="label">التشخيص</span>' +
        '<input class="input" name="dx" maxlength="120" value="' + esc(v.dx || '') + '" placeholder="مثال: التهاب حلق"></label>' +
      '<label class="field"><span class="label">تعليمات / ملاحظات</span>' +
        '<textarea class="textarea" name="notes" maxlength="400" placeholder="راحة، سوائل، متابعة بعد أسبوع">' + esc(v.notes || '') + '</textarea></label>' +

      '<div class="field"><span class="label">الروشتة</span>' +
        '<div id="rxRows">' + ((v.rx && v.rx.length) ? v.rx.map(rxRow).join('') : rxRow()) + '</div>' +
        '<button class="btn sm ghost" type="button" data-m="rxadd" style="align-self:flex-start;margin-top:2px">' +
        icon('plus') + ' دواء</button></div>' +

      (row ? '<div class="hint" style="margin-bottom:8px">مدفوع على الزيارة دي: ' + C.fmtP(row.paidP) +
        ' ج.م · الباقي: ' + C.fmtP(row.dueP) + ' ج.م</div>' : '') +
      '<div class="err" data-err></div>' +
      '</form>';

    var foot = '<button class="btn" type="button" data-m="rxprint">' + icon('print') + ' روشتة</button>' +
      (row && row.dueP > 0 ? '<button class="btn" type="button" data-m="pay">' + icon('cash') + ' تحصيل</button>' : '') +
      '<button class="btn primary" type="button" data-m="save">حفظ</button>';

    var shut = UI.modal({ title: 'زيارة', body: body, foot: foot });
    var host = document.querySelector('#modalHost');

    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]');
      if (!b) return;
      var act = b.getAttribute('data-m');
      if (act === 'rxadd') {
        var rows = document.querySelector('#rxRows');
        var tmp = document.createElement('div');
        tmp.innerHTML = rxRow();
        rows.appendChild(tmp.firstChild);
        return;
      }
      if (act === 'rxdel') {
        var rowEl = b.closest('.rxrow');
        var rowsEl = document.querySelector('#rxRows');
        if (rowEl && rowsEl.children.length > 1) rowEl.remove();
        else if (rowEl) {
          rowEl.querySelectorAll('input').forEach(function (i) { i.value = ''; });
        }
        return;
      }
      if (act === 'rxprint') { save(true); return; }
      if (act === 'pay') { shut(); collect(p.id); return; }
      if (act === 'save') { save(false); return; }
    });

    function save(andPrint) {
      var bodyEl = document.querySelector('.modal-body');
      var q = function (n) { return bodyEl.querySelector('[name=' + n + ']'); };
      var feeP = C.toP(q('fee').value);
      if (feeP === null || feeP < 0) { err(q('fee'), 'قيمة الكشف مش صحيحة.'); return; }

      var rx = [];
      Array.prototype.forEach.call(bodyEl.querySelectorAll('.rxrow'), function (r) {
        var drug = r.querySelector('[name=rxdrug]').value.trim();
        if (!drug) return;
        rx.push({
          drug: drug,
          dose: r.querySelector('[name=rxdose]').value.trim(),
          days: r.querySelector('[name=rxdays]').value.trim(),
          note: ''
        });
      });

      v.status = q('status').value;
      v.type = q('type').value;
      v.feeP = feeP;
      v.dx = q('dx').value.trim();
      v.notes = q('notes').value.trim();
      v.rx = rx;
      if (v.status === 'in' && !v.startedAt) v.startedAt = new Date().toISOString();
      if (v.status === 'done') v.endedAt = new Date().toISOString();
      shut();
      App.commit('اتحفظت الزيارة', null, null);
      if (andPrint) setTimeout(function () { UI.printHTML(P.rx(App.S, v, p)); }, 120);
    }
  }

  /* ============================================================
     patient form
     ============================================================ */
  function patientForm(id) {
    var p = id ? patientOf(id) : null;
    var body = '<form data-form="patient" data-id="' + (p ? p.id : '') + '">' +
      '<div class="grid2">' +
        '<label class="field"><span class="label">الاسم <span class="req">*</span></span>' +
          '<input class="input" name="name" maxlength="60" value="' + esc(p ? p.name : '') + '" required></label>' +
        '<label class="field"><span class="label">التليفون</span>' +
          '<input class="input tnum" name="phone" inputmode="tel" maxlength="20" dir="ltr" value="' +
          esc(p ? p.phone : '') + '"></label>' +
      '</div>' +
      '<div class="grid3">' +
        '<label class="field"><span class="label">السن</span>' +
          '<input class="input tnum" name="age" inputmode="numeric" maxlength="3" value="' +
          esc(p && p.ageYears ? p.ageYears : '') + '"></label>' +
        '<label class="field"><span class="label">النوع</span><select class="select" name="gender">' +
          '<option value="m"' + (p && p.gender === 'f' ? '' : ' selected') + '>ذكر</option>' +
          '<option value="f"' + (p && p.gender === 'f' ? ' selected' : '') + '>أنثى</option></select></label>' +
        '<label class="field"><span class="label">الكود</span>' +
          '<input class="input tnum" name="code" maxlength="12" value="' +
          esc(p ? p.code : C.nextPatientCode(App.S)) + '"></label>' +
      '</div>' +
      '<label class="field"><span class="label">العنوان</span>' +
        '<input class="input" name="address" maxlength="90" value="' + esc(p ? p.address : '') + '"></label>' +
      '<div class="grid2">' +
        '<label class="field"><span class="label">حساسية</span>' +
          '<input class="input" name="allergies" maxlength="80" value="' + esc(p ? p.allergies : '') + '" placeholder="بنسلين، ..."></label>' +
        '<label class="field"><span class="label">أمراض مزمنة</span>' +
          '<input class="input" name="chronic" maxlength="80" value="' + esc(p ? p.chronic : '') + '" placeholder="ضغط، سكر، ..."></label>' +
      '</div>' +
      '<label class="field"><span class="label">ملاحظات</span>' +
        '<textarea class="textarea" name="notes" maxlength="400">' + esc(p ? p.notes : '') + '</textarea></label>' +
      '<div class="err" data-err></div>' +
      '</form>';

    var shut = UI.modal({
      title: p ? 'تعديل بيانات المريض' : 'مريض جديد',
      body: body,
      foot: '<button class="btn" type="button" data-m="cancel">إلغاء</button>' +
        '<button class="btn primary" type="button" data-m="save">حفظ</button>'
    });

    document.querySelector('#modalHost').addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]');
      if (!b) return;
      if (b.getAttribute('data-m') === 'cancel') { shut(); return; }
      if (b.getAttribute('data-m') === 'save') save();
    });

    function save() {
      var bodyEl = document.querySelector('.modal-body');
      var q = function (n) { return bodyEl.querySelector('[name=' + n + ']'); };
      var name = q('name').value.trim();
      if (!name) { err(q('name'), 'الاسم مطلوب.'); return; }
      var code = q('code').value.trim();
      var dup = (App.S.patients || []).some(function (x) { return x.code === code && (!p || x.id !== p.id); });
      if (code && dup) { err(q('code'), 'الكود ده مستخدم لمريض تاني.'); return; }
      var age = q('age').value ? parseInt(q('age').value, 10) : null;

      var rec = p || { id: C.uid('pt'), createdAt: new Date().toISOString() };
      rec.name = name;
      rec.phone = q('phone').value.trim();
      rec.ageYears = age && age > 0 && age < 130 ? age : null;
      rec.gender = q('gender').value;
      rec.code = code || C.nextPatientCode(App.S);
      rec.address = q('address').value.trim();
      rec.allergies = q('allergies').value.trim();
      rec.chronic = q('chronic').value.trim();
      rec.notes = q('notes').value.trim();
      if (!p) App.S.patients.push(rec);
      shut();
      App.commit(p ? 'اتحدثت بيانات المريض' : 'اتسجل ' + rec.name, function () {
        if (!p) App.go('#/patient/' + rec.id);
      });
    }
  }

  /* ============================================================
     collect
     ============================================================ */
  function collect(patientId) {
    var p = patientOf(patientId);
    if (!p) return;
    var acc = C.patientAccount(App.S, patientId);
    var due = acc.rows.filter(function (r) { return r.dueP > 0; });

    var body = '<form data-form="collect" data-id="' + p.id + '">' +
      '<div style="display:flex;align-items:center;gap:9px;margin-bottom:12px">' + UI.avatar(p.name) +
        '<div><b style="display:block">' + esc(p.name) + '</b><span class="hint">' +
        esc([p.code, p.phone].filter(Boolean).join(' · ')) + '</span></div></div>' +

      '<div class="stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">' +
        '<div class="stat"><span class="stat-l">مستحق</span><span class="stat-v sm">' + UI.money(acc.chargedP) + '</span></div>' +
        '<div class="stat ok"><span class="stat-l">مدفوع</span><span class="stat-v sm">' + UI.money(acc.paidP) + '</span></div>' +
        '<div class="stat' + (acc.arrearsP ? ' bad' : '') + '"><span class="stat-l">متأخر</span>' +
        '<span class="stat-v sm">' + UI.money(acc.arrearsP) + '</span></div></div>' +

      (due.length ? '<table class="table" style="margin-bottom:12px"><tbody>' + due.map(function (r) {
        return '<tr><td>' + esc(C.fmtDateShort(r.date)) + '</td><td>' + esc(r.type) + '</td>' +
          '<td class="num">' + C.fmtP(r.dueP) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="hint" style="margin-bottom:12px">مفيش متأخرات. أي مبلغ هنا يبقى رصيد له.</p>') +

      '<div class="grid2">' +
        '<label class="field"><span class="label">المبلغ <span class="req">*</span></span>' +
          '<input class="input tnum" name="amount" inputmode="decimal" value="' +
          (acc.arrearsP ? C.fmtP(acc.arrearsP) : '') + '" required></label>' +
        '<label class="field"><span class="label">الطريقة</span>' +
          '<select class="select" name="method"><option value="cash">كاش</option>' +
          '<option value="wallet">محفظة إلكترونية</option></select></label>' +
      '</div>' +
      '<label class="field"><span class="label">ملاحظة</span>' +
        '<input class="input" name="note" maxlength="80"></label>' +
      '<div class="err" data-err></div>' +
      '</form>';

    var shut = UI.modal({
      title: 'تحصيل',
      body: body,
      foot: '<button class="btn" type="button" data-m="cancel">إلغاء</button>' +
        '<button class="btn primary" type="button" data-m="save">' + icon('cash') + ' تحصيل وإيصال</button>'
    });

    document.querySelector('#modalHost').addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]');
      if (!b) return;
      if (b.getAttribute('data-m') === 'cancel') { shut(); return; }
      if (b.getAttribute('data-m') === 'save') save();
    });

    function save() {
      var bodyEl = document.querySelector('.modal-body');
      var q = function (n) { return bodyEl.querySelector('[name=' + n + ']'); };
      var amountP = C.toP(q('amount').value);
      if (amountP === null || amountP <= 0) { err(q('amount'), 'اكتب مبلغ أكبر من صفر.'); return; }
      shut();
      var pay = App.pay(p.id, amountP, q('method').value, q('note').value.trim());
      if (!pay) return;
      App.commit('اتحصل ' + C.fmtP(pay.amountP) + ' ج.م · إيصال #' + pay.no, null, function () {
        pay.voided = true; pay.voidReason = 'اتلغت من زر التراجع';
        App.commit('اتلغى الإيصال #' + pay.no);
      });
      setTimeout(function () { UI.printHTML(P.receipt(App.S, pay, p)); }, 150);
    }
  }

  return { book: book, visit: visit, patientForm: patientForm, collect: collect };
})();
