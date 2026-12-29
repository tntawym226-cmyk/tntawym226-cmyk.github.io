/* ============================================================
   نبض — app.js
   Storage, the code gate, the router, and the shell.
   Everything the program knows lives in one JSON object in this
   browser; nothing is sent anywhere.
   ============================================================ */
(function () {
  'use strict';
  var C = window.NABD, UI = window.UI, esc = UI.esc, icon = UI.icon;
  var P = window.PRINT;

  var KEY = 'nabd.clinic.v1';
  var UNLOCK = 'nabd.unlocked';
  var THEME_KEY = 'nabd.theme';

  var App = { S: null, ui: {} };
  window.App = App;

  var NAV = [
    { href: '#/', icon: 'calendar', label: 'اليوم' },
    { href: '#/patients', icon: 'users', label: 'المرضى' },
    { href: '#/money', icon: 'cash', label: 'الفلوس' },
    { href: '#/reports', icon: 'chart', label: 'التقارير' },
    { href: '#/settings', icon: 'settings', label: 'الإعدادات' }
  ];

  /* ============================================================
     storage
     ============================================================ */
  function normalise(s) {
    var blank = C.blankState();
    if (!s || typeof s !== 'object') return blank;
    ['patients', 'visits', 'payments'].forEach(function (k) {
      if (!Array.isArray(s[k])) s[k] = [];
    });
    s.settings = Object.assign({}, blank.settings, s.settings || {});
    s.v = s.v || 1;
    s.patients.forEach(function (p) {
      if (!Array.isArray(p)) return;
    });
    s.visits.forEach(function (v) {
      if (!Array.isArray(v.rx)) v.rx = [];
      if (typeof v.feeP !== 'number') v.feeP = 0;
    });
    return s;
  }

  function load() {
    /* وضع الديمو (?demo=1): العيادة النموذجية بتيجي من demo.js في الذاكرة،
       ومابنتقراش من الجهاز — عشان العرض مايشوفش بيانات حد حقيقي */
    if (window.NABD_DEMO && window.NABD_DEMO_STATE) {
      try { return normalise(JSON.parse(JSON.stringify(window.NABD_DEMO_STATE))); } catch (e) { }
    }
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return C.blankState();
      return normalise(JSON.parse(raw));
    } catch (e) {
      return C.blankState();
    }
  }

  function save() {
    /* الديمو للقراءة بس: مفيش كتابة على الجهاز ولا على أي مكان */
    if (window.NABD_DEMO) return true;
    try {
      localStorage.setItem(KEY, JSON.stringify(App.S));
      return true;
    } catch (e) {
      UI.toast('مش قادر يحفظ على الجهاز. المساحة ممكن تكون امتلت.', { kind: 'bad', ms: 6000 });
      return false;
    }
  }
  App.save = save;

  App.commit = function (msg, after, undo) {
    save();
    render();
    if (msg) {
      UI.toast(msg, undo ? { kind: 'ok', action: { label: 'تراجع', fn: undo } } : { kind: 'ok' });
    }
    if (after) after();
  };

  // One payment, one receipt number, always through here.
  App.pay = function (patientId, amountP, method, note) {
    if (!(amountP > 0)) return null;
    var pay = {
      id: C.uid('pay'),
      no: C.nextReceiptNo(App.S),
      patientId: patientId,
      date: C.today(),
      amountP: amountP,
      method: method === 'wallet' ? 'wallet' : 'cash',
      note: note || '',
      voided: false
    };
    App.S.payments.push(pay);
    App.S.settings.receiptSeq = pay.no;
    save();
    return pay;
  };

  App.go = function (hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  };

  /* ============================================================
     the code
     ============================================================ */
  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function randHex(n) {
    var a = new Uint8Array(n);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return toHex(a.buffer);
  }
  function weakHash(code, salt) {
    var s = salt + '|' + code + '|' + salt, h1 = 0x811c9dc5, h2 = 0x1000193;
    for (var i = 0; i < s.length; i++) {
      h1 = (h1 ^ s.charCodeAt(i)) * 16777619 >>> 0;
      h2 = (h2 + s.charCodeAt(i) * (i + 7)) >>> 0;
      h2 = ((h2 << 5) | (h2 >>> 27)) >>> 0;
    }
    return 'w' + h1.toString(16) + h2.toString(16);
  }
  function hashCode(code, salt) {
    if (!(window.crypto && crypto.subtle && crypto.subtle.importKey)) {
      return Promise.resolve(weakHash(code, salt));
    }
    var enc = new TextEncoder();
    var saltBytes = new Uint8Array((salt.match(/.{2}/g) || []).map(function (h) { return parseInt(h, 16); }));
    return crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits'])
      .then(function (key) {
        return crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: saltBytes, iterations: 150000, hash: 'SHA-256' }, key, 256);
      })
      .then(toHex)
      .catch(function () { return weakHash(code, salt); });
  }

  App.verifyCode = function (code) {
    var s = App.S.settings;
    if (!s.codeHash) return Promise.resolve(false);
    return hashCode(code, s.codeSalt).then(function (h) { return h === s.codeHash; });
  };

  App.setCode = function (code) {
    var salt = randHex(16);
    return hashCode(code, salt).then(function (h) {
      App.S.settings.codeHash = h;
      App.S.settings.codeSalt = salt;
      save();
    });
  };

  function unlock() {
    try { sessionStorage.setItem(UNLOCK, '1'); } catch (e) { /* private mode */ }
  }
  function isUnlocked() {
    try { return sessionStorage.getItem(UNLOCK) === '1'; } catch (e) { return false; }
  }

  /* ============================================================
     theme
     ============================================================ */
  function applyTheme() {
    var t = App.S.settings.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) { }
  }

  /* ============================================================
     gate screens
     ============================================================ */
  function showBoot() {
    document.getElementById('boot').hidden = false;
    document.getElementById('gate').hidden = true;
    document.getElementById('app').hidden = true;
  }

  function showGate(mode) {
    document.getElementById('boot').hidden = true;
    document.getElementById('app').hidden = true;
    var gate = document.getElementById('gate');
    gate.hidden = false;
    var form = document.getElementById('gateForm');
    var s = App.S.settings;

    if (mode === 'setup') {
      form.innerHTML =
        '<div class="gate-mark">' + icon('pulse') + '</div>' +
        '<h1>نبض</h1>' +
        '<p class="gate-sub">أول مرة تفتح البرنامج. اكتب بيانات العيادة وكود الدخول.</p>' +
        '<label class="field"><span class="label">اسم العيادة <span class="req">*</span></span>' +
          '<input class="input" name="clinicName" maxlength="60" placeholder="مثال: عيادة النبض" required></label>' +
        '<div class="grid2">' +
          '<label class="field"><span class="label">اسم الطبيب</span>' +
            '<input class="input" name="doctorName" maxlength="60" placeholder="د. اسم الطبيب"></label>' +
          '<label class="field"><span class="label">سعر الكشف</span>' +
            '<input class="input tnum" name="fee" inputmode="decimal" value="200.00"></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label class="field"><span class="label">كود الدخول <span class="req">*</span></span>' +
            '<input class="input code-in" name="code" type="password" inputmode="numeric" maxlength="12" autocomplete="off" required></label>' +
          '<label class="field"><span class="label">تأكيد الكود <span class="req">*</span></span>' +
            '<input class="input code-in" name="code2" type="password" inputmode="numeric" maxlength="12" autocomplete="off" required></label>' +
        '</div>' +
        '<div class="gate-err" data-err role="alert"></div>' +
        '<button class="btn primary block" type="submit" style="height:46px;margin-top:6px">ابدأ</button>' +
        '<div class="gate-foot">الكود من ٤ لـ ١٢ رقم، وبيتطلب كل مرة تفتح البرنامج. ' +
        'وهو باب للبرنامج، مش تشفير: البيانات بتتخزن على الجهاز ده زي ما هي.</div>';
      form.setAttribute('data-mode', 'setup');
      var first = form.querySelector('[name=clinicName]');
      if (first) setTimeout(function () { first.focus(); }, 60);
      return;
    }

    form.innerHTML =
      '<div class="gate-mark">' + icon('lock') + '</div>' +
      '<h1>' + esc(s.clinicName || 'نبض') + '</h1>' +
      '<p class="gate-sub">' + esc(s.doctorName || 'أدخل كود الدخول') + '</p>' +
      '<label class="field"><input class="input code-in" name="code" type="password" inputmode="numeric" ' +
        'maxlength="12" autocomplete="off" placeholder="••••" aria-label="كود الدخول" required></label>' +
      '<div class="gate-err" data-err role="alert"></div>' +
      '<button class="btn primary block" type="submit" style="height:46px">دخول</button>' +
      '<div class="gate-foot">البيانات على الجهاز ده بس. الكود بيمنع أي حد يفتح البرنامج من غير إذنك. ' +
      '<a href="#" data-act="forgot">نسيت الكود؟</a></div>';
    form.setAttribute('data-mode', 'gate');
    var inp = form.querySelector('[name=code]');
    if (inp) setTimeout(function () { inp.focus(); }, 60);
  }

  function gateError(msg) {
    var el = document.querySelector('#gate [data-err]');
    if (el) el.textContent = msg;
    var gate = document.getElementById('gate');
    gate.classList.add('shake');
    setTimeout(function () { gate.classList.remove('shake'); }, 360);
  }

  /* ============================================================
     router and render
     ============================================================ */
  function route() {
    var h = location.hash || '#/';
    var m = /^#\/patient\/(.+)$/.exec(h);
    if (m) return { name: 'patient', id: m[1] };
    if (h === '#/patients') return { name: 'patients' };
    if (h === '#/money') return { name: 'money' };
    if (h === '#/reports') return { name: 'reports' };
    if (h === '#/settings') return { name: 'settings' };
    return { name: 'day' };
  }

  function navHTML(r) {
    return NAV.map(function (n) {
      var on = (n.href === '#/' && r.name === 'day') ||
        (n.href === '#/patients' && (r.name === 'patients' || r.name === 'patient')) ||
        (n.href !== '#/' && n.href !== '#/patients' && n.href === '#/' + r.name);
      return '<a href="' + n.href + '" class="' + (on ? 'on' : '') + '">' + icon(n.icon) + '<span>' + n.label + '</span></a>';
    }).join('');
  }

  function render() {
    var r = route();
    var s = App.S.settings;

    document.getElementById('brandName').textContent = s.clinicName || 'نبض';
    document.getElementById('brandSub').textContent = s.doctorName || 'إدارة عيادة';
    document.getElementById('nav').innerHTML = navHTML(r);
    document.getElementById('tabbar').innerHTML = navHTML(r);

    var view = document.getElementById('view');
    if (r.name === 'day') view.innerHTML = VIEWS.day();
    else if (r.name === 'patients') view.innerHTML = VIEWS.patients();
    else if (r.name === 'patient') view.innerHTML = VIEWS.patient(r.id);
    else if (r.name === 'money') view.innerHTML = VIEWS.money();
    else if (r.name === 'reports') view.innerHTML = VIEWS.reports();
    else if (r.name === 'settings') view.innerHTML = VIEWS.settings();

    document.getElementById('app').hidden = false;
    document.getElementById('gate').hidden = true;
    document.getElementById('boot').hidden = true;
    window.scrollTo(0, 0);
  }

  function lockNow() {
    try { sessionStorage.removeItem(UNLOCK); } catch (e) { }
    document.getElementById('app').hidden = true;
    showGate('gate');
  }

  /* ============================================================
     idle lock
     ============================================================ */
  var lastTouch = Date.now();
  function touch() { lastTouch = Date.now(); }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, touch, { passive: true });
  });
  setInterval(function () {
    var mins = App.S.settings.lockMin || 0;
    if (!mins || document.getElementById('app').hidden) return;
    if (Date.now() - lastTouch > mins * 60000) lockNow();
  }, 20000);

  /* ============================================================
     clicks
     ============================================================ */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    var id = el.getAttribute('data-id');

    switch (act) {
      /* day */
      case 'day-prev': App.ui.date = C.addDays(App.ui.date, -1); render(); break;
      case 'day-next': App.ui.date = C.addDays(App.ui.date, 1); render(); break;
      case 'day-today': App.ui.date = C.today(); render(); break;
      case 'pick-day':
        PICKER.day({ value: App.ui.date, onPick: function (d) { App.ui.date = d; render(); } });
        break;
      case 'pick-rep-day':
        PICKER.day({ value: App.ui.repDate || C.today(), title: 'يوم التقرير',
          onPick: function (d) { App.ui.repDate = d; render(); } });
        break;
      case 'pick-rep-month':
        PICKER.month({ value: App.ui.repMonth || C.mNow(), title: 'شهر التقرير',
          onPick: function (m) { App.ui.repMonth = m; render(); } });
        break;
      case 'book': e.preventDefault(); MODALS.book({ date: App.ui.date }); break;
      case 'visit-status': {
        var v = App.S.visits.filter(function (x) { return x.id === id; })[0];
        if (!v) break;
        var was = v.status;
        v.status = el.getAttribute('data-status');
        if (v.status === 'in' && !v.startedAt) v.startedAt = new Date().toISOString();
        if (v.status === 'done') v.endedAt = new Date().toISOString();
        App.commit(v.status === 'in' ? 'المريض دخل' : 'الزيارة خلصت', null, function () {
          v.status = was;
          App.commit('رجعت الحالة');
        });
        break;
      }
      case 'open-visit': MODALS.visit(id); break;

      /* patients */
      case 'patients': App.go('#/patients'); break;
      case 'patient': App.go('#/patient/' + id); break;
      case 'new-patient': MODALS.patientForm(null); break;
      case 'edit-patient': MODALS.patientForm(id); break;
      case 'ptab': App.ui.ptab = el.getAttribute('data-tab'); render(); break;
      case 'new-visit': MODALS.book({ patientId: id, date: C.today() }); break;

      /* money */
      case 'mtab': App.ui.mtab = el.getAttribute('data-tab'); render(); break;
      case 'mselect': App.ui.mpatient = id; render(); break;
      case 'mclear': App.ui.mpatient = null; render(); break;
      case 'collect-open': App.ui.mtab = 'collect'; App.go('#/money'); break;
      case 'collect-patient': MODALS.collect(id); break;
      case 'print-receipt': {
        var pay = App.S.payments.filter(function (x) { return x.id === id; })[0];
        if (!pay) break;
        var pt = App.S.patients.filter(function (x) { return x.id === pay.patientId; })[0];
        UI.printHTML(P.receipt(App.S, pay, pt));
        break;
      }
      case 'void-payment': voidPayment(id); break;
      case 'wa': waReminder(id, parseInt(el.getAttribute('data-amount'), 10)); break;

      /* reports */
      case 'rep-kind': App.ui.repKind = el.getAttribute('data-kind'); render(); break;
      case 'print-report': UI.printHTML(P.report(App.S, el.getAttribute('data-kind'), el.getAttribute('data-key'))); break;

      /* settings */
      case 'backup': backup(); break;
      case 'restore': document.getElementById('restoreFile').click(); break;
      case 'theme':
        App.S.settings.theme = App.S.settings.theme === 'dark' ? 'light' : 'dark';
        save(); applyTheme(); render();
        break;
      case 'lock': lockNow(); break;
      case 'wipe': wipe(); break;
      case 'forgot': forgot(); break;
      case 'gate-restore': document.getElementById('gateRestoreFile').click(); break;
      case 'close': document.getElementById('modalHost').innerHTML = ''; break;
    }
  });

  /* ---------- live inputs ---------- */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'patSearch') {
      App.ui.term = t.value;
      var html = VIEWS.patients();
      var box = document.getElementById('view');
      box.innerHTML = html;
      var again = document.getElementById('patSearch');
      if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
    } else if (t.id === 'mSearch') {
      App.ui.mterm = t.value;
      var v = document.getElementById('view');
      v.innerHTML = VIEWS.money();
      var again2 = document.getElementById('mSearch');
      if (again2) { again2.focus(); again2.setSelectionRange(again2.value.length, again2.value.length); }
    } else if (t.id === 'rSearch') {
      App.ui.rterm = t.value;
      var v2 = document.getElementById('view');
      v2.innerHTML = VIEWS.money();
      var again3 = document.getElementById('rSearch');
      if (again3) { again3.focus(); again3.setSelectionRange(again3.value.length, again3.value.length); }
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'dayDate' && C.isDate(t.value)) { App.ui.date = t.value; render(); }
    else if (t.id === 'repDate' && C.isDate(t.value)) { App.ui.repDate = t.value; render(); }
    else if (t.id === 'repMonth' && C.isMonth(t.value)) { App.ui.repMonth = t.value; render(); }
    else if (t.id === 'restoreFile' && t.files && t.files[0]) restoreFile(t.files[0]);
    else if (t.id === 'gateRestoreFile' && t.files && t.files[0]) restoreFile(t.files[0]);
  });

  /* ---------- forms ---------- */
  document.addEventListener('submit', function (e) {
    var form = e.target;
    var kind = form.getAttribute('data-form');
    if (!kind) return;
    e.preventDefault();

    if (kind === 'gate') { submitGate(form); return; }

    var q = function (n) { return form.querySelector('[name=' + n + ']'); };
    var errEl = form.querySelector('[data-err]');
    function bad(msg, field) {
      if (errEl) errEl.textContent = msg;
      if (field) { field.classList.add('bad'); field.focus(); }
    }

    if (kind === 'collect') {
      var amountP = C.toP(q('amount').value);
      if (amountP === null || amountP <= 0) { bad('اكتب مبلغ أكبر من صفر.', q('amount')); return; }
      var pid = form.getAttribute('data-id');
      var pay = App.pay(pid, amountP, q('method').value, q('note') ? q('note').value.trim() : '');
      var pt = App.S.patients.filter(function (x) { return x.id === pid; })[0];
      App.ui.mpatient = null;
      App.commit('اتحصل ' + C.fmtP(pay.amountP) + ' ج.م · إيصال #' + pay.no, null, function () {
        pay.voided = true; pay.voidReason = 'اتلغت من زر التراجع';
        App.commit('اتلغى الإيصال #' + pay.no);
      });
      setTimeout(function () { UI.printHTML(P.receipt(App.S, pay, pt)); }, 150);
      return;
    }

    if (kind === 'settings') {
      var fee = C.toP(q('defaultFee').value);
      if (!q('clinicName').value.trim()) { bad('اسم العيادة مطلوب.', q('clinicName')); return; }
      if (fee === null || fee < 0) { bad('سعر الكشف مش صحيح.', q('defaultFee')); return; }
      if (!C.isTime(q('openTime').value) || !C.isTime(q('closeTime').value)) { bad('وقت العمل مش صحيح.'); return; }
      if (C.minutes(q('closeTime').value) <= C.minutes(q('openTime').value)) {
        bad('نهاية العمل لازم تكون بعد بدايتها.'); return;
      }
      App.S.settings.clinicName = q('clinicName').value.trim();
      App.S.settings.doctorName = q('doctorName').value.trim();
      App.S.settings.specialty = q('specialty').value.trim();
      App.S.settings.phone = q('phone').value.trim();
      App.S.settings.address = q('address').value.trim();
      App.S.settings.defaultFeeP = fee;
      App.S.settings.openTime = q('openTime').value;
      App.S.settings.closeTime = q('closeTime').value;
      App.S.settings.slotMin = parseInt(q('slotMin').value, 10) || 15;
      App.commit('اتحفظت الإعدادات');
      return;
    }

    if (kind === 'code') {
      var cur = q('current').value.trim(), next = q('next').value.trim();
      if (!/^\d{4,12}$/.test(next)) { bad('الكود الجديد لازم يكون من ٤ لـ ١٢ رقم.', q('next')); return; }
      App.verifyCode(cur).then(function (ok) {
        if (!ok) { bad('الكود الحالي غلط.', q('current')); return; }
        return App.setCode(next).then(function () {
          form.reset();
          if (errEl) errEl.textContent = '';
          UI.toast('اتغير كود الدخول', { kind: 'ok' });
        });
      });
      return;
    }
  });

  /* ============================================================
     the gate
     ============================================================ */
  function submitGate(form) {
    var mode = form.getAttribute('data-mode');
    var q = function (n) { return form.querySelector('[name=' + n + ']'); };

    if (mode === 'setup') {
      var name = q('clinicName').value.trim();
      var code = q('code').value.trim();
      var code2 = q('code2').value.trim();
      var fee = C.toP(q('fee').value);
      if (!name) { gateError('اسم العيادة مطلوب.'); return; }
      if (!/^\d{4,12}$/.test(code)) { gateError('الكود لازم يكون من ٤ لـ ١٢ رقم.'); return; }
      if (code !== code2) { gateError('الكود والتأكيد مش زي بعض.'); return; }
      if (fee === null || fee < 0) { gateError('سعر الكشف مش صحيح.'); return; }
      App.S.settings.clinicName = name;
      App.S.settings.doctorName = q('doctorName').value.trim();
      App.S.settings.defaultFeeP = fee;
      App.setCode(code).then(function () {
        unlock();
        save();
        applyTheme();
        render();
        UI.toast('أهلاً بيك. البرنامج جاهز.', { kind: 'ok' });
      });
      return;
    }

    var entered = q('code').value.trim();
    if (!entered) { gateError('اكتب الكود.'); return; }
    App.verifyCode(entered).then(function (ok) {
      if (!ok) {
        gateError('الكود غلط. جرّب تاني.');
        q('code').value = '';
        q('code').focus();
        return;
      }
      unlock();
      render();
    });
  }

  function forgot() {
    UI.modal({
      title: 'نسيت الكود؟',
      body: '<p style="font-size:var(--t-md);line-height:1.9">الكود محفوظ مشفّر على الجهاز، ومفيش طريقة نجيبه تاني — ده اللي بيمنع أي حد يفتح البرنامج من غيرك.</p>' +
        '<p style="font-size:var(--t-md);line-height:1.9;margin-top:10px">اللي ينفع: لو عندك نسخة احتياطية، ترجّعها من ملف. ' +
        'النسخة الاحتياطية بترجّع البيانات والكود مع بعض زي ما كانوا وقت التنزيل.</p>' +
        '<p style="font-size:var(--t-sm);color:var(--muted);line-height:1.9;margin-top:10px">ولو مفيش نسخة، البيانات اللي على الجهاز مش هتضيع، بس مش هتقدر تفتحها من غير الكود.</p>',
      foot: '<button class="btn" type="button" data-act="close">تمام</button>' +
        '<span class="spacer"></span>' +
        '<button class="btn primary" type="button" data-act="gate-restore">' + icon('up') + ' استرجع من ملف</button>'
    });
  }

  /* ============================================================
     receipts, reminders, backup
     ============================================================ */
  function voidPayment(id) {
    var pay = App.S.payments.filter(function (x) { return x.id === id; })[0];
    if (!pay) return;
    UI.confirm({
      title: 'إلغاء الإيصال #' + pay.no,
      danger: true,
      ok: 'الغاء الإيصال',
      body: 'الإيصال هيفضل في السجل وبيتعلّم عليه «ملغي»، والمبلغ هيرجع مستحق على المريض. ' +
        'رقم الإيصال مش هيتستخدم تاني.',
      extra: '<label class="field" style="margin-top:12px"><span class="label">سبب الإلغاء <span class="req">*</span></span>' +
        '<input class="input" data-extra maxlength="80" placeholder="مثال: اتحصل بالغلط"></label>'
    }).then(function (reason) {
      if (!reason) return;
      pay.voided = true;
      pay.voidReason = reason;
      App.commit('اتلغى الإيصال #' + pay.no, null, function () {
        pay.voided = false; pay.voidReason = '';
        App.commit('رجّعنا الإيصال #' + pay.no);
      });
    });
  }

  function waReminder(patientId, amountP) {
    var p = App.S.patients.filter(function (x) { return x.id === patientId; })[0];
    if (!p) return;
    var digits = String(p.phone || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
    if (digits.indexOf('00') === 0) digits = digits.slice(2);
    if (digits.indexOf('0') === 0) digits = '20' + digits.slice(1);
    if (digits.length < 10) { UI.toast('رقم التليفون مش كامل', { kind: 'bad' }); return; }
    var s = App.S.settings;
    var text = 'أهلاً ' + p.name + '، تذكير من ' + (s.clinicName || 'العيادة') +
      ': عليه مبلغ ' + C.fmtP(amountP) + ' ج.م من زيارات سابقة. ' +
      'تقدر تعدّي العيادة في أي وقت. شكراً.';
    window.open('https://wa.me/' + digits + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }

  function backup() {
    var s = App.S.settings;
    var name = 'nabd-' + (s.clinicName || 'clinic').replace(/[^\w\u0600-\u06FF]+/g, '-').slice(0, 24) +
      '-' + C.today() + '.json';
    App.S.settings.lastBackupAt = new Date().toISOString();
    save();
    UI.download(name, JSON.stringify(App.S, null, 1));
    UI.toast('اتنزلت النسخة الاحتياطية', { kind: 'ok' });
  }

  function restoreFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { data = null; }
      if (!data || !Array.isArray(data.patients) || !Array.isArray(data.visits)) {
        UI.toast('الملف مش نسخة احتياطية للبرنامج ده.', { kind: 'bad', ms: 5000 });
        return;
      }
      UI.confirm({
        title: 'استرجاع نسخة احتياطية',
        danger: true,
        ok: 'استرجع',
        body: 'النسخة فيها ' + data.patients.length + ' مريض و' + data.visits.length +
          ' زيارة و' + (data.payments || []).length + ' إيصال.<br><br>' +
          '<b>ده هيستبدل كل اللي على الجهاز دلوقتي.</b> نزّل نسخة من الحالي الأول لو محتاجها.'
      }).then(function (ok) {
        if (!ok) return;
        App.S = normalise(data);
        save(); applyTheme();
        if (App.S.settings.codeHash) unlock();
        render();
        UI.toast('اترجع النسخة الاحتياطية', { kind: 'ok' });
      });
    };
    reader.readAsText(file);
  }

  function wipe() {
    UI.confirm({
      title: 'مسح كل البيانات',
      danger: true,
      ok: 'امسح',
      body: 'هيتشال كل المرضى والزيارات والإيصالات من الجهاز ده. كود الدخول هيفضل زي ما هو. ' +
        'مفيش رجوع بعد التأكيد.',
      extra: '<label class="field" style="margin-top:12px"><span class="label">اكتب كلمة «امسح» للتأكيد</span>' +
        '<input class="input" data-extra maxlength="10" placeholder="امسح"></label>'
    }).then(function (word) {
      if (!word || String(word).trim() !== 'امسح') {
        if (word) UI.toast('الكلمة مش مظبوطة، ممسحناش حاجة.', { kind: 'bad' });
        return;
      }
      var code = App.S.settings.codeHash, salt = App.S.settings.codeSalt;
      var clinic = App.S.settings.clinicName, doc = App.S.settings.doctorName, theme = App.S.settings.theme;
      App.S = C.blankState();
      App.S.settings.codeHash = code;
      App.S.settings.codeSalt = salt;
      App.S.settings.clinicName = clinic;
      App.S.settings.doctorName = doc;
      App.S.settings.theme = theme;
      save();
      App.go('#/');
      render();
      UI.toast('اتمسحت البيانات', { kind: 'ok' });
    });
  }

  /* ============================================================
     boot
     ============================================================ */
  function boot() {
    showBoot();
    App.S = load();
    try {
      var t = localStorage.getItem(THEME_KEY);
      if (t && !App.S.settings.createdAt) App.S.settings.theme = t;
    } catch (e) { }
    if (!App.S.settings.theme) App.S.settings.theme = 'light';
    applyTheme();

    App.ui = {
      date: C.today(),
      term: '',
      ptab: 'visits',
      mtab: 'collect',
      mterm: '',
      rterm: '',
      mpatient: null,
      repKind: 'day',
      repDate: C.today(),
      repMonth: C.mNow()
    };

    if (window.NABD_DEMO) {
      /* الديمو عيادة جاهزة: مفيش شاشة إعداد ولا كود دخول */
      render();
    } else if (!App.S.settings.codeHash) {
      setTimeout(function () { showGate('setup'); }, 120);
    } else if (isUnlocked()) {
      render();
    } else {
      setTimeout(function () { showGate('gate'); }, 120);
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/clinic/sw.js', { scope: '/clinic/' }).catch(function () { });
      });
    }
  }

  window.addEventListener('hashchange', function () {
    if (!document.getElementById('app').hidden) render();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
