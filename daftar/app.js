/* دفتر — الشات والأرقام. كل الحساب في core.js، هنا الواجهة بس. */
(function () {
  'use strict';
  var D = window.DAFTAR;
  var KEY = 'daftar.v1';

  var S = { entries: [], chat: [], awaiting: null, editing: null };

  /* ---------- تخزين ---------- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        S.entries = o.entries || [];
        S.chat = o.chat || [];
      }
    } catch (e) { /* لو التخزين مقفول، التطبيق يشتغل في الذاكرة */ }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, entries: S.entries, chat: S.chat })); } catch (e) {}
  }

  /* ---------- أدوات ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function $(id) { return document.getElementById(id); }
  function money(n) { return D.money(n) + ' ج.م'; }
  function today() {
    var d = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function fmtDate(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) return iso || '';
    return parts[2] + '/' + parts[1];
  }

  /* ---------- الشات ---------- */
  function push(msg) { S.chat.push(msg); save(); renderLog(); scrollDown(); }
  function scrollDown() {
    var v = $('view-chat');
    requestAnimationFrame(function () { window.scrollTo(0, document.body.scrollHeight); });
  }

  function renderLog() {
    var log = $('log');
    log.innerHTML = '';
    S.chat.forEach(function (m, i) { log.appendChild(renderMsg(m, i)); });
  }

  function renderMsg(m, i) {
    if (m.type === 'card') return renderCard(m, i);
    if (m.type === 'q') return renderQuestion(m, i);
    if (m.type === 'chips') {
      var box = el('div', 'chips');
      m.options.forEach(function (o) {
        var b = el('button', 'chip', o.label);
        b.type = 'button';
        b.onclick = function () { fillInput(o.fill || o.label); };
        box.appendChild(b);
      });
      return box;
    }
    var d = el('div', 'msg ' + (m.who === 'me' ? 'me' : 'app'));
    d.appendChild(document.createTextNode(m.text || ''));
    if (m.sub) { var s = el('div', 'sub'); s.textContent = m.sub; d.appendChild(s); }
    return d;
  }

  function renderCard(m, i) {
    var c = el('div', 'card' + (m.status === 'done' ? ' done' : ''));
    var p = m.proposal || {};
    c.appendChild(el('div', 'head', m.status === 'done' ? ('اتسجل في ' + fmtDate(p.date)) : 'هسجل:'));
    var lines = el('div', 'lines');
    (p.lines || []).forEach(function (l) {
      var row = el('div', 'jl ' + (l.debit ? 'dr' : 'cr'));
      row.appendChild(el('span', 'side', l.debit ? 'مدين' : 'دائن'));
      row.appendChild(el('span', 'name', D.accName(l.role, l.party)));
      row.appendChild(el('span', 'amt', D.money(l.debit || l.credit)));
      lines.appendChild(row);
    });
    c.appendChild(lines);
    var acts = el('div', 'acts');
    if (m.status === 'pending') {
      var ok = el('button', 'btn primary', 'تمام'); ok.type = 'button';
      ok.onclick = function () { confirmCard(i); };
      var ed = el('button', 'btn', 'تعديل'); ed.type = 'button';
      ed.onclick = function () { openSheet(m.proposal, null, i); };
      var no = el('button', 'btn ghost', 'إلغاء'); no.type = 'button';
      no.onclick = function () { cancelCard(i); };
      acts.appendChild(ok); acts.appendChild(ed); acts.appendChild(no);
    } else {
      if (m.status === 'canceled') acts.appendChild(el('span', 'stamp no', 'اتلغى'));
    }
    c.appendChild(acts);
    return c;
  }

  function renderQuestion(m, i) {
    var wrap = el('div', '');
    wrap.style.display = 'contents';
    var b = el('div', 'msg app');
    b.appendChild(document.createTextNode(m.text));
    wrap.appendChild(b);
    if (m.options && m.options.length) {
      var box = el('div', 'chips');
      m.options.forEach(function (o) {
        var btn = el('button', 'chip', o.label);
        btn.type = 'button';
        btn.onclick = function () { answer(m, o.answer); };
        box.appendChild(btn);
      });
      wrap.appendChild(box);
    }
    return wrap;
  }

  /* ---------- الأسئلة ---------- */
  var CATS = [
    { role: 'exp_rent', label: 'إيجار' }, { role: 'exp_utilities', label: 'كهربا ومياه' },
    { role: 'exp_salaries', label: 'مرتبات' }, { role: 'exp_fuel', label: 'بنزين' },
    { role: 'exp_transport', label: 'نقل وشحن' }, { role: 'exp_maint', label: 'صيانة' },
    { role: 'exp_bank', label: 'فوائد وبنك' }, { role: 'exp_tax', label: 'ضرايب ورسوم' },
    { role: 'exp_other', label: 'مصاريف متنوعة' }
  ];

  function ask(kind, partial) {
    var m = { who: 'app', type: 'q', qkind: kind, partial: partial, options: [] };
    if (kind === 'method') {
      m.text = 'الفلوس اتدفعت كاش ولا على الحساب؟';
      m.options = [{ label: 'كاش', answer: { method: 'cash' } },
                   { label: 'على الحساب', answer: { method: 'credit' } },
                   { label: 'في البنك', answer: { method: 'bank' } }];
    } else if (kind === 'category') {
      m.text = 'المصروف ده إيه؟';
      m.options = CATS.map(function (c) { return { label: c.label, answer: { cat: c.role } }; });
    } else if (kind === 'amount') {
      m.text = 'المبلغ كام؟';
      S.awaiting = { field: 'amount', partial: partial };
    } else if (kind === 'party_collect') {
      m.text = 'الفلوس دي من مين؟ اكتب الاسم، أو لو دي مبيعات كاش اختار من تحت.';
      m.options = [{ label: 'دي مبيعات كاش', answer: { kind: 'sale', method: 'cash' } }];
      S.awaiting = { field: 'party', partial: partial };
    } else {
      m.text = 'مش فهمت الجملة دي. اكتبها كده: «اشتريت بضاعة بـ5000 من أحمد» أو «دفعت إيجار 3000».';
      m.options = [];
    }
    push(m);
  }

  function answer(qmsg, ans) {
    if (!ans) return;
    S.awaiting = null;
    var p = D.resolveAnswer(qmsg.partial, ans);
    if (p.missing) { ask(p.missing, p); return; }
    push({ who: 'app', type: 'card', proposal: p, status: 'pending' });
  }

  /* ---------- استلام جملة ---------- */
  function submit(text) {
    text = String(text || '').trim();
    if (!text) return;
    push({ who: 'me', text: text });

    if (S.awaiting) {
      var a = S.awaiting;
      if (a.field === 'amount') {
        var f = D.findAmount(D.norm(text));
        if (f) {
          S.awaiting = null;
          var p1 = D.resolveAnswer(a.partial, { amount: f.value });
          if (p1.missing) ask(p1.missing, p1); else push({ who: 'app', type: 'card', proposal: p1, status: 'pending' });
          return;
        }
        S.awaiting = null;   // مش مبلغ؟ نرجع نفهم الجملة من الأول
      } else if (a.field === 'party') {
        if (!/\d/.test(text)) {
          S.awaiting = null;
          var p2 = D.resolveAnswer(a.partial, { party: text });
          if (p2.missing) ask(p2.missing, p2); else push({ who: 'app', type: 'card', proposal: p2, status: 'pending' });
          return;
        }
        S.awaiting = null;
      }
    }

    D.understand(text).then(function (res) {
      var shown = 0;
      (res.items || []).forEach(function (it) {
        if (it.type === 'proposal') {
          push({ who: 'app', type: 'card', proposal: it.proposal, status: 'pending' });
          shown++;
        }
      });
      (res.items || []).forEach(function (it) {
        if (it.type === 'question') { ask(it.kind, it.partial); shown++; }
      });
      if (!shown) ask('what', {});
    });
  }

  /* ---------- تأكيد / إلغاء ---------- */
  function confirmCard(i) {
    var m = S.chat[i];
    if (!m || m.status !== 'pending') return;
    var p = m.proposal;
    var before = S.entries.slice();
    var note = '';
    if (p.kind === 'stock') {
      var old = S.entries.filter(function (x) { return x.kind === 'stock'; });
      if (old.length) { S.entries = S.entries.filter(function (x) { return x.kind !== 'stock'; }); note = ' (الجرد القديم اتشال)'; }
      before = S.entries.slice();
    }
    var e = D.makeEntry(p.lines, p.text || '', p.date || today(), { kind: p.kind, raw: p.text });
    S.entries.push(e);
    m.status = 'done'; m.entryId = e.id;
    save(); renderLog();
    var changes = D.changesText(before, S.entries);
    push({ who: 'app', text: 'تمام، اتسجل في ' + fmtDate(e.date) + '.' + note, sub: changes || '' });
    renderSum(); renderNums();
  }

  function cancelCard(i) {
    var m = S.chat[i];
    if (!m || m.status !== 'pending') return;
    m.status = 'canceled';
    save(); renderLog();
    push({ who: 'app', text: 'تمام، مش هسجله.' });
  }

  /* ---------- التعديل ---------- */
  function openSheet(proposal, entry, chatIndex) {
    var drSel = $('f-dr'), crSel = $('f-cr');
    if (!drSel.options.length) {
      D.ACCOUNTS.forEach(function (a) {
        [drSel, crSel].forEach(function (s) {
          var o = document.createElement('option');
          o.value = a.role; o.textContent = a.name;
          s.appendChild(o);
        });
      });
    }
    var lines = (entry ? entry.lines : proposal.lines) || [];
    var dr = lines.filter(function (l) { return l.debit; })[0] || {};
    var cr = lines.filter(function (l) { return l.credit; })[0] || {};
    var amt = (dr.debit || cr.credit || 0);
    $('f-amount').value = amt;
    $('f-date').value = (entry ? entry.date : (proposal.date || today()));
    drSel.value = dr.role || 'exp_other';
    crSel.value = cr.role || 'cash';
    $('f-party').value = (dr.party || cr.party || '');
    S.editing = { entry: entry || null, proposal: proposal || null, chatIndex: chatIndex == null ? null : chatIndex };
    $('sheet-wrap').classList.add('on');
    $('sheet-wrap').setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    $('sheet-wrap').classList.remove('on');
    $('sheet-wrap').setAttribute('aria-hidden', 'true');
    S.editing = null;
  }

  function saveSheet() {
    var amt = parseFloat($('f-amount').value);
    if (!(amt > 0)) { $('f-amount').focus(); return; }
    var date = $('f-date').value || today();
    var drRole = $('f-dr').value, crRole = $('f-cr').value;
    var party = $('f-party').value.trim() || null;
    var lines = [
      { role: drRole, party: party, debit: amt },
      { role: crRole, party: party, credit: amt }
    ];
    var ed = S.editing;
    if (ed && ed.entry) {
      var before = S.entries.slice();
      var idx = S.entries.findIndex(function (x) { return x.id === ed.entry.id; });
      var neu = D.makeEntry(lines, ed.entry.memo, date, { kind: ed.entry.kind, id: ed.entry.id, raw: ed.entry.raw, ts: ed.entry.ts });
      if (idx >= 0) S.entries[idx] = neu;
      save();
      var changes = D.changesText(before, S.entries);
      push({ who: 'app', text: 'اتعدل القيد.', sub: changes });
    } else if (ed && ed.chatIndex != null) {
      var m = S.chat[ed.chatIndex];
      if (m) {
        m.proposal = { kind: m.proposal.kind, lines: lines, date: date, text: m.proposal.text, party: party };
      }
      save(); renderLog();
    }
    closeSheet();
    renderSum(); renderNums();
  }

  /* ---------- الأرقام ---------- */
  function renderSum() {
    var t = D.accountTotals(S.entries);
    var cash = D.bal(t, 'cash'), bank = D.bal(t, 'bank');
    var s = $('sum');
    s.innerHTML = '';
    s.appendChild(box('كاش', cash));
    if (bank) s.appendChild(box('بنك', bank));
  }
  function box(label, v) {
    var d = el('span', '');
    d.appendChild(document.createTextNode(label + ' '));
    d.appendChild(el('b', '', D.money(v)));
    return d;
  }

  function panel(title, tag) {
    var p = el('div', 'panel');
    var h = el('h2', '', title);
    if (tag) { var t = el('span', 'tag ' + tag.kind, tag.text); h.appendChild(t); }
    p.appendChild(h);
    var rows = el('div', 'rows');
    p.appendChild(rows);
    return { panel: p, rows: rows };
  }
  function row(rowsBox, name, value, cls) {
    var r = el('div', 'row' + (cls ? ' ' + cls : ''));
    r.appendChild(el('span', 'n', name));
    r.appendChild(el('span', 'v', value));
    rowsBox.appendChild(r);
  }

  function renderNums() {
    var wrap = $('nums');
    wrap.innerHTML = '';
    var t = D.accountTotals(S.entries);
    var tb = D.trialBalance(S.entries);
    var is = D.incomeStatement(S.entries);
    var bs = D.balanceSheet(S.entries);
    var parties = D.partyBalances(S.entries);

    if (!S.entries.length) {
      var e0 = panel('الأرقام', null);
      e0.rows.appendChild(el('div', 'empty', 'لسه مفيش قيود. أول ما تسجل حاجة في الشات، الأرقام هتظهر هنا.'));
      wrap.appendChild(e0.panel);
      return;
    }

    // ملخص
    var p1 = panel('الملخص', null);
    row(p1.rows, 'كاش', money(D.bal(t, 'cash')));
    if (D.bal(t, 'bank')) row(p1.rows, 'بنك', money(D.bal(t, 'bank')));
    var rec = parties.receivables.reduce(function (a, x) { return a + x.amount; }, 0);
    var pay = parties.payables.reduce(function (a, x) { return a + x.amount; }, 0);
    if (rec) row(p1.rows, rec > 0 ? 'ليك عند عملاء' : 'عملاء دفعوا زيادة', money(Math.abs(rec)));
    if (pay) row(p1.rows, pay > 0 ? 'عليك للموردين' : 'دفعت للموردين زيادة', money(Math.abs(pay)));
    wrap.appendChild(p1.panel);

    // قائمة الدخل
    var p2 = panel('قائمة الدخل', null);
    var countAmt = S.entries.filter(function (e) { return e.kind === 'stock'; }).reduce(function (a, e) {
      return a + e.lines.reduce(function (s, l) { return s + (l.role === 'inventory' ? (l.debit || 0) : 0); }, 0);
    }, 0);
    is.revenue.forEach(function (r) { row(p2.rows, r.name, money(r.amount)); });
    if (!is.revenue.length) row(p2.rows, 'إيرادات', money(0));
    if (is.revenue.length > 1) row(p2.rows, 'إجمالي الإيرادات', money(is.totalRevenue), 'total');
    is.expenses.forEach(function (r) {
      if (r.name === 'مشتريات بضاعة' && countAmt) {
        row(p2.rows, 'مشتريات بضاعة', '(' + money(r.amount + countAmt) + ')');
        row(p2.rows, 'بضاعة آخر المدة', money(countAmt));
      } else {
        row(p2.rows, r.name, '(' + money(r.amount) + ')');
      }
    });
    row(p2.rows, 'تكلفة البضاعة والمصروفات', money(is.totalExpenses), 'total');
    row(p2.rows, is.net >= 0 ? 'صافي الربح' : 'صافي الخسارة', money(Math.abs(is.net)), 'total big');
    wrap.appendChild(p2.panel);

    // المركز المالي
    var p3 = panel('المركز المالي', { kind: bs.balanced ? 'ok' : 'bad', text: bs.balanced ? 'متوازن' : 'فرق ' + D.money(bs.diff) });
    bs.assets.forEach(function (r) { row(p3.rows, r.name, money(r.amount)); });
    row(p3.rows, 'إجمالي الأصول', money(bs.totalAssets), 'total');
    bs.liabilities.forEach(function (r) { row(p3.rows, r.name, money(r.amount)); });
    row(p3.rows, 'إجمالي الالتزامات', money(bs.totalLiabilities), 'total');
    bs.equity.forEach(function (r) { row(p3.rows, r.name, money(r.amount)); });
    row(p3.rows, 'إجمالي حقوق الملكية', money(bs.totalEquity), 'total');
    row(p3.rows, 'الالتزامات + حقوق الملكية', money(bs.totalLiabsEquity), 'total');
    wrap.appendChild(p3.panel);

    // ميزان المراجعة
    var p4 = panel('ميزان المراجعة', { kind: tb.balanced ? 'ok' : 'bad', text: tb.balanced ? 'سليم' : 'فرق ' + D.money(tb.diff) });
    tb.rows.forEach(function (r) {
      row(p4.rows, r.name, (r.debit ? D.money(r.debit) + ' مدين' : D.money(r.credit) + ' دائن'));
    });
    row(p4.rows, 'الإجمالي', D.money(tb.totalDr) + ' / ' + D.money(tb.totalCr), 'total');
    wrap.appendChild(p4.panel);

    // الأطراف
    if (parties.receivables.length || parties.payables.length) {
      var p5 = panel('الناس', null);
      parties.receivables.forEach(function (x) {
        row(p5.rows, x.amount > 0 ? (x.party + ' ليه') : (x.party + ' دفع زيادة'), money(Math.abs(x.amount)));
      });
      parties.payables.forEach(function (x) {
        row(p5.rows, x.amount > 0 ? (x.party + ' عليه') : (x.party + ' ليه عندنا'), money(Math.abs(x.amount)));
      });
      wrap.appendChild(p5.panel);
    }

    // القيود
    var p6 = panel('القيود', null);
    var list = S.entries.slice().reverse();
    list.forEach(function (e) {
      var box2 = el('div', 'entry');
      var tt = el('div', 't');
      tt.appendChild(el('div', '', e.memo || 'قيد'));
      tt.appendChild(el('div', 'd', fmtDate(e.date)));
      var amt = e.lines.reduce(function (a, l) { return a + (l.debit || 0); }, 0);
      box2.appendChild(tt);
      box2.appendChild(el('div', 'a', D.money(amt)));
      var ops = el('div', 'ops');
      var ed = el('button', 'icon', 'تعديل'); ed.type = 'button';
      ed.onclick = function () { openSheet(null, e, null); };
      var del = el('button', 'icon', 'امسح'); del.type = 'button';
      var armed = false;
      del.onclick = function () {
        if (!armed) { armed = true; del.textContent = 'متأكد؟'; setTimeout(function () { armed = false; del.textContent = 'امسح'; }, 2500); return; }
        deleteEntry(e.id);
      };
      ops.appendChild(ed); ops.appendChild(del);
      box2.appendChild(ops);
      p6.rows.appendChild(box2);
    });
    wrap.appendChild(p6.panel);
  }

  function deleteEntry(id) {
    var before = S.entries.slice();
    S.entries = S.entries.filter(function (e) { return e.id !== id; });
    save();
    var changes = D.changesText(before, S.entries);
    push({ who: 'app', text: 'اتشال القيد.', sub: changes });
    renderSum(); renderNums();
  }

  /* ---------- التابات ---------- */
  function setTab(which) {
    var chat = which === 'chat';
    $('view-chat').classList.toggle('hidden', !chat);
    $('view-nums').classList.toggle('hidden', chat);
    $('tab-chat').classList.toggle('on', chat);
    $('tab-nums').classList.toggle('on', !chat);
    $('tab-chat').setAttribute('aria-selected', chat ? 'true' : 'false');
    $('tab-nums').setAttribute('aria-selected', chat ? 'false' : 'true');
    if (!chat) renderNums();
    document.querySelector('.composer').classList.toggle('hidden', !chat);
    window.scrollTo(0, 0);
  }

  function fillInput(t) {
    var i = $('input');
    i.value = t;
    i.focus();
  }

  /* ---------- بدء ---------- */
  function seed() {
    if (S.chat.length) return;
    S.chat.push({ who: 'app', type: 'text', text: 'اكتب اللي حصل وأنا أسجله في الحسابات. مثلاً: «اشتريت بضاعة بـ5000 من أحمد» أو «دفعت إيجار 3000» أو «بعت بـ1200 كاش».' });
    S.chat.push({ who: 'app', type: 'chips', options: [
      { label: 'دفعت إيجار 3000', fill: 'دفعت إيجار 3000' },
      { label: 'اشتريت بضاعة بـ5000 من أحمد', fill: 'اشتريت بضاعة بـ5000 من أحمد' },
      { label: 'بعت بـ1200 كاش', fill: 'بعت بـ1200 كاش' },
      { label: 'حطيت 20000 راس مال', fill: 'حطيت 20000 راس مال' },
      { label: 'عندي بضاعة بـ 9000 في المخزن', fill: 'عندي بضاعة بـ 9000 في المخزن' }
    ] });
    save();
  }

  /* ============================================================
     الموديل على السيرفر — المكان الوحيد اللي فيه نداء شبكة
     POST /api/understand  →  {engine:'model', items:[...]}
     أي فشل أو timeout أو رد مش مفهوم = المحلل المحلي يكمّل عادي.
     المفتاح: ?model=0 يطفي الموديل، ?model=1 يشغّله.
     ============================================================ */
  var MODEL_KEY = 'daftar.model';
  var MODEL_URL = '/api/understand';
  var MODEL_TIMEOUT = 5000;
  var modelOff = false;          // السيرفر مش موجود (404/501) → نبطّل نحاول في الجلسة دي
  var modelCool = 0;             // فشل مؤقت → نستنى شوية قبل ما نحاول تاني

  function modelEnabled() {
    var q = '';
    try { q = new URLSearchParams(location.search).get('model') || ''; } catch (e) {}
    if (q === '0') { try { localStorage.setItem(MODEL_KEY, '0'); } catch (e) {} return false; }
    if (q === '1') { try { localStorage.setItem(MODEL_KEY, '1'); } catch (e) {} return true; }
    try { if (localStorage.getItem(MODEL_KEY) === '0') return false; } catch (e) {}
    return true;
  }

  function accountsPayload() {
    var list = D.ACCOUNTS.map(function (a) { return { name: a.name }; });
    var pb = D.partyBalances(S.entries);
    pb.receivables.forEach(function (x) { list.push({ name: 'عملاء · ' + x.party }); });
    pb.payables.forEach(function (x) { list.push({ name: 'موردين · ' + x.party }); });
    return list;
  }

  function num(v) {
    if (typeof v === 'number') return v;
    if (v == null) return 0;
    var s = D.norm(String(v)).replace(/[^\d.]/g, '');
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }

  function lineFromSpec(spec) {
    var s = String(spec == null ? '' : spec).trim();
    if (!s) return null;
    var parts = s.split('·');
    var base = parts[0].trim(), party = (parts[1] || '').trim() || null;
    var found = null;
    for (var i = 0; i < D.ACCOUNTS.length; i++) {
      var a = D.ACCOUNTS[i];
      if (a.role === base || D.norm(a.name) === D.norm(base)) { found = a; break; }
    }
    if (!found) return null;
    return { role: found.role, party: party, debit: 0, credit: 0 };
  }

  function mapProposal(p) {
    if (!p || typeof p !== 'object') return null;
    var out = {
      kind: p.kind || p.op || 'other',
      amount: num(p.amount),
      party: p.party || null,
      method: p.method || null,
      cat: p.cat || null,
      asset: !!p.asset,
      date: p.date || today(),
      confidence: p.confidence != null ? p.confidence : 0.7,
      text: p.text || '',
      lines: []
    };
    var lines = p.lines || [];
    if (lines.length) {
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i] || {};
        var base = (l.role ? lineFromSpec(l.role) : null) || lineFromSpec(l.account || l.name || l.account_name);
        if (!base) return null;                       // حساب مش من شجرتنا = رد مرفوض
        base.party = l.party || base.party || null;
        base.debit = num(l.debit);
        base.credit = num(l.credit);
        out.lines.push(base);
      }
      var dr = 0, cr = 0;
      out.lines.forEach(function (l) { dr += l.debit; cr += l.credit; });
      if (dr <= 0 || Math.abs(dr - cr) > 0.005) return null;   // قيد مش متوازن = مرفوض
    } else if (out.amount > 0) {
      out.lines = D.plan(out);
    } else {
      return null;
    }
    if (!out.lines.length) return null;
    return out;
  }

  function mergeLocalPartial(items, text) {
    // لو السؤال رجع من غير تفاصيل، نكمّله من المحلل المحلي
    var local = null;
    items.forEach(function (it) {
      if (it && it.type === 'question' && (!it.partial || !it.partial.kind)) {
        if (!local) local = D.understandLocal(text).items;
        var match = null;
        local.forEach(function (li) {
          if (!match && li.type === 'question' && li.kind === it.kind) match = li.partial;
        });
        if (!match) local.forEach(function (li) { if (!match && li.partial) match = li.partial; });
        if (match) it.partial = match;
      }
    });
    return items;
  }

  function remoteUnderstand(text) {
    if (!modelEnabled() || modelOff) return Promise.reject(new Error('model off'));
    if (modelCool && Date.now() < modelCool) return Promise.reject(new Error('cooling'));
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.reject(new Error('offline'));
    if (location.protocol === 'file:') return Promise.reject(new Error('no host'));
    var ctrl = null, timer = null;
    try { ctrl = new AbortController(); } catch (e) { ctrl = null; }
    var opts = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: text, accounts: accountsPayload(), today: today() })
    };
    if (ctrl) { opts.signal = ctrl.signal; timer = setTimeout(function () { ctrl.abort(); }, MODEL_TIMEOUT); }
    return fetch(MODEL_URL, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r) throw new Error('status');
      if (r.status === 404 || r.status === 501 || r.status === 405) { modelOff = true; throw new Error('no endpoint'); }
      if (r.status !== 200) { modelCool = Date.now() + 60000; throw new Error('status'); }
      return r.json();
    }).then(function (j) {
      if (!j || j.error || !Array.isArray(j.items) || !j.items.length) throw new Error('shape');
      var items = [];
      j.items.forEach(function (it) {
        if (!it || !it.type) return;
        if (it.type === 'proposal') {
          var p = mapProposal(it.proposal || it);
          if (p) items.push({ type: 'proposal', proposal: p });
        } else if (it.type === 'question' && it.kind) {
          items.push({ type: 'question', kind: it.kind, partial: it.partial || {} });
        }
      });
      if (!items.length) throw new Error('unusable');
      return { engine: 'model', items: mergeLocalPartial(items, text) };
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      if (!modelCool && String(e && e.message) !== 'no endpoint') modelCool = Date.now() + 60000;
      throw e;
    });
  }

  function init() {
    load();
    seed();
    try { D.setRemoteEngine(remoteUnderstand); } catch (e) {}
    renderLog(); renderSum(); renderNums();
    $('composer').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var i = $('input');
      var t = i.value;
      i.value = '';
      submit(t);
      i.focus();
    });
    $('tab-chat').onclick = function () { setTab('chat'); };
    $('tab-nums').onclick = function () { setTab('nums'); };
    $('f-save').onclick = saveSheet;
    $('f-cancel').onclick = closeSheet;
    $('sheet-wrap').addEventListener('click', function (ev) { if (ev.target === $('sheet-wrap')) closeSheet(); });
    window.addEventListener('resize', function () { if (!$('view-nums').classList.contains('hidden')) renderNums(); });
  }

  document.addEventListener('DOMContentLoaded', init);
  window.DAFTAR_APP = { submit: submit, state: S, confirmCard: confirmCard, modelEnabled: modelEnabled };
})();
