/* ============================================================
   عنبر — app.js
   التشغيل: الكود، الهيكل، التنقل، وربط الأزرار.
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});
  var C = BR.calc, core = BR.core, U = BR.ui;
  var esc = core.esc;
  var A = null;

  var NAV = [
    { h: '#/', k: 'home', t: 'الرئيسية', i: 'home' },
    { h: '#/log', k: 'log', t: 'اليوميات', i: 'book' },
    { h: '#/weights', k: 'weights', t: 'الأوزان', i: 'scale' },
    { h: '#/feed', k: 'feed', t: 'العلف', i: 'sack' },
    { h: '#/vac', k: 'vac', t: 'التحصينات', i: 'syringe' },
    { h: '#/cost', k: 'cost', t: 'التكاليف', i: 'coins' },
    { h: '#/sales', k: 'sales', t: 'البيع', i: 'cart' },
    { h: '#/history', k: 'history', t: 'السجل', i: 'clock' },
    { h: '#/settings', k: 'settings', t: 'الإعدادات', i: 'gear' }
  ];
  var MOBILE = ['home', 'log', 'weights', 'feed'];

  function el(id) { return document.getElementById(id); }

  /* ---------- شاشة أول تشغيل ---------- */
  function renderSetup() {
    el('app').hidden = true;
    var gate = el('gate');
    gate.hidden = false;
    gate.innerHTML =
      '<div class="gate-wrap">' +
      '<div class="gate-card">' +
      '<div class="gate-mark">' + U.icon('chick') + '</div>' +
      '<h1 class="gate-t">عنبر</h1>' +
      '<p class="gate-s">إدارة دورة تسمين. أول مرة بس: اسم المزرعة وكود تدخله كل مرة.</p>' +
      '<form data-form="setup" autocomplete="off">' +
      U.field({ label: 'اسم المزرعة أو العنبر', name: 'name', type: 'text', placeholder: 'عنبر ١', required: true }) +
      U.field({ label: 'الكود', name: 'c1', type: 'password', inputmode: 'numeric', placeholder: '٦ أرقام على الأقل', required: true }) +
      U.field({ label: 'تأكيد الكود', name: 'c2', type: 'password', inputmode: 'numeric', required: true }) +
      '<div class="form-err" hidden></div>' +
      '<button class="btn btn--primary btn--lg" type="submit">ابدأ</button>' +
      '</form>' +
      '<p class="gate-foot">بياناتك على الجهاز ده بس، ومفيش حساب ولا سيرفر.</p>' +
      '</div></div>';
  }

  /* ---------- شاشة القفل ---------- */
  function renderLock() {
    el('app').hidden = true;
    var gate = el('gate');
    gate.hidden = false;
    var wait = core.waitLeft();
    gate.innerHTML =
      '<div class="gate-wrap">' +
      '<div class="gate-card">' +
      '<div class="gate-mark">' + U.icon('lock') + '</div>' +
      '<h1 class="gate-t">' + esc(core.S.farm.name || 'عنبر') + '</h1>' +
      '<p class="gate-s">اكتب الكود.</p>' +
      '<form data-form="unlock" autocomplete="off">' +
      U.field({ label: 'الكود', name: 'c', type: 'password', inputmode: 'numeric', autofocus: true, required: true }) +
      '<div class="form-err" hidden>' + (wait > 0 ? 'استنى ' + Math.ceil(wait / 1000) + ' ثانية وحاول تاني.' : '') + '</div>' +
      '<button class="btn btn--primary btn--lg" type="submit">افتح</button>' +
      '</form>' +
      (core.hasRecovery() ? '<button type="button" class="lnk lnk--gate" data-act="gate:forgot">نسيت الكود؟</button>' : '') +
      '</div></div>';
    setTimeout(function () {
      var i = gate.querySelector('input');
      if (i) i.focus();
    }, 80);
  }

  /* ---------- كود الاسترجاع: بيظهر مرة واحدة ---------- */
  function showRecovery(code, done) {
    el('app').hidden = true;
    var gate = el('gate');
    gate.hidden = false;
    var pretty = core.fmtRecovery(code);
    gate.innerHTML =
      '<div class="gate-wrap">' +
      '<div class="gate-card">' +
      '<div class="gate-mark">' + U.icon('lock') + '</div>' +
      '<h1 class="gate-t">كود الاسترجاع</h1>' +
      '<p class="gate-s">ده بيظهر مرة واحدة بس، بس مش كود بيتصرف — هو مفتاح دائم لبرنامجك: أي حد يعرفه يقدر يفتح البرنامج ويعمل كود دخول جديد، في أي وقت، لحد ما تعمل غيره.</p>' +
      '<div class="rec-code" dir="ltr">' + esc(pretty) + '</div>' +
      '<button class="btn btn--ghost rec-copy" type="button" data-act="rec:copy" data-code="' + esc(pretty) + '">' + U.icon('down') + 'انسخه</button>' +
      '<p class="rec-warn">اكتبه في ورقة في مكان أمين، ومتحفظوش في صورة على التليفون ولا تبعته لحد. لو حسيت إن حد شافه، اعمل كود استرجاع جديد من الإعدادات — أي كود قديم بيقف على طول. ولو ضاع هو والكود، البيانات مش هتفتح تاني.</p>' +
      '<label class="chk"><input type="checkbox" id="recAck"> كتبته في ورقة وحفظته في مكان أمين (مش صورة على التليفون)</label>' +
      '<button class="btn btn--primary btn--lg" id="recGo" type="button" disabled>تمام، ابدأ</button>' +
      '</div></div>';
    var ack = gate.querySelector('#recAck'), goBtn = gate.querySelector('#recGo');
    ack.onchange = function () { goBtn.disabled = !ack.checked; };
    goBtn.onclick = function () { if (ack.checked) done(); };
  }

  /* ---------- الهيكل ---------- */
  function shell(route) {
    var cy = core.curCycle();
    var r = cy ? core.compute(cy) : null;
    var active = route.name === '' ? 'home' : route.name;
    if (active === 'report') active = 'history';

    var top =
      '<header class="top">' +
      '<a class="brand" href="#/">' +
      '<span class="brand-m">' + U.icon('chick') + '</span>' +
      '<span class="brand-t"><b>' + esc(core.S.farm.name || 'عنبر') + '</b><i>' + (cy ? esc(cy.name) : 'إدارة دورة تسمين') + '</i></span>' +
      '</a>' +
      (r ? '<div class="top-day"><b>يوم ' + r.day + '</b><span>من ' + (cy.targetDays || 35) + '</span></div>' : '') +
      '<div class="top-a">' +
      (cy && !cy.closed ? '<button class="btn btn--primary btn--sm" data-act="daily:quick">' + U.icon('plus') + '<span class="hide-xs">سجّل</span></button>' : '') +
      '<a class="icon-btn" href="#/settings" aria-label="الإعدادات">' + U.icon('gear') + '</a>' +
      '</div>' +
      '</header>';

    var side = '<nav class="nav" aria-label="أقسام البرنامج">' +
      NAV.map(function (n) {
        return '<a class="nav-i' + (n.k === active ? ' on' : '') + '" href="' + n.h + '">' + U.icon(n.i) + '<span>' + n.t + '</span></a>';
      }).join('') +
      '</nav>';

    var bottom = '<nav class="tabbar" aria-label="التنقل">' +
      NAV.filter(function (n) { return MOBILE.indexOf(n.k) >= 0; }).map(function (n) {
        return '<a class="tab' + (n.k === active ? ' on' : '') + '" href="' + n.h + '">' + U.icon(n.i) + '<span>' + n.t + '</span></a>';
      }).join('') +
      '<button class="tab" data-act="more">' + U.icon('list') + '<span>المزيد</span></button>' +
      '</nav>';

    el('app').innerHTML = top + side + licenseStrip() + '<main class="main" id="main"></main>' + bottom;
  }

  /* شريط الترخيص: تجربة فاضلة، أو وضع القراءة */
  function licenseStrip() {
    var L = BR.lic.last();
    if (!L) return '';
    if (L.mode === 'readonly') {
      return '<div class="lic-bar lic-bar--ro">' +
        '<span class="lic-tx"><b>وضع القراءة</b> البيانات كلها موجودة وبتتطبع وبتتصدّر، والتسجيل الجديد مقفول.</span>' +
        '<button class="btn btn--sm btn--primary" data-act="lic:enter">عندي كود تفعيل</button>' +
        '</div>';
    }
    if (L.mode === 'trial' && L.trial) {
      /* نفس نص السنتر بالحرف: العميل اللي بيشتري الاتنين لازم يشوف نفس الحاجة */
      return '<div class="lic-bar lic-bar--soon">' +
        '<span class="lic-tx"><b>تجربة</b> — فاضل <b>' + L.trial.left + ' يوم</b> من ' + BR.lic.TRIAL_DAYS +
        '. بعدهم البرنامج بيفضل يفتح وكل حاجة تتقرا وتتصدّر، بس التسجيل الجديد بيقف.</span>' +
        '<button class="btn btn--sm btn--ghost" data-act="lic:enter">تفعيل بكود</button>' +
        '</div>';
    }
    return '';
  }

  function moreSheet() {
    var cy = core.curCycle();
    var items = NAV.filter(function (n) { return MOBILE.indexOf(n.k) < 0; });
    var html = '<div class="more-list">' +
      items.map(function (n) {
        return '<a class="more-i" href="' + n.h + '">' + U.icon(n.i) + '<span>' + n.t + '</span></a>';
      }).join('') +
      (cy ? '<a class="more-i" href="#/report">' + U.icon('print') + '<span>تقرير الدورة</span></a>' : '') +
      '<button class="more-i" data-act="set:lock">' + U.icon('lock') + '<span>اقفل البرنامج</span></button>' +
      '</div>';
    U.sheet({ title: 'المزيد', html: html, footer: null });
  }

  /* ---------- الرسم ---------- */
  function render() {
    if (!core.S.sec.hash) { renderSetup(); return; }
    if (!core.unlocked()) { renderLock(); return; }
    el('gate').hidden = true;
    var app = el('app');
    app.hidden = false;
    var route = core.route();
    var cy = core.curCycle();

    var html = '';
    var name = route.name;
    if (name === '' || name === 'home') html = BR.views.home();
    else if (name === 'log') html = BR.views.log();
    else if (name === 'weights') html = BR.views.weights();
    else if (name === 'feed') html = BR.views2.feed();
    else if (name === 'vac') html = BR.views2.vac();
    else if (name === 'cost') html = BR.views2.cost();
    else if (name === 'sales') html = BR.views2.sales();
    else if (name === 'history') html = BR.views2.history();
    else if (name === 'settings') html = BR.views2.settings();
    else if (name === 'report') {
      html = '<div class="page-head"><div><h1 class="page-t">تقرير الدورة</h1>' +
        '<p class="page-s">للطباعة أو حفظه PDF من المتصفح</p></div>' +
        '<div class="page-r no-print"><button class="btn btn--primary" data-act="print">' + U.icon('print') + 'اطبع</button></div></div>' +
        BR.views2.report(route.arg || (cy ? cy.id : ''));
    } else if (name === 'cycle') {
      /* الشيت مش جزء من المسار: نرجّع العنوان للرئيسية على طول،
         وبعدين نفتح شيت الدورة لو مفيش شيت مفتوح. كده إعادة الرسم
         (بعد أي حفظ) مش بتفتح شيت تاني فوق اللي مفتوح. */
      try { history.replaceState(null, '', '#/'); } catch (e) { location.hash = '#/'; }
      html = BR.views.home();
      setTimeout(function () {
        if (!document.querySelector('.sheet')) A.cycleNew();
      }, 30);
    } else html = BR.views.home();

    shell(route);
    el('main').innerHTML = html;
    window.scrollTo(0, 0);
  }

  /* ---------- الأزرار ---------- */
  var ACT = {
    'daily:quick': function () { A.dailyQuick(); },
    'daily:add': function () { A.dailyAdd(); },
    'daily:edit': function (id) { A.dailyEdit(id); },
    'daily:del': function (id) { A.dailyDel(id); },
    'w:add': function () { A.wAdd(); },
    'w:edit': function (id) { A.wEdit(id); },
    'w:del': function (id) { A.wDel(id); },
    'feed:add': function () { A.feedAdd(); },
    'feed:edit': function (id) { A.feedEdit(id); },
    'feed:del': function (id) { A.feedDel(id); },
    'cost:add': function () { A.costAdd(); },
    'cost:edit': function (id) { A.costEdit(id); },
    'cost:del': function (id) { A.costDel(id); },
    'sale:add': function () { A.saleAdd(); },
    'sale:edit': function (id) { A.saleEdit(id); },
    'sale:del': function (id) { A.saleDel(id); },
    'manure:add': function () { A.manureAdd(); },
    'vac:toggle': function (id, node) { A.vacToggle(+node.getAttribute('data-i')); },
    'cycle:new': function () { A.cycleNew(); },
    'cycle:close': function () { A.cycleClose(); },
    'cycle:set': function (id) { A.cycleSet(id); },
    'cycle:reopen': function (id) { A.cycleReopen(id); },
    'cycle:del': function (id) { A.cycleDel(id); },
    'set:code': function () { A.setCode(); },
    'set:recovery': function () { A.newRecovery(); },
    'set:lock': function () { A.setLock(); },
    'set:export': function () { A.setExport(); },
    'set:import': function () { A.setImport(); },
    'set:wipe': function () { A.setWipe(); },
    'set:demo': function () { A.setDemo(); },
    'set:curveReset': function () { A.curveReset(); },
    'set:vacadd': function (id, node) {
      var body = node.closest('form').querySelector('tbody');
      var n = body.querySelectorAll('tr').length;
      var tr = document.createElement('tr');
      tr.innerHTML = '<td data-l="يوم"><input class="input input--mini" type="number" min="1" max="60" name="vd_' + n + '" value="1"></td>' +
        '<td data-l="الاسم"><input class="input input--mini" type="text" name="vn_' + n + '" value=""></td>' +
        '<td data-l="ملاحظة"><input class="input input--mini" type="text" name="vt_' + n + '" value=""></td>' +
        '<td data-l=""><button class="icon-btn icon-btn--bad" type="button" data-act="set:vacdel">' + U.icon('trash') + '</button></td>';
      body.appendChild(tr);
    },
    'set:vacdel': function (id, node) {
      var tr = node.closest('tr');
      if (tr) tr.remove();
    },
    'gate:forgot': function () { A.forgot(); },
    'rec:copy': function (id, node) {
      var code = node.getAttribute('data-code') || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () { U.toast('اتنسخ', 'ok'); },
          function () { U.toast('مقدرتش أنسخ، اكتبه بإيدك', 'bad'); });
      } else U.toast('انسخه بإيدك: ' + code, 'ok');
    },
    'lic:enter': function () { A.activate(); },
    'lic:copy': function (id, node) {
      var k = node.getAttribute('data-key') || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(k).then(function () { U.toast('اتنسخ', 'ok'); },
          function () { U.toast('انسخه بإيدك: ' + k, 'ok'); });
      } else U.toast('انسخه بإيدك: ' + k, 'ok');
    },
    'more': function () { moreSheet(); },
    'print': function () { window.print(); }
  };

  /* الأزرار اللي بتكتب في البيانات — بتتقفل في وضع القراءة */
  var WRITE_ACTS = {
    'daily:quick': 1, 'daily:add': 1, 'daily:edit': 1, 'daily:del': 1,
    'w:add': 1, 'w:edit': 1, 'w:del': 1,
    'feed:add': 1, 'feed:edit': 1, 'feed:del': 1,
    'cost:add': 1, 'cost:edit': 1, 'cost:del': 1,
    'sale:add': 1, 'sale:edit': 1, 'sale:del': 1, 'manure:add': 1,
    'vac:toggle': 1,
    'cycle:new': 1, 'cycle:close': 1, 'cycle:reopen': 1, 'cycle:del': 1,
    'set:import': 1, 'set:wipe': 1, 'set:demo': 1, 'set:curveReset': 1,
    'set:vacadd': 1, 'set:vacdel': 1
  };

  document.addEventListener('click', function (e) {
    var node = e.target.closest('[data-act]');
    if (!node) return;
    var key = node.getAttribute('data-act');
    var fn = ACT[key];
    if (!fn) return;
    e.preventDefault();
    if (WRITE_ACTS[key] && !BR.lic.canWrite()) { A.trialEnded(); return; }
    fn(node.getAttribute('data-id'), node);
  });

  /* ---------- الفورمات ---------- */
  document.addEventListener('submit', function (e) {
    /* فورم جوه شيت: الإنتر بيحفظ زي زر الحفظ بالظبط، ومش بيعمل reload */
    var sf = e.target.closest('[data-f]');
    if (sf) {
      e.preventDefault();
      var box = sf.closest('.sheet');
      var okBtn = box && box.querySelector('[data-ok]');
      if (okBtn) okBtn.click();
      return;
    }
    var f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    var kind = f.getAttribute('data-form');
    if (['farm', 'std', 'curve', 'vacc'].indexOf(kind) >= 0 && !BR.lic.canWrite()) {
      A.trialEnded();
      return;
    }
    var v = {};
    f.querySelectorAll('[name]').forEach(function (n) { v[n.name] = n.value; });
    function err(msg) {
      var box = f.querySelector('.form-err');
      if (box) { box.textContent = msg; box.hidden = false; box.scrollIntoView({ block: 'center' }); }
      else U.toast(msg, 'bad');
    }
    function clearErr() {
      var box = f.querySelector('.form-err');
      if (box) box.hidden = true;
    }
    clearErr();

    if (kind === 'setup') {
      if (!String(v.name || '').trim()) return err('اسم المزرعة مطلوب.');
      if (String(v.c1).length < 6) return err('الكود ٦ أرقام على الأقل.');
      if (v.c1 !== v.c2) return err('الكودين مش زي بعض.');
      core.S.farm.name = String(v.name).trim();
      core.setCode(String(v.c1)).then(function () {
        var rec = core.randomRecovery();
        return core.setRecovery(rec).then(function () {
          showRecovery(rec, function () {
            core.unlock();
            render();
            U.toast('أهلاً بيك', 'ok');
          });
        });
      });
      return;
    }

    if (kind === 'unlock') {
      var left = core.waitLeft();
      if (left > 0) return err('استنى ' + Math.ceil(left / 1000) + ' ثانية.');
      core.verifyCode(String(v.c)).then(function (ok) {
        if (ok) {
          core.noteTry(true);
          core.unlock();
          render();
        } else {
          core.noteTry(false);
          var t = core.tries();
          err(t.n >= 5 ? 'الكود غلط. استنى شوية قبل المحاولة الجاية.' : 'الكود غلط.');
        }
      });
      return;
    }

    if (kind === 'farm') {
      core.S.farm = { name: String(v.fname || '').trim(), owner: String(v.fowner || '').trim(), phone: String(v.fphone || '').trim(), place: String(v.fplace || '').trim() };
      core.save();
      render();
      U.toast('اتحفظ', 'ok');
      return;
    }

    if (kind === 'std') {
      var st = core.S.std;
      st.chickPrice = C.num(v.chickPrice);
      st.salePrice = C.num(v.salePrice);
      st.saleAge = Math.max(1, Math.round(C.num(v.saleAge)));
      st.saleWeight = C.num(v.saleWeight);
      st.phaseEnd = { starter: Math.max(1, Math.round(C.num(v.phaseS))), grower: Math.max(2, Math.round(C.num(v.phaseG))) };
      if (st.phaseEnd.grower <= st.phaseEnd.starter) st.phaseEnd.grower = st.phaseEnd.starter + 1;
      st.feedPrices = { s: C.num(v.fpS), g: C.num(v.fpG), f: C.num(v.fpF) };
      st.dailyMortWarn = C.num(v.mortWarn);
      st.feedWarnDays = C.num(v.feedWarn);
      st.eefBands = { good: C.num(v.eefGood), ok: C.num(v.eefOk), fair: C.num(v.eefFair) };
      st.mortTarget = st.mortTarget.map(function (m, i) {
        var x = v['mt_' + i];
        return { d: m.d, p: x === undefined ? m.p : C.num(x) };
      });
      core.save();
      render();
      U.toast('المعايير اتحفظت', 'ok');
      return;
    }

    if (kind === 'curve') {
      var cur = core.S.std.curve;
      cur.forEach(function (row) {
        var w = v['cw_' + row.d], ff = v['cf_' + row.d], cc = v['cc_' + row.d];
        if (w !== undefined) row.w = Math.max(1, C.num(w));
        if (ff !== undefined) row.f = Math.max(0, C.num(ff));
        if (cc !== undefined) row.c = Math.max(0, C.num(cc));
      });
      core.save();
      render();
      U.toast('المنحنى اتحفظ', 'ok');
      return;
    }

    if (kind === 'vacc') {
      var rows = Array.prototype.slice.call(f.querySelectorAll('tbody tr'));
      var list = rows.map(function (tr) {
        return {
          day: Math.max(1, Math.round(C.num(tr.querySelector('[name^="vd_"]').value))),
          name: tr.querySelector('[name^="vn_"]').value.trim(),
          note: tr.querySelector('[name^="vt_"]').value.trim(),
          kind: 'vac'
        };
      }).filter(function (x) { return x.name; }).sort(function (a, b) { return a.day - b.day; });
      core.S.std.vaccines = list;
      core.save();
      render();
      U.toast('برنامج التحصينات اتحفظ', 'ok');
    }
  });

  window.addEventListener('hashchange', function () { render(); });

  function start() {
    A = BR.act;
    core.load();
    BR.lic.ensure();
    BR.lic.refresh().then(function () { render(); });
    return;
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('/broiler/sw.js', { scope: '/broiler/' }).catch(function () { });
    }
  }

  BR.app = { start: start, render: render, more: moreSheet, showRecovery: showRecovery };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : globalThis);
