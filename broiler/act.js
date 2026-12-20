/* ============================================================
   عنبر — act.js
   كل اللي بيحصل لما تدوس: النوافذ، التحقق، والحفظ.
   ============================================================ */
(function (root) {
  'use strict';
  var BR = root.BR || (root.BR = {});
  var C = BR.calc, core = BR.core, U = BR.ui;
  var esc = core.esc;

  function S() { return core.S; }
  function cur() { return core.curCycle(); }
  function after(msg) {
    core.save();
    BR.app.render();
    if (msg) U.toast(msg, 'ok');
  }
  function vals(el) {
    var o = {};
    el.querySelectorAll('[name]').forEach(function (n) { o[n.name] = n.value; });
    return o;
  }
  function fail(el, msg) {
    var e = el.querySelector('.form-err');
    if (e) { e.textContent = msg; e.hidden = false; }
    else U.toast(msg, 'bad');
    return false;
  }
  function okDate(iso) { return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')); }
  /* أي تاريخ بعد النهارده مش بيتحسب في الأرقام، فبنمنعه من الأول
     بدل ما يتسجل ويختفي من الحساب من غير ما حد ياخد باله. */
  function future(iso) { return C.dayNo(C.todayISO(), iso) > 1; }

  /* ---------- اليوميات ---------- */
  function dailySheet(entry) {
    var cy = cur();
    var r = core.compute(cy);
    var t = C.todayISO();
    var e = entry || {};
    var f = e.feed || {};
    var ph = C.phaseOf(S().std, e.date ? C.dayNo(cy.start, e.date) : r.day);
    var html = '<form data-f="daily" autocomplete="off">' +
      U.row(U.field({ label: 'التاريخ', name: 'date', type: 'date', value: e.date || t, required: true }) +
        U.field({ label: 'نافق', name: 'dead', type: 'number', inputmode: 'numeric', min: 0, step: '1', value: e.dead !== undefined ? e.dead : 0 })) +
      U.row(U.field({ label: 'تنسيق (فرزة الطيور الميتة)', name: 'cull', type: 'number', inputmode: 'numeric', min: 0, step: '1', value: e.cull !== undefined ? e.cull : 0 }) +
        U.field({ label: 'مياه (لتر)', name: 'water', type: 'number', inputmode: 'decimal', min: 0, step: '1', value: e.water !== undefined ? e.water : '' })) +
      '<h3 class="sub-h">العلف المستهلك (كجم)</h3>' +
      '<div class="frow">' +
      '<label class="field field--ph ' + (ph === 's' ? 'on' : '') + '"><span class="field-l">بادي</span><input class="input" type="number" inputmode="decimal" min="0" step="1" name="fs" value="' + (f.s !== undefined ? f.s : '') + '"></label>' +
      '<label class="field field--ph ' + (ph === 'g' ? 'on' : '') + '"><span class="field-l">نامي</span><input class="input" type="number" inputmode="decimal" min="0" step="1" name="fg" value="' + (f.g !== undefined ? f.g : '') + '"></label>' +
      '<label class="field field--ph ' + (ph === 'f' ? 'on' : '') + '"><span class="field-l">ناهي</span><input class="input" type="number" inputmode="decimal" min="0" step="1" name="ff" value="' + (f.f !== undefined ? f.f : '') + '"></label>' +
      '</div>' +
      U.row(U.field({ label: 'حرارة العنبر (اختياري)', name: 'temp', type: 'number', inputmode: 'decimal', step: '0.5', value: e.temp !== undefined ? e.temp : '' }) +
        U.field({ label: 'ملاحظة (اختياري)', name: 'note', type: 'text', value: e.note || '', placeholder: 'تحصين، تغيير علف...' })) +
      '<div class="form-err" hidden></div>' +
      '<p class="dup-note" hidden>اليوم ده متسجل قبل كده. الأرقام اللي فوق هي المسجلة، والحفظ هيستبدلها.</p>' +
      '<p class="card-note ph-note">المرحلة الحالية: <b>' + C.phaseName(ph) + '</b> — الأيام ' +
      (ph === 's' ? '١–' + S().std.phaseEnd.starter : (ph === 'g' ? (S().std.phaseEnd.starter + 1) + '–' + S().std.phaseEnd.grower : (S().std.phaseEnd.grower + 1) + '–البيع')) + '.</p>' +
      '</form>';

    var sh = U.sheet({
      title: entry ? 'تعديل إدخال يوم ' + C.dayNo(cy.start, entry.date) : 'إدخال يوم ' + r.day,
      sub: cy.name, html: html, ok: 'حفظ',
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="daily"]');
        if (!okDate(v.date)) return fail(form, 'التاريخ مطلوب.');
        var d = C.dayNo(cy.start, v.date);
        if (d < 1) return fail(form, 'التاريخ قبل بداية الدورة.');
        if (d > C.dayNo(cy.start, C.todayISO())) return fail(form, 'التاريخ بعد النهارده.');
        var dead = C.num(v.dead), cull = C.num(v.cull);
        if (dead < 0 || cull < 0) return fail(form, 'الأرقام مش ممكن تكون سالبة.');
        var dup = (cur().daily || []).filter(function (x) { return x.date === v.date && (!entry || x.id !== entry.id); })[0];
        if (dup && entry) return fail(form, 'فيه إدخال تاني في اليوم ده. عدّله هو، أو امسحه الأول.');
        /* النافق التراكمي + المباع ما يعديش عدد الكتاكيت، مش نافق اليوم لوحده */
        var others = (cur().daily || []).reduce(function (sum, x) {
          if (x.date === v.date) return sum;
          if (entry && x.id === entry.id) return sum;
          return sum + C.num(x.dead) + C.num(x.cull);
        }, 0);
        var soldNow = core.compute(cur()).soldBirds;
        if (others + dead + cull + soldNow > C.num(cur().chicks)) {
          return fail(form, 'النافق كلي مع المباع أكبر من عدد الكتاكيت (' + C.fmtInt(C.num(cur().chicks)) + '). راجع الأرقام.');
        }
        var rec = {
          id: entry ? entry.id : core.uid('d'),
          date: v.date,
          dead: dead, cull: cull,
          feed: { s: C.num(v.fs), g: C.num(v.fg), f: C.num(v.ff) },
          water: C.num(v.water), temp: C.num(v.temp), note: String(v.note || '').trim()
        };
        var list = cur().daily;
        var same = list.filter(function (x) { return x.date === v.date && (!entry || x.id !== entry.id); })[0];
        if (same && !entry) {
          rec.id = same.id;
          var i = list.indexOf(same);
          list[i] = rec;
        } else if (entry) {
          var j = list.indexOf(entry);
          if (j >= 0) list[j] = rec; else list.push(rec);
        } else {
          list.push(rec);
        }
        after('تم الحفظ');
      }
    });

    /* لو التاريخ اللي اختاره متسجل قبل كده، بنجيب أرقامه بدل ما الحفظ يكتب فوقها أصفار */
    var dateEl = sh.el.querySelector('[name="date"]');
    var titleEl = sh.el.querySelector('.sheet-title');
    var phNote = sh.el.querySelector('.ph-note');
    /* العنوان والمرحلة بيتحركوا مع التاريخ، مش بيفضلوا على اليوم اللي اتفتح بيه الشيت */
    function syncHead() {
      var d = C.dayNo(cy.start, dateEl.value);
      if (d < 1) return;
      if (titleEl) titleEl.textContent = (entry ? 'تعديل إدخال يوم ' : 'إدخال يوم ') + d;
      var p = C.phaseOf(S().std, d);
      if (phNote) {
        phNote.innerHTML = 'المرحلة الحالية: <b>' + C.phaseName(p) + '</b> — الأيام ' +
          (p === 's' ? '١–' + S().std.phaseEnd.starter : (p === 'g' ? (S().std.phaseEnd.starter + 1) + '–' + S().std.phaseEnd.grower : (S().std.phaseEnd.grower + 1) + '–البيع')) + '.';
      }
      var phs = sh.el.querySelectorAll('.field--ph');
      for (var i = 0; i < phs.length; i++) phs[i].classList.toggle('on', ['s', 'g', 'f'][i] === p);
    }
    if (dateEl) dateEl.addEventListener('change', function () {
      syncHead();
      var ex = (cur().daily || []).filter(function (x) { return x.date === dateEl.value && (!entry || x.id !== entry.id); })[0];
      var note = sh.el.querySelector('.dup-note');
      if (!ex) { if (note) note.hidden = true; return; }
      var f2 = ex.feed || {};
      var set = function (n, val) { var i = sh.el.querySelector('[name="' + n + '"]'); if (i) i.value = val; };
      set('dead', ex.dead || 0); set('cull', ex.cull || 0);
      set('water', ex.water || ''); set('fs', f2.s || ''); set('fg', f2.g || ''); set('ff', f2.f || '');
      set('temp', ex.temp || ''); set('note', ex.note || '');
      if (note) note.hidden = false;
    });
  }

  function dailyQuick() {
    var cy = cur();
    if (!cy) return;
    var e = BR.views.todayEntry(cy);
    dailySheet(e || null);
  }

  function dailyEdit(id) {
    var cy = cur();
    var e = (cy.daily || []).filter(function (x) { return x.id === id; })[0];
    if (e) dailySheet(e);
  }

  function dailyDel(id) {
    var cy = cur();
    var e = (cy.daily || []).filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    U.confirm('مسح إدخال يوم ' + C.dayNo(cy.start, e.date) + '؟', 'هنمسح النافق والعلف المسجلين في اليوم ده.', 'امسح', function () {
      cy.daily = cy.daily.filter(function (x) { return x.id !== id; });
      after('تم المسح');
    }, true);
  }

  /* ---------- الأوزان ---------- */
  function weightSheet(w) {
    var cy = cur();
    var r = core.compute(cy);
    var o = w || {};
    var avg = o.birds && o.totalKg ? C.num(o.totalKg) / C.num(o.birds) : null;
    var html = '<form data-f="w" autocomplete="off">' +
      U.row(U.field({ label: 'تاريخ الوزنة', name: 'date', type: 'date', value: o.date || C.todayISO(), required: true }) +
        U.field({ label: 'عدد الطيور الموزونة', name: 'birds', type: 'number', inputmode: 'numeric', min: 1, step: '1', value: o.birds !== undefined ? o.birds : 50 })) +
      U.row(U.field({ label: 'الوزن الكلي (كجم)', name: 'totalKg', type: 'number', inputmode: 'decimal', min: 0, step: '0.01', value: o.totalKg !== undefined ? o.totalKg : '' })) +
      '<div class="calc-line">المتوسط: <b id="wavg">' + (avg ? C.fmtNum(avg, 3) + ' كجم' : '—') + '</b></div>' +
      '<div class="form-err" hidden></div>' +
      '<p class="card-note">وزن ٥٠ طير من ٣–٤ أماكن في العنبر، وفي نفس الوقت كل أسبوع.</p>' +
      '</form>';
    var s = U.sheet({
      title: w ? 'تعديل وزنة' : 'وزنة جديدة', html: html, ok: 'حفظ',
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="w"]');
        if (!okDate(v.date)) return fail(form, 'التاريخ مطلوب.');
        if (C.dayNo(cy.start, v.date) < 1) return fail(form, 'التاريخ قبل بداية الدورة.');
        if (future(v.date)) return fail(form, 'التاريخ بعد النهارده.');
        if (C.num(v.birds) <= 0) return fail(form, 'عدد الطيور لازم يكون أكبر من صفر.');
        if (C.num(v.totalKg) <= 0) return fail(form, 'الوزن لازم يكون أكبر من صفر.');
        var rec = { id: w ? w.id : core.uid('w'), date: v.date, birds: C.num(v.birds), totalKg: C.num(v.totalKg), note: '' };
        var list = cy.weights;
        if (w) { var i = list.indexOf(w); if (i >= 0) list[i] = rec; else list.push(rec); }
        else list.push(rec);
        after('تم حفظ الوزنة');
      }
    });
    var ti = s.el.querySelector('[name="totalKg"]'), bi = s.el.querySelector('[name="birds"]'), out = s.el.querySelector('#wavg');
    function upd() {
      var b = C.num(bi.value), t = C.num(ti.value);
      out.textContent = b > 0 && t > 0 ? C.fmtNum(t / b, 3) + ' كجم' : '—';
    }
    ti.addEventListener('input', upd);
    bi.addEventListener('input', upd);
  }

  function weightDel(id) {
    var cy = cur();
    U.confirm('مسح الوزنة؟', 'الوزن المسجل في اليوم ده هيتشال من الحساب.', 'امسح', function () {
      cy.weights = cy.weights.filter(function (x) { return x.id !== id; });
      after('تم المسح');
    }, true);
  }

  /* ---------- العلف ---------- */
  function feedSheet(fd) {
    var cy = cur();
    var o = fd || {};
    var ph = o.phase || C.phaseOf(S().std, core.compute(cy).day);
    var price = o.pricePerTon !== undefined ? o.pricePerTon : S().std.feedPrices[ph];
    var html = '<form data-f="feed" autocomplete="off">' +
      U.row(U.field({ label: 'تاريخ التوريد', name: 'date', type: 'date', value: o.date || C.todayISO(), required: true }) +
        U.field({
          label: 'المرحلة', name: 'phase', type: 'select', value: ph, options: [
            { v: 's', t: 'بادي' }, { v: 'g', t: 'نامي' }, { v: 'f', t: 'ناهي' }
          ]
        })) +
      U.row(U.field({ label: 'عدد الشكاير', name: 'bags', type: 'number', inputmode: 'numeric', min: 0, step: '1', value: o.bags !== undefined ? o.bags : '' }) +
        U.field({ label: 'وزن الشكارة (كجم)', name: 'kgPerBag', type: 'number', inputmode: 'numeric', min: 1, step: '1', value: o.kgPerBag !== undefined ? o.kgPerBag : 50 })) +
      U.row(U.field({ label: 'سعر الطن (جنيه)', name: 'pricePerTon', type: 'number', inputmode: 'numeric', min: 0, step: '50', value: price })) +
      '<div class="calc-line">الكيلو: <b id="fkg">—</b> · التكلفة: <b id="fcost">—</b></div>' +
      '<div class="form-err" hidden></div>' +
      '</form>';
    var s = U.sheet({
      title: fd ? 'تعديل توريد' : 'توريد علف', html: html, ok: 'حفظ',
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="feed"]');
        if (!okDate(v.date)) return fail(form, 'التاريخ مطلوب.');
        if (future(v.date)) return fail(form, 'التاريخ بعد النهارده.');
        if (C.num(v.bags) <= 0) return fail(form, 'عدد الشكاير لازم يكون أكبر من صفر.');
        if (C.num(v.kgPerBag) <= 0) return fail(form, 'وزن الشكارة لازم يكون أكبر من صفر.');
        var rec = {
          id: fd ? fd.id : core.uid('f'), date: v.date, phase: v.phase,
          bags: C.num(v.bags), kgPerBag: C.num(v.kgPerBag), pricePerTon: C.num(v.pricePerTon), note: ''
        };
        var list = cy.feeds;
        if (fd) { var i = list.indexOf(fd); if (i >= 0) list[i] = rec; else list.push(rec); }
        else list.push(rec);
        after('تم حفظ التوريد');
      }
    });
    function upd() {
      var kg = C.num(s.el.querySelector('[name="bags"]').value) * (C.num(s.el.querySelector('[name="kgPerBag"]').value) || 50);
      var cost = kg / 1000 * C.num(s.el.querySelector('[name="pricePerTon"]').value);
      s.el.querySelector('#fkg').textContent = C.fmtInt(kg) + ' كجم';
      s.el.querySelector('#fcost').textContent = C.fmtMoney(cost) + ' جنيه';
    }
    s.el.querySelectorAll('[name="bags"],[name="kgPerBag"],[name="pricePerTon"]').forEach(function (i) { i.addEventListener('input', upd); });
    upd();
  }

  function feedDel(id) {
    var cy = cur();
    U.confirm('مسح التوريد؟', 'الشكاير دي هتتشال من المخزون والتكلفة.', 'امسح', function () {
      cy.feeds = cy.feeds.filter(function (x) { return x.id !== id; });
      after('تم المسح');
    }, true);
  }

  /* ---------- التكاليف ---------- */
  function costSheet(c) {
    var cy = cur();
    var o = c || {};
    var html = '<form data-f="cost" autocomplete="off">' +
      U.row(U.field({ label: 'التاريخ', name: 'date', type: 'date', value: o.date || C.todayISO(), required: true }) +
        U.field({
          label: 'النوع', name: 'cat', type: 'select', value: o.cat || 'med',
          options: BR.views2.CATS.map(function (x) { return { v: x.k, t: x.t }; })
        })) +
      U.row(U.field({ label: 'المبلغ (جنيه)', name: 'amount', type: 'number', inputmode: 'decimal', min: 0, step: '1', value: o.amount !== undefined ? o.amount : '' })) +
      U.row(U.field({ label: 'ملاحظة', name: 'note', type: 'text', value: o.note || '' })) +
      '<div class="form-err" hidden></div>' +
      '<p class="card-note">الكتاكيت والعلف بيتحسبوا لوحدهم من بيانات الدورة والتوريد، فمتسجلهمش هنا.</p>' +
      '</form>';
    U.sheet({
      title: c ? 'تعديل مصروف' : 'مصروف جديد', html: html, ok: 'حفظ',
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="cost"]');
        if (!okDate(v.date)) return fail(form, 'التاريخ مطلوب.');
        if (future(v.date)) return fail(form, 'التاريخ بعد النهارده.');
        if (C.num(v.amount) <= 0) return fail(form, 'المبلغ لازم يكون أكبر من صفر.');
        var rec = { id: c ? c.id : core.uid('k'), date: v.date, cat: v.cat, amount: C.num(v.amount), note: String(v.note || '').trim() };
        var list = cy.costs;
        if (c) { var i = list.indexOf(c); if (i >= 0) list[i] = rec; else list.push(rec); }
        else list.push(rec);
        after('تم حفظ المصروف');
      }
    });
  }

  function costDel(id) {
    var cy = cur();
    U.confirm('مسح المصروف؟', '', 'امسح', function () {
      cy.costs = cy.costs.filter(function (x) { return x.id !== id; });
      after('تم المسح');
    }, true);
  }

  /* ---------- البيع ---------- */
  function saleSheet(sale) {
    var cy = cur();
    var r = core.compute(cy);
    var o = sale || {};
    var html = '<form data-f="sale" autocomplete="off">' +
      U.row(U.field({ label: 'تاريخ البيع', name: 'date', type: 'date', value: o.date || C.todayISO(), required: true }) +
        U.field({ label: 'عدد الطيور', name: 'birds', type: 'number', inputmode: 'numeric', min: 1, step: '1', value: o.birds !== undefined ? o.birds : '' })) +
      U.row(U.field({ label: 'الوزن الكلي (كجم)', name: 'totalKg', type: 'number', inputmode: 'decimal', min: 0, step: '0.1', value: o.totalKg !== undefined ? o.totalKg : '' }) +
        U.field({ label: 'سعر الكيلو (جنيه)', name: 'price', type: 'number', inputmode: 'decimal', min: 0, step: '0.5', value: o.price !== undefined ? o.price : S().std.salePrice })) +
      '<div class="calc-line">الإيراد: <b id="srev">—</b> · متوسط الوزن: <b id="savg">—</b></div>' +
      U.row(U.field({ label: 'المشتري أو ملاحظة', name: 'note', type: 'text', value: o.note || '' })) +
      '<div class="form-err" hidden></div>' +
      '<p class="card-note">الحي عندك دلوقتي: <b>' + C.fmtInt(r.liveBirds) + ' طير</b>.</p>' +
      '</form>';
    var s = U.sheet({
      title: sale ? 'تعديل بيعة' : 'بيعة جديدة', html: html, ok: 'حفظ',
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="sale"]');
        if (!okDate(v.date)) return fail(form, 'التاريخ مطلوب.');
        if (future(v.date)) return fail(form, 'التاريخ بعد النهارده.');
        if (C.dayNo(cy.start, v.date) < 1) return fail(form, 'التاريخ قبل بداية الدورة.');
        var birds = C.num(v.birds), kg = C.num(v.totalKg);
        if (birds <= 0) return fail(form, 'عدد الطيور لازم يكون أكبر من صفر.');
        if (kg <= 0) return fail(form, 'الوزن لازم يكون أكبر من صفر.');
        if (C.num(v.price) <= 0) return fail(form, 'سعر الكيلو مطلوب.');
        var already = (cy.sales || []).filter(function (x) {
          return x.kind !== 'manure' && (!sale || x.id !== sale.id);
        }).reduce(function (a, x) { return a + C.num(x.birds); }, 0);
        if (already + birds > C.num(cy.chicks) - C.num(r.deadTotal)) {
          return fail(form, 'المباع أكبر من الطيور الحية. راجع العدد.');
        }
        var rec = {
          id: sale ? sale.id : core.uid('s'), kind: 'bird', date: v.date,
          birds: birds, totalKg: kg, price: C.num(v.price), note: String(v.note || '').trim()
        };
        var list = cy.sales;
        if (sale) { var i = list.indexOf(sale); if (i >= 0) list[i] = rec; else list.push(rec); }
        else list.push(rec);
        after('تم حفظ البيعة');
      }
    });
    function upd() {
      var kg = C.num(s.el.querySelector('[name="totalKg"]').value);
      var pr = C.num(s.el.querySelector('[name="price"]').value);
      var b = C.num(s.el.querySelector('[name="birds"]').value);
      s.el.querySelector('#srev').textContent = C.fmtMoney(kg * pr) + ' جنيه';
      s.el.querySelector('#savg').textContent = b > 0 && kg > 0 ? C.fmtNum(kg / b, 3) + ' كجم' : '—';
    }
    s.el.querySelectorAll('[name="totalKg"],[name="price"],[name="birds"]').forEach(function (i) { i.addEventListener('input', upd); });
    upd();
  }

  function manureSheet(m) {
    var cy = cur();
    var o = m || {};
    var html = '<form data-f="manure" autocomplete="off">' +
      U.row(U.field({ label: 'التاريخ', name: 'date', type: 'date', value: o.date || C.todayISO(), required: true }) +
        U.field({ label: 'المبلغ (جنيه)', name: 'amount', type: 'number', inputmode: 'decimal', min: 0, step: '10', value: o.amount !== undefined ? o.amount : '' })) +
      U.row(U.field({ label: 'ملاحظة', name: 'note', type: 'text', value: o.note || '' })) +
      '<div class="form-err" hidden></div>' +
      '</form>';
    U.sheet({
      title: m ? 'تعديل فرزة' : 'فرزة', html: html, ok: 'حفظ',
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="manure"]');
        if (!okDate(v.date)) return fail(form, 'التاريخ مطلوب.');
        if (future(v.date)) return fail(form, 'التاريخ بعد النهارده.');
        if (C.num(v.amount) <= 0) return fail(form, 'المبلغ لازم يكون أكبر من صفر.');
        var rec = { id: m ? m.id : core.uid('m'), kind: 'manure', date: v.date, amount: C.num(v.amount), note: String(v.note || '').trim() };
        var list = cy.sales;
        if (m) { var i = list.indexOf(m); if (i >= 0) list[i] = rec; else list.push(rec); }
        else list.push(rec);
        after('تم حفظ الفرزة');
      }
    });
  }

  function saleEdit(id) {
    var cy = cur();
    var x = (cy.sales || []).filter(function (y) { return y.id === id; })[0];
    if (!x) return;
    if (x.kind === 'manure') manureSheet(x); else saleSheet(x);
  }
  function saleDel(id) {
    var cy = cur();
    U.confirm('مسح السطر؟', '', 'امسح', function () {
      cy.sales = cy.sales.filter(function (x) { return x.id !== id; });
      after('تم المسح');
    }, true);
  }

  /* ---------- التحصينات ---------- */
  function vacToggle(i) {
    var cy = cur();
    cy.vaccinesDone = cy.vaccinesDone || {};
    var key = 'v' + i;
    if (cy.vaccinesDone[key]) delete cy.vaccinesDone[key];
    else cy.vaccinesDone[key] = C.todayISO();
    after(cy.vaccinesDone[key] ? 'تم تسجيل التحصين' : 'رجعناه');
  }

  /* ---------- الدورات ---------- */
  function cycleNew() {
    var st = S().std;
    var html = '<form data-f="cy" autocomplete="off">' +
      U.row(U.field({ label: 'اسم الدورة أو العنبر', name: 'name', type: 'text', value: 'دورة ' + (core.cycles().length + 1) }) +
        U.field({ label: 'تاريخ استلام الكتاكيت', name: 'start', type: 'date', value: C.todayISO(), required: true })) +
      U.row(U.field({ label: 'عدد الكتاكيت', name: 'chicks', type: 'number', inputmode: 'numeric', min: 1, step: '1', placeholder: '1000' }) +
        U.field({ label: 'سعر الكتكوت (جنيه)', name: 'chickPrice', type: 'number', inputmode: 'decimal', min: 0, step: '0.25', value: st.chickPrice })) +
      U.row(U.field({ label: 'أيام الدورة', name: 'targetDays', type: 'number', min: 1, max: 60, step: '1', value: st.saleAge })) +
      '<div class="form-err" hidden></div>' +
      '<p class="card-note">لو الاستلام النهارده، خلي التاريخ النهارده. يوم الاستلام = يوم ١.</p>' +
      '</form>';
    U.sheet({
      title: 'دورة جديدة', html: html, ok: 'ابدأ',
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="cy"]');
        if (!okDate(v.start)) return fail(form, 'تاريخ الاستلام مطلوب.');
        if (C.dayNo(v.start, C.todayISO()) < 0) return fail(form, 'تاريخ الاستلام بعد النهارده.');
        if (C.num(v.chicks) <= 0) return fail(form, 'عدد الكتاكيت مطلوب.');
        core.newCycle({
          name: String(v.name || '').trim(), start: v.start, chicks: C.num(v.chicks),
          chickPrice: C.num(v.chickPrice), targetDays: C.num(v.targetDays)
        });
        after('الدورة بدأت');
        core.go('#/');
      }
    });
  }

  /* آخر يوم فيه بيانات فعلية. الإقفال بيتثبت عليه، مش على عمر النهارده:
     لو سجل آخر وزنة يوم ٣٥ وقفل يوم ٣٨، عمر التسويق ٣٥ مش ٣٨،
     وإلا الـEEF بيتحسب على عمر أكبر من الحقيقي ويطلع أقل من حقه. */
  function lastDataDay(cy) {
    var days = [];
    (cy.daily || []).forEach(function (e) { days.push(C.dayNo(cy.start, e.date)); });
    (cy.weights || []).forEach(function (w) { days.push(C.dayNo(cy.start, w.date)); });
    (cy.sales || []).forEach(function (s) { if (s.kind !== 'manure') days.push(C.dayNo(cy.start, s.date)); });
    days = days.filter(function (d) { return d >= 1; });
    return days.length ? Math.max.apply(null, days) : 0;
  }

  function cycleClose(id) {
    var cy = id ? core.cycleById(id) : cur();
    if (!cy) return;
    var r = core.compute(cy);
    var dataDay = Math.min(r.day, lastDataDay(cy) || r.day);
    var msg = 'هتقفل الدورة على يوم ' + dataDay + (dataDay < r.day ? ' (آخر يوم فيه بيانات، مش ' + r.day + ' النهارده)' : '') + '، وكل الأرقام بتتثبت.';
    if (r.liveBirds > 0) msg += ' لسه فيه ' + C.fmtInt(r.liveBirds) + ' طير حي مش متسجل بيعهم — هيتحسبوا ضمن الوزن المنتج من غير إيراد.';
    U.confirm('إقفال الدورة؟', msg, 'اقفل', function () {
      cy.closed = true;
      cy.closeDay = dataDay;
      after('الدورة اتقفلت');
    });
  }

  function cycleReopen(id) {
    var cy = core.cycleById(id);
    if (!cy) return;
    U.confirm('إعادة فتح الدورة؟', 'هترجع تتعدل تاني زي أي دورة مفتوحة.', 'افتح', function () {
      cy.closed = false;
      cy.closeDay = 0;
      S().cur = cy.id;
      after('الدورة اتفتحت');
    });
  }

  function cycleDel(id) {
    var cy = core.cycleById(id);
    if (!cy) return;
    U.confirm('مسح الدورة؟', 'هتمسح «' + cy.name + '» وكل يومياتها وتكاليفها. مش هينفع ترجع.', 'امسح', function () {
      S().cycles = S().cycles.filter(function (x) { return x.id !== id; });
      if (S().cur === id) S().cur = S().cycles.length ? S().cycles[S().cycles.length - 1].id : '';
      after('الدورة اتمسحت');
    }, true);
  }

  /* ---------- الترخيص: التجربة والتفعيل ---------- */
  function trialEnded() {
    var L = BR.lic.last();
    var dev = (L && L.deviceKey) || '';
    var html = '<div class="lic-sheet">' +
      '<p class="sheet-p">البرنامج شغال في وضع القراءة. بياناتك كلها موجودة، وبتتفتح وبتتطبع وبتتصدّر زي ما هي — اللي مقفول هو التسجيل الجديد.</p>' +
      '<div class="lic-row"><span>حالة البرنامج</span><b>' + (L && L.mode === 'licensed' ? 'مفعّل' : 'التجربة خلصت') + '</b></div>' +
      '<div class="lic-row"><span>السعر</span><b>' + esc(BR.lic.priceLine()) + '</b></div>' +
      (dev ? '<div class="lic-row"><span>كود الجهاز</span><b dir="ltr" class="lic-key">' + esc(BR.lic.fmtCode(dev)) + '</b></div>' : '') +
      (dev ? '<button class="btn btn--ghost rec-copy" type="button" data-act="lic:copy" data-key="' + esc(BR.lic.fmtCode(dev)) + '">' + U.icon('down') + 'انسخ كود الجهاز</button>' : '') +
      '<p class="card-note">ابعت كود الجهاز ده وتاخد كود تفعيل. التفعيل بيشتغل من غير إنترنت.</p>' +
      '</div>';
    U.sheet({
      title: 'التجربة خلصت', html: html, ok: 'عندي كود تفعيل', cancel: 'اقفل',
      onOk: function (wrap, close) { close(); setTimeout(activate, 240); return false; }
    });
  }

  function activate() {
    var L = BR.lic.last();
    var dev = (L && L.deviceKey) || '';
    var html = '<form data-f="lic" autocomplete="off">' +
      '<p class="sheet-p">اكتب كود التفعيل اللي وصلك. الكود ده بيخص الجهاز ده.</p>' +
      U.field({ label: 'كود التفعيل', name: 'code', type: 'text', placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX', autofocus: true }) +
      '<div class="form-err" hidden></div>' +
      '<div class="lic-row"><span>كود الجهاز</span><b dir="ltr" class="lic-key">' + esc(BR.lic.fmtCode(dev)) + '</b></div>' +
      '<div class="lic-row"><span>السعر</span><b>' + esc(BR.lic.priceLine()) + '</b></div>' +
      '</form>';
    U.sheet({
      title: 'تفعيل البرنامج', html: html, ok: 'فعّل',
      onOk: function (wrap, close) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="lic"]');
        if (BR.lic.normCode(v.code).length < BR.lic.CODE_LEN) return fail(form, 'الكود ناقص.');
        BR.lic.activate(v.code).then(function (r) {
          if (!r.ok) { fail(form, 'الكود مش صح للجهاز ده.'); return; }
          close();
          BR.app.render();
          U.toast('تم التفعيل، البرنامج رجع للتسجيل', 'ok');
        });
        return false;
      }
    });
  }

  /* ---------- الإعدادات ---------- */
  /* التحقق من صاحب الجهاز: الكود الحالي أو كود الاسترجاع */
  function ownerCheck(form, curCode, recCode) {
    var pin = String(curCode || '').trim();
    var rec = String(recCode || '').trim();
    if (!pin && !rec) return Promise.resolve(false);
    if (pin) {
      return core.verifyCode(pin).then(function (ok) {
        if (ok) return true;
        return rec ? core.verifyRecovery(rec) : false;
      });
    }
    return core.verifyRecovery(rec);
  }

  /* تغيير الكود: لازم الكود القديم أو كود الاسترجاع */
  function setCode() {
    var html = '<form data-f="code" autocomplete="off">' +
      U.row(U.field({ label: 'الكود الحالي', name: 'old', type: 'password', inputmode: 'numeric', placeholder: 'الكود اللي بتفتح بيه' }) +
        U.field({ label: 'أو كود الاسترجاع', name: 'rec', type: 'text', placeholder: 'لو ناسي الحالي' })) +
      U.row(U.field({ label: 'الكود الجديد', name: 'c1', type: 'password', inputmode: 'numeric', placeholder: '٦ أرقام على الأقل' }) +
        U.field({ label: 'تأكيد الكود الجديد', name: 'c2', type: 'password', inputmode: 'numeric' })) +
      '<div class="form-err" hidden></div>' +
      '<p class="card-note">مينفعش تغيّر الكود من غير الكود القديم أو كود الاسترجاع. الكود بيتطلب كل مرة تفتح البرنامج على الجهاز ده.</p>' +
      '</form>';
    U.sheet({
      title: 'تغيير الكود', html: html, ok: 'حفظ',
      onOk: function (wrap, close) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="code"]');
        if (String(v.c1).length < 6) return fail(form, 'الكود الجديد ٦ أرقام على الأقل.');
        if (v.c1 !== v.c2) return fail(form, 'الكودين الجداد مش زي بعض.');
        ownerCheck(form, v.old, v.rec).then(function (ok) {
          if (!ok) { fail(form, 'الكود القديم أو كود الاسترجاع غلط.'); return; }
          core.setCode(String(v.c1)).then(function () {
            close();
            U.toast('الكود اتغير', 'ok');
          });
        });
        return false;
      }
    });
  }

  /* عرض الكود في شيت (بعد ما يكون اتخزن هاشه) */
  function showRecoveryCode(pretty) {
    var html = '<div class="rec-box">' +
      '<div class="rec-code" dir="ltr">' + esc(pretty) + '</div>' +
      '<button class="btn btn--ghost rec-copy" type="button" data-act="rec:copy" data-code="' + esc(pretty) + '">' + U.icon('down') + 'انسخه</button>' +
      '<p class="rec-warn">ده آخر مرة هيظهر. اكتبه في ورقة، ومتحفظوش في صورة على التليفون ولا تبعته لحد — ده مفتاح دائم، أي حد يشوفه يقدر يفتح البرنامج. أي كود استرجاع قديم بقى مش شغال.</p>' +
      '</div>';
    U.sheet({ title: 'كود الاسترجاع', html: html, ok: 'حفظته', cancel: 'اقفل' });
  }

  /* عرض كود استرجاع جديد (بيظهر مرة واحدة) */
  function newRecoverySheet() {
    var html = '<form data-f="rec2" autocomplete="off">' +
      '<p class="sheet-p">قبل ما نعرض كود جديد، أكد إنك صاحب الجهاز.</p>' +
      U.row(U.field({ label: 'الكود الحالي', name: 'old', type: 'password', inputmode: 'numeric' }) +
        U.field({ label: 'أو كود الاسترجاع', name: 'rec', type: 'text' })) +
      '<div class="form-err" hidden></div>' +
      '</form>';
    U.sheet({
      title: 'كود استرجاع جديد', html: html, ok: 'اعرض الكود',
      onOk: function (wrap, close) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="rec2"]');
        ownerCheck(form, v.old, v.rec).then(function (ok) {
          if (!ok) { fail(form, 'الكود أو كود الاسترجاع غلط.'); return; }
          var code = core.randomRecovery();
          core.setRecovery(code).then(function () {
            close();
            setTimeout(function () { showRecoveryCode(core.fmtRecovery(code)); }, 220);
          });
        });
        return false;
      }
    });
  }

  /* نسيت الكود: كود الاسترجاع → كود جديد */
  function forgot() {
    var html = '<form data-f="forgot" autocomplete="off">' +
      '<p class="sheet-p">اكتب كود الاسترجاع اللي ظهرلك أول مرة. مش بيفتح البيانات لوحده — بس بيخليك تعيّن كود جديد.</p>' +
      U.field({ label: 'كود الاسترجاع', name: 'rec', type: 'text', placeholder: 'XXXX-XXXX-XXXX-XXXX' }) +
      '<div class="form-err" hidden></div>' +
      '</form>';
    U.sheet({
      title: 'نسيت الكود', html: html, ok: 'تحقق',
      onOk: function (wrap, close) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="forgot"]');
        core.verifyRecovery(v.rec).then(function (ok) {
          if (!ok) { fail(form, 'كود الاسترجاع غلط.'); return; }
          close();
          setTimeout(newCodeAfterRecovery, 240);
        });
        return false;
      }
    });
  }

  function newCodeAfterRecovery() {
    var html = '<form data-f="newpin" autocomplete="off">' +
      '<p class="sheet-p">تمام، الكود اتأكد. اختار كود دخول جديد — البيانات كلها زي ما هي.</p>' +
      U.row(U.field({ label: 'الكود الجديد', name: 'c1', type: 'password', inputmode: 'numeric', placeholder: '٦ أرقام على الأقل' }) +
        U.field({ label: 'تأكيد الكود', name: 'c2', type: 'password', inputmode: 'numeric' })) +
      '<div class="form-err" hidden></div>' +
      '</form>';
    U.sheet({
      title: 'كود جديد', html: html, ok: 'حفظ وافتح',
      onOk: function (wrap, close) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="newpin"]');
        if (String(v.c1).length < 6) return fail(form, 'الكود ٦ أرقام على الأقل.');
        if (v.c1 !== v.c2) return fail(form, 'الكودين مش زي بعض.');
        core.setCode(String(v.c1)).then(function () {
          core.unlock();
          close();
          BR.app.render();
          U.toast('الكود اتغير، وبياناتك زي ما هي', 'ok');
        });
        return false;
      }
    });
  }

  function setExport() {
    var data = JSON.stringify(S(), null, 1);
    var name = 'anbar-backup-' + C.todayISO() + '.json';
    core.download(name, data, 'application/json;charset=utf-8');
    U.toast('النسخة نزلت على جهازك', 'ok');
  }

  function setImport() {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var obj;
        try { obj = JSON.parse(String(rd.result)); } catch (e) { U.toast('الملف مش مقروء', 'bad'); return; }
        if (!obj || !Array.isArray(obj.cycles)) { U.toast('الملف مش نسخة احتياطية للبرنامج', 'bad'); return; }
        /* النسخة اللي فيها كود بترجّع كودها وكلماتها معاها. لازم العميل يعرف
           قبل ما يوافق، لأن الورقة اللي كتبها دلوقتي مش هتشتغل بعد الاسترجاع. */
        var hadSec = !!(obj.sec && obj.sec.hash);
        var hadRec = !!(obj.sec && obj.sec.recHash);
        var body = 'البيانات الحالية هتتبدل باللي في الملف.' + (!hadSec
          ? ' الكود وكلمات الاسترجاع بتوعك هيفضلوا زي ما هما.'
          : (hadRec
            ? ' وكمان الكود وكلمات الاسترجاع هيرجعوا زي ما كانوا في النسخة — لو مش فاكرهم، هتحتاج النسخة تاني.'
            : ' والكود هيرجع لكود النسخة، والنسخة دي مش فيها كلمات استرجاع — لو مش فاكره، هتحتاج النسخة تاني.'));
        U.confirm('استرجاع النسخة؟', body, 'استرجع', function () {
          var keepSec = S().sec;
          core.S = core.migrate(obj);
          if (!core.S.sec.hash) core.S.sec = keepSec;
          core.save();
          BR.app.render();
          var after = S().sec || {};
          U.toast(!hadSec
            ? 'تم الاسترجاع — كودك وكلماتك زي ما هما.'
            : (after.recHash
              ? 'تم الاسترجاع — الكود وكلمات الاسترجاع بقوا بتوع النسخة. لو مش فاكرهم، هتحتاج النسخة تاني.'
              : 'تم الاسترجاع — الكود بقى بتاع النسخة. لو مش فاكره، هتحتاج النسخة تاني.'), 'ok');
        }, true);
      };
      rd.readAsText(f);
    };
    inp.click();
  }

  function setWipe() {
    var html = '<form data-f="wipe" autocomplete="off">' +
      '<p class="sheet-p">هتمسح كل الدورات والبيانات من الجهاز. اكتب كلمة <b>مسح</b> للتأكيد.</p>' +
      U.field({ label: 'التأكيد', name: 'word', type: 'text', placeholder: 'مسح' }) +
      '<div class="form-err" hidden></div></form>';
    U.sheet({
      title: 'مسح كل البيانات', html: html, ok: 'امسح كل حاجة', danger: true,
      onOk: function (wrap) {
        var v = vals(wrap), form = wrap.querySelector('[data-f="wipe"]');
        if (String(v.word).trim() !== 'مسح') return fail(form, 'اكتب «مسح» بالظبط.');
        var sec = S().sec;
        core.S = core.emptyState();
        core.S.sec = sec;
        core.save();
        BR.app.render();
        U.toast('كل البيانات اتمسحت', 'ok');
      }
    });
  }

  function setDemo() {
    U.confirm('تحميل دورة تجريبية؟', 'هتتضاف دورة كاملة ٢٠ يوم ببيانات واقعية عشان تشوف الشكل والحسابات. تقدر تمسحها بعد كده من السجل.', 'حمّل', function () {
      var st = S().std;
      var today = C.todayISO();
      var start = C.addDays(today, -19);
      var cy = core.newCycle({ name: 'دورة تجريبية', start: start, chicks: 1000, chickPrice: st.chickPrice, targetDays: st.saleAge });
      var deadPlan = { 1: 5, 2: 3, 3: 2, 5: 1, 8: 2, 11: 1, 14: 2, 17: 1 };
      var live = 1000;
      for (var d = 1; d <= 20; d++) {
        var date = C.addDays(start, d - 1);
        var dead = deadPlan[d] || 0;
        var ph = C.phaseOf(st, d);
        var perBird = C.stdRow(st, d).f / 1000;
        var feed = Math.round(perBird * live);
        cy.daily.push({
          id: core.uid('d'), date: date, dead: dead, cull: 0,
          feed: ph === 's' ? { s: feed, g: 0, f: 0 } : (ph === 'g' ? { s: 0, g: feed, f: 0 } : { s: 0, g: 0, f: feed }),
          water: Math.round(feed * 1.8), temp: d <= 3 ? 33 : (d <= 10 ? 30 : 27), note: ''
        });
        live -= dead;
      }
      [[7, 0.204], [14, 0.570], [20, 1.03]].forEach(function (x) {
        cy.weights.push({ id: core.uid('w'), date: C.addDays(start, x[0] - 1), birds: 50, totalKg: +(50 * x[1]).toFixed(2), note: '' });
      });
      cy.feeds.push({ id: core.uid('f'), date: C.addDays(start, 0), phase: 's', bags: 18, kgPerBag: 50, pricePerTon: st.feedPrices.s, note: '' });
      cy.feeds.push({ id: core.uid('f'), date: C.addDays(start, 9), phase: 'g', bags: 26, kgPerBag: 50, pricePerTon: st.feedPrices.g, note: '' });
      cy.feeds.push({ id: core.uid('f'), date: C.addDays(start, 19), phase: 'f', bags: 14, kgPerBag: 50, pricePerTon: st.feedPrices.f, note: '' });
      cy.costs.push({ id: core.uid('k'), date: C.addDays(start, 0), cat: 'med', amount: 3200, note: 'تحصينات وأدوية' });
      cy.costs.push({ id: core.uid('k'), date: C.addDays(start, 0), cat: 'lab', amount: 4000, note: 'عامل العنبر' });
      cy.costs.push({ id: core.uid('k'), date: C.addDays(start, 5), cat: 'util', amount: 2600, note: 'كهرباء وغاز' });
      cy.costs.push({ id: core.uid('k'), date: C.addDays(start, 0), cat: 'litter', amount: 1500, note: 'نقدة' });
      core.save();
      BR.app.render();
      U.toast('الدورة التجريبية جاهزة', 'ok');
    });
  }

  function curveReset() {
    U.confirm('استعادة المنحنى؟', 'هنرجع أرقام المعيار الأصلية بدل اللي عدلته.', 'استعيد', function () {
      S().std.curve = C.stdDefaults().curve;
      after('المنحنى رجع للأصل');
    });
  }

  BR.act = {
    dailyQuick: dailyQuick, dailyAdd: function () { dailySheet(null); }, dailyEdit: dailyEdit, dailyDel: dailyDel,
    wAdd: function () { weightSheet(null); }, wEdit: function (id) {
      var cy = cur();
      var w = (cy.weights || []).filter(function (x) { return x.id === id; })[0];
      if (w) weightSheet(w);
    }, wDel: weightDel,
    feedAdd: function () { feedSheet(null); }, feedEdit: function (id) {
      var cy = cur();
      var fd = (cy.feeds || []).filter(function (x) { return x.id === id; })[0];
      if (fd) feedSheet(fd);
    }, feedDel: feedDel,
    costAdd: function () { costSheet(null); }, costEdit: function (id) {
      var cy = cur();
      var c = (cy.costs || []).filter(function (x) { return x.id === id; })[0];
      if (c) costSheet(c);
    }, costDel: costDel,
    saleAdd: function () { saleSheet(null); }, saleEdit: saleEdit, saleDel: saleDel,
    manureAdd: function () { manureSheet(null); },
    vacToggle: vacToggle,
    cycleNew: cycleNew, cycleClose: cycleClose, cycleReopen: cycleReopen, cycleDel: cycleDel,
    cycleSet: function (id) { S().cur = id; after('اتفتحت'); core.go('#/'); },
    setCode: setCode, newRecovery: newRecoverySheet, forgot: forgot, setExport: setExport,
    trialEnded: trialEnded, activate: activate, setImport: setImport, setWipe: setWipe, setDemo: setDemo,
    setLock: function () { core.lock(); BR.app.render(); },
    curveReset: curveReset
  };
})(typeof window !== 'undefined' ? window : globalThis);
