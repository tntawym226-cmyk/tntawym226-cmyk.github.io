/* دفتر — الشات والأرقام. كل الحساب في core.js، هنا الواجهة بس. */
(function () {
  'use strict';
  var D = window.DAFTAR;
  var KEY = 'daftar.v1';

  var S = { entries: [], chat: [], changes: [], closedYears: [], closedMonths: [], assets: [], items: [], prepaids: [], awaiting: null, editing: null, submitSeq: 0 };

  /* ---------- تخزين ---------- */
  var BAK = KEY + '.bak';
  var BEFORE = KEY + '.before-import';
  var BROKEN = KEY + '.broken';
  var STORE = { loadNote: '', saveWarned: false, broken: false };

  function readStore(k) {
    try {
      var raw = localStorage.getItem(k);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || !Array.isArray(o.entries)) return null;
      return o;
    } catch (e) { return null; }
  }
  function cleanEntries(list) {
    var out = [];
    (list || []).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      if (!Array.isArray(e.lines) || !e.lines.length) return;
      var ok = e.lines.every(function (l) { return l && typeof l === 'object' && (typeof l.debit === 'number' || typeof l.credit === 'number'); });
      if (!ok) return;
      out.push(e);
    });
    return out;
  }
  function keepBroken(raw) {
    try { if (raw && !localStorage.getItem(BROKEN)) localStorage.setItem(BROKEN, raw); } catch (e) {}
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return; }
    var main = readStore(KEY);
    if (main) {
      var cleaned = cleanEntries(main.entries);
      if (cleaned.length !== (main.entries || []).length) {
        STORE.loadNote = 'فيه سطور مش مظبوطة في المحفوظ، سيبتها بره وحفظت الباقي.';
      }
      S.entries = cleaned;
      S.chat = Array.isArray(main.chat) ? main.chat : [];
      S.changes = Array.isArray(main.changes) ? main.changes : [];
      S.closedYears = Array.isArray(main.closedYears) ? main.closedYears : [];
      S.closedMonths = cleanMonths(main.closedMonths);
      S.assets = Array.isArray(main.assets) ? main.assets : [];
      S.items = Array.isArray(main.items) ? main.items : [];
      S.prepaids = Array.isArray(main.prepaids) ? main.prepaids : [];
      return;
    }
    if (!raw) return;
    keepBroken(raw);
    var bak = readStore(BAK);
    if (bak) {
      S.entries = cleanEntries(bak.entries);
      S.chat = Array.isArray(bak.chat) ? bak.chat : [];
      S.changes = Array.isArray(bak.changes) ? bak.changes : [];
      S.closedYears = Array.isArray(bak.closedYears) ? bak.closedYears : [];
      S.closedMonths = cleanMonths(bak.closedMonths);
      S.assets = Array.isArray(bak.assets) ? bak.assets : [];
      S.items = Array.isArray(bak.items) ? bak.items : [];
      S.prepaids = Array.isArray(bak.prepaids) ? bak.prepaids : [];
      STORE.loadNote = 'الملف المحفوظ على الجهاز كان بايظ، رجّعت آخر نسخة سليمة.';
      STORE.broken = true;
      save();
      return;
    }
    STORE.loadNote = 'الملف المحفوظ على الجهاز كان بايظ ومفيش نسخة تانية، سيبت نسخة منه جوه الجهاز وبادئ على نضافة.';
    STORE.broken = true;
  }

  function save() {
    var payload = JSON.stringify({ v: 1, entries: S.entries, chat: S.chat, changes: S.changes, closedYears: S.closedYears, closedMonths: S.closedMonths, assets: S.assets, items: S.items, prepaids: S.prepaids });
    try {
      var prev = localStorage.getItem(KEY);
      if (prev && readStore(KEY)) {
        try { localStorage.setItem(BAK, prev); } catch (e) {}
      }
      localStorage.setItem(KEY, payload);
    } catch (e) {
      if (!STORE.saveWarned) {
        STORE.saveWarned = true;
        try { S.chat.push({ who: 'app', text: 'مش قادر أحفظ على الجهاز دلوقتي. آخر الحركات ممكن تضيع لو الصفحة اتقفلت.' }); } catch (e2) {}
      }
    }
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
    if (m.type === 'report') return reportCard(m.report);
    if (m.type === 'card') return renderCard(m, i);
    if (m.type === 'q') return renderQuestion(m, i);
    if (m.type === 'chips') {
      var box = el('div', 'chips');
      m.options.forEach(function (o) {
        var b = el('button', 'chip', o.label);
        b.type = 'button';
        b.onclick = function () { if (o.fill) { submit(o.fill); } else { fillInput(o.label); } };
        box.appendChild(b);
      });
      return box;
    }
    var d = el('div', 'msg ' + (m.who === 'me' ? 'me' : 'app'));
    d.appendChild(document.createTextNode(m.text || ''));
    if (m.sub) { var s = el('div', 'sub'); s.textContent = m.sub; d.appendChild(s); }
    return d;
  }

  // «هيحصل إيه» بلغة بسيطة قبل ما يتسجل
  function previewText(p) {
    try {
      var before = S.entries;
      var e = D.makeEntry(p.lines, p.text || '', p.date || today(), { kind: p.kind, raw: p.text });
      var after = before.concat([e]);
      var t1 = D.accountTotals(before), t2 = D.accountTotals(after), out = [];
      D.ACCOUNTS.forEach(function (a) {
        var d = D.round2(D.signedBal(t2, a.role) - D.signedBal(t1, a.role));
        if (!d) return;
        var up = (a.normal === 'debit') ? d > 0 : d < 0;
        out.push(a.name + ' ' + (up ? '+' : '−') + D.money(Math.abs(d)));
      });
      return out.join(' · ');
    } catch (err) { return ''; }
  }

  function renderCard(m, i) {
    var p = m.proposal || {};
    var valid = (p.lines || []).some(function (l) { return (l.debit || 0) > 0 || (l.credit || 0) > 0; });
    if (!valid) {
      // شبكة أمان: مفيش كارت فاضي في الشات أبداً
      return el('div', 'msg app', m.status === 'pending' ? 'محتاج أعرف المبلغ كام.' : 'اتلغى.');
    }
    var c = el('div', 'card' + (m.status === 'done' ? ' done' : '') + (m.status === 'canceled' || m.status === 'deleted' ? ' canceled' : ''));
    var headTxt = m.status === 'done' ? ('اتسجل في ' + fmtDate(p.date))
      : (m.status === 'canceled' ? 'قيد ملغي' : (m.status === 'deleted' ? 'قيد محذوف' : 'هسجل:'));
    if (p.invNo) headTxt += ' · فاتورة ' + p.invNo;
    var headEl = el('div', 'head', headTxt);
    if (m.status === 'canceled') headEl.appendChild(el('span', 'tagx', 'اتلغى'));
    c.appendChild(headEl);
    var lines = el('div', 'lines');
    (p.lines || []).forEach(function (l) {
      var row = el('div', 'jl ' + (l.debit ? 'dr' : 'cr'));
      row.appendChild(el('span', 'side', l.debit ? 'مدين' : 'دائن'));
      row.appendChild(el('span', 'name', D.accName(l.role, l.party)));
      row.appendChild(el('span', 'amt', D.money(l.debit || l.credit)));
      lines.appendChild(row);
    });
    c.appendChild(lines);
    if (m.status === 'pending') {
      var prev = previewText(p);
      if (prev) {
        var pw = el('div', 'will');
        pw.appendChild(el('span', 'will-k', 'هيحصل إيه: '));
        pw.appendChild(document.createTextNode(prev));
        c.appendChild(pw);
      }
    }
    if (p.calc) {
      var note = el('div', 'calc');
      note.textContent = 'الصافي ' + D.money(p.calc.net) +
        (p.calc.vat ? ' + ضريبة ' + D.money(p.calc.vat) : '') +
        (p.calc.disc ? ' (بعد خصم ' + D.money(p.calc.disc) + ')' : '') +
        ' = ' + D.money(p.calc.due);
      c.appendChild(note);
    }
    var acts = el('div', 'acts');
    if (m.status === 'pending') {
      var ok = el('button', 'btn primary', 'تمام'); ok.type = 'button';
      ok.onclick = function () { confirmCard(i); };
      var ed = el('button', 'btn', 'تعديل'); ed.type = 'button';
      ed.onclick = function () { openSheet(m.proposal, null, i); };
      var no = el('button', 'btn ghost', 'إلغاء'); no.type = 'button';
      no.onclick = function () { cancelCard(i); };
      acts.appendChild(ok); acts.appendChild(ed); acts.appendChild(no);
    } else if (m.status === 'done' && m.entryId) {
      var ed2 = el('button', 'btn', 'تعديل'); ed2.type = 'button';
      ed2.onclick = function () {
        var e = null;
        S.entries.forEach(function (x) { if (x.id === m.entryId) e = x; });
        if (e) openSheet(null, e, i);
      };
      var pr = el('button', 'btn', 'طباعة'); pr.type = 'button';
      pr.onclick = function () { openPrintEntry(m.entryId); };
      var dl = el('button', 'btn del', 'حذف'); dl.type = 'button';
      dl.onclick = function () { askDelete(m.entryId, i); };
      acts.appendChild(ed2); acts.appendChild(pr); acts.appendChild(dl);
    }
    c.appendChild(acts);
    return c;
  }

  function renderQuestion(m, i) {
    var wrap = el('div', '');
    wrap.style.display = 'contents';
    var b = el('div', 'msg app');
    b.appendChild(document.createTextNode(m.text));
    if (m.sub) { var sb = el('div', 'sub'); sb.textContent = m.sub; b.appendChild(sb); }
    wrap.appendChild(b);
    if (m.options && m.options.length) {
      var box = el('div', 'chips');
      m.options.forEach(function (o) {
        var btn = el('button', 'chip', o.label);
        btn.type = 'button';
        btn.onclick = function () {
          if (o.act === 'del') { removeEntry(m.partial.entryId, m.partial.chatIndex); return; }
          if (o.act === 'restore') { restoreEntry(o.entry, o.index, m); return; }
          if (o.act === 'doimport') { doImport(m); return; }
          if (o.act === 'doclose') { doClose(m); return; }
          if (o.act === 'doclosemonth') { doCloseMonth(m); return; }
          if (o.act === 'doamort') {
            var ar = runAmortization(m.partial.key);
            if (ar.blocked) { closedMsg(monthEnd(ar.key)); return; }
            var at = ar.made.length
              ? ('اتطفّي ' + monthLabel(ar.key) + ' لـ ' + ar.made.length + ' مصروف، بإجمالي ' + D.money(ar.made.reduce(function (n, x) { return n + x.amount; }, 0)) + '.')
              : ('مفيش إطفاء جديد لـ ' + monthLabel(ar.key) + '.');
            m.text = at; m.sub = ''; m.options = [];
            save(); renderLog();
            return;
          }
          if (o.act === 'dodep') {
            var res = runDepreciation(m.partial.key);
            if (res.blocked) { closedMsg(monthEnd(res.key)); return; }
            var txt = res.made.length
              ? ('اتسجل إهلاك ' + monthLabel(res.key) + ' لـ ' + res.made.length + ' أصل، بإجمالي ' + D.money(res.made.reduce(function (n, x) { return n + x.amount; }, 0)) + '.')
              : ('مفيش إهلاك جديد لـ ' + monthLabel(res.key) + '.');
            m.text = txt; m.sub = ''; m.options = [];
            save(); renderLog();
            return;
          }
          if (o.act === 'keep') { m.text = 'تمام، سيبه زي ما هو.'; m.options = []; save(); renderLog(); return; }
          answer(m, o.answer);
        };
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
      m.text = 'المصروف ده إيه؟ اكتبه بكلامك — إيجار، كهربا، مرتبات…';
      S.awaiting = { field: 'account', partial: partial || {} };
    } else if (kind === 'amount') {
      m.text = 'المبلغ كام؟';
      S.awaiting = { field: 'amount', partial: partial };
    } else if (kind === 'party_collect') {
      m.text = 'الفلوس دي من مين؟ اكتب الاسم، أو لو دي مبيعات كاش اختار من تحت.';
      m.options = [{ label: 'دي مبيعات كاش', answer: { kind: 'sale', method: 'cash' } }];
      S.awaiting = { field: 'party', partial: partial };
    } else if (kind === 'add_account') {
      m.text = 'الحساب «' + partial.name + '» لسه مش في الشجرة — أضيفه تحت ' + (TYPE_LABEL[partial.type] || 'المصروفات') + '؟';
      m.options = [{ label: 'تمام، ضيفه', answer: { addAccount: true } },
                   { label: 'لأ', answer: { addAccount: false } }];
    } else if (kind === 'report_which') {
      m.text = 'تقرير إيه؟ اختار من تحت.';
      m.options = [{ label: 'ميزان المراجعة', fill: 'ميزان المراجعة' },
                   { label: 'قائمة الدخل', fill: 'قائمة الدخل' },
                   { label: 'المركز المالي', fill: 'المركز المالي' },
                   { label: 'أرصدة العملاء', fill: 'أرصدة العملاء' },
                   { label: 'أرصدة الموردين', fill: 'أرصدة الموردين' },
                   { label: 'دفتر اليومية', fill: 'دفتر اليومية' },
                   { label: 'تقرير الضريبة', fill: 'تقرير ضريبة القيمة المضافة' }];
    } else if (kind === 'account_ask') {
      m.text = 'لسه محتاج أعرف المبلغ ده اتحرك في إيه. اكتب الحساب بكلامك — إيراد، مشتريات، مرتبات، سلفة…';
      S.awaiting = { field: 'account', partial: partial || {} };
    } else if (kind === 'paid_big') {
      m.text = 'المدفوع أكتر من إجمالي الفاتورة. إجمالي الفاتورة كام؟';
      S.awaiting = { field: 'amount', partial: partial };
    } else if (kind === 'settle_ask') {
      m.text = 'دفعت لمين؟ اكتب الاسم.';
      S.awaiting = { field: 'party', partial: partial };
    } else if (kind === 'party_ask') {
      m.text = 'البيعة دي على حساب مين؟ اكتب الاسم.';
      S.awaiting = { field: 'party', partial: partial };
    } else if (kind === 'party_clean') {
      m.text = 'اسم العميل/المورد إيه بالظبط؟';
      S.awaiting = { field: 'party', partial: partial };
    } else if (kind === 'disc_big') {
      m.text = 'الخصم أكبر من المبلغ، فمش فاضل صافي. المبلغ الصح كام؟';
      S.awaiting = { field: 'amount', partial: partial };
    } else if (kind === 'disc_base') {
      m.text = 'المبلغ ده قبل الخصم ولا بعده؟';
      m.options = [{ label: 'قبل الخصم', answer: { discBase: 'before' } },
                   { label: 'بعد الخصم', answer: { discBase: 'after' } }];
    } else {
      // مفيش رد عام خالص: نسأل عن الجزء الناقص
      if (!partial || partial.amount == null) {
        m.text = 'محتاج أعرف المبلغ كام. اكتب مثلًا: بعت بـ1200 كاش';
        S.awaiting = { field: 'amount', partial: partial || {} };
      } else {
        m.text = 'المبلغ ده اتحرك في إيه؟ اكتب الحساب بكلامك — إيراد، مشتريات، مرتبات، سلفة…';
        S.awaiting = { field: 'account', partial: partial || {} };
      }
    }
    push(m);
  }

  /* ---------- بوابة واحدة: مفيش كارت فاضي أبداً ---------- */
  function sanitize(p) {
    if (!p || !p.lines || !p.lines.length) return null;
    var ok = true, dr = 0, cr = 0;
    var lines = [];
    p.lines.forEach(function (l) {
      var d = Math.round((l.debit || 0) * 100) / 100;
      var c = Math.round((l.credit || 0) * 100) / 100;
      if (!l.role || !D.acc(l.role)) { ok = false; return; }
      if ((d <= 0 && c <= 0) || (d > 0 && c > 0)) { ok = false; return; }
      dr += d; cr += c;
      lines.push({ role: l.role, party: l.party || null, debit: d, credit: c });
    });
    if (!ok || !lines.length || dr <= 0) return null;
    if (Math.abs(dr - cr) > 0.005) return null;
    p.lines = lines;
    return p;
  }

  // المكان الوحيد اللي بيعرض اقتراح. لو مش سليم، بيبقى سؤال محدد.
  // المردود على مين؟ لو الطرف عليه فلوس يبقى مورد (بنرد له)، ولو ليه فلوس يبقى عميل (بيرد لنا)
  function fixReturnSide(p) {
    if (!p || (p.kind !== 'salesReturn' && p.kind !== 'purchReturn') || !p.party) return p;
    var pb = D.partyBalances(S.entries);
    var key = D.norm(p.party);
    var isPay = pb.payables.some(function (x) { return D.norm(x.party) === key; });
    var isRec = pb.receivables.some(function (x) { return D.norm(x.party) === key; });
    var want = null;
    if (isPay && !isRec) want = 'purchReturn';
    else if (isRec && !isPay) want = 'salesReturn';
    if (!want || want === p.kind) return p;
    var q = {};
    for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) q[k] = p[k];
    q.kind = want;
    q.lines = D.plan(q);
    return q;
  }

  function present(p) {
    if (!p) { ask('what', {}); return; }
    p = fixReturnSide(p);
    if (p.missing) { ask(p.missing, p); return; }
    var clean = sanitize(p);
    if (!clean) {
      if (p.disc && p.amount) { ask('disc_big', p); return; }
      if (!p.amount || p.amount <= 0) { ask('amount', p); return; }
      ask('what', p);
      return;
    }
    push({ who: 'app', type: 'card', proposal: clean, status: 'pending' });
  }

  function answer(qmsg, ans) {
    if (!ans) return;
    S.awaiting = null;
    if (qmsg.qkind === 'add_account') {
      var pa = qmsg.partial || {};
      if (ans.addAccount && pa.name) {
        var added = D.addAccount(pa.name, pa.type || 'expense');
        saveCustom();
        if (added) {
          push({ who: 'app', text: 'تمام، ضفت «' + added.name + '» تحت ' + (TYPE_LABEL[added.type] || 'المصروفات') + '.' });
          D.understand(pa.clause || '').then(function (res) {
            (res.items || []).forEach(function (it) {
              if (it.type === 'proposal') present(it.proposal);
              else if (it.type === 'question') ask(it.kind, it.partial);
            });
          });
          return;
        }
      }
      push({ who: 'app', text: 'تمام، هسجله على «مصروفات أخرى» بدل منه.' });
      return;
    }
    present(D.resolveAnswer(qmsg.partial, ans));
  }

  /* ---------- استلام جملة ---------- */
  function submit(text) {
    text = String(text || '').trim();
    if (!text) return;
    push({ who: 'me', text: text });

    var nt = D.norm(text);
    var isCsvAsk = /(csv|سي اس في|اكسل|excel)/i.test(nt);
    if (!S.awaiting && !isCsvAsk && (/(^|\s)(صدر|صدروا|تصدير|اصدر)(\s|$)/.test(nt) ||
        /(احفظ نسخه|نزل نسخه|نسخه احتياطيه|باك اب|نسخه من الكتب|خد نسخه)/.test(nt))) { exportBooks(); return; }
    if (!S.awaiting && /(استورد|استيراد|ارفع نسخه|حمل نسخه|افتح نسخه|رجّع نسخه|رجع نسخه)/.test(nt)) { pickImport(); return; }
    if (!S.awaiting && /تسوي[هة]\s*(ال)?بنك|تسوي[هة]\s*بنكي[هة]/.test(nt)) {
      var stm = D.findAmount(nt);
      if (stm) { push({ who: 'app', type: 'report', report: bankReconCard(stm.value) }); return; }
      askBankRecon(); return;
    }
    if (!S.awaiting && /شيك|شيكات/.test(nt) && !/^(الشيكات|شيكات|كشف الشيكات)$/.test(nt)) {
      var cq = chequeParse(text);
      if (cq && cq.kind) { chequeCard(cq, text); return; }
      if (cq && cq.ask === 'amount') { push({ who: 'app', text: 'الشيك بمبلغ كام؟' }); return; }
      push({ who: 'app', text: 'قوللي الشيك كده: «استلمت شيك 5000 من أحمد» أو «عملت شيك 3000 لمحمد».' });
      return;
    }
    if (!S.awaiting && (/(المخزون)\s+(المستمر|الدوري|الدائم)/.test(nt) || /(شغل|شغّل|خلي|خلى|رجّع|رجع)\s+(المخزون)\s+(مستمر|دوري|دائم)/.test(nt))) {
      switchStockMode(nt); return;
    }
    if (!S.awaiting && (isCsvAsk || /(صدر|تصدير)\s+(كل|الحسابات|اليوميه|ميزان)/.test(nt))) {
      var w = 'all';
      if (!/كل/.test(nt)) {
        if (/دليل الحسابات|الحسابات/.test(nt)) w = 'chart';
        else if (/اليوميه/.test(nt)) w = 'journal';
        else if (/ميزان/.test(nt)) w = 'trial';
      }
      exportCsv(w); return;
    }
    if (!S.awaiting && /(مصروف مقدم|مدفوع مقدما|مقدم)\s/.test(nt) && /(شهر|شهور|سنه|سنين)/.test(nt)) { parsePrepaid(text); return; }
    if (!S.awaiting && /(اطفاء|استهلاك|استنفاد)/.test(nt) && /(الشهر|شهر|مقدم)/.test(nt)) {
      var ak = /(الشهر اللي فات|الشهر السابق|شهر فات)/.test(nt)
        ? monthKey(new Date(new Date().getFullYear(), new Date().getMonth(), 0))
        : monthKey(new Date());
      askAmortize(ak); return;
    }
    if (!S.awaiting && /(^|\s)قيد(\s|$)/.test(nt) && /(مدين|دائن|داين)/.test(nt)) { parseManualEntry(text); return; }
    if (!S.awaiting && /^(?:ده|دا|دي|دى)?\s*اصل$/.test(nt)) { markAsAsset(); return; }
    if (!S.awaiting && /(اهلاك|إهلاك|الاهلاك)/.test(nt) && /(الشهر|شهر|سنه|السنه)/.test(nt)) {
      var dk = /(الشهر اللي فات|الشهر السابق|شهر فات)/.test(nt)
        ? monthKey(new Date(new Date().getFullYear(), new Date().getMonth(), 0))
        : monthKey(new Date());
      askDepreciation(dk); return;
    }
    if (!S.awaiting) {
      var ar = nt.match(/(?:^|\s)(?:اصل|الاصل|اصول)\s+(.{2,40}?)\s+(\d[\d,]{2,})/);
      if (ar && /(عمر|لمده|علي\s*مدي)/.test(nt)) {
        var life = nt.match(/(?:عمره|عمرها|لمده|علي\s*مدي)\s*(\d{1,2})\s*(سنه|سنين|عام|شهر|شهور)/);
        var months = life ? (/(شهر|شهور)/.test(life[2]) ? parseInt(life[1], 10) : parseInt(life[1], 10) * 12) : 60;
        var cost = parseFloat(String(ar[2]).replace(/,/g, ''));
        var nm = String(ar[1]).replace(/\s+(بـ|ب)\s*$/, '').trim();
        if (cost > 0 && nm) {
          var aNew = registerAsset(nm, cost, months, 0, today());
          push({ who: 'app', text: 'سجلت الأصل «' + aNew.name + '» بتكلفة ' + D.money(cost) + '.',
            sub: 'إهلاكه ' + D.money(assetMonthly(aNew)) + ' في الشهر لمدة ' + months + ' شهر. اكتب «اهلاك الشهر» كل شهر وأنا أسجله.' });
          return;
        }
      }
    }
    if (!S.awaiting && /(اقفل|اقفال|قفل)\s*(شهر|الشهر)/.test(nt)) { askCloseMonth(monthFromText(nt)); return; }
    if (!S.awaiting && /(افتح|فتح)\s*(شهر|الشهر)/.test(nt)) { reopenMonth(monthFromText(nt)); return; }
    if (!S.awaiting && /(اقفل|اقفال|قفل)\s*(سنه|السنه|العام)/.test(nt)) {
      var cy = nt.match(/سنه\s*(\d{4})/);
      var yr = cy ? parseInt(cy[1], 10)
        : (/(اللي فاتت|السابقه|الماضيه)/.test(nt) ? new Date().getFullYear() - 1 : new Date().getFullYear());
      askClose(yr); return;
    }
    if (!S.awaiting && /(افتح|فتح)\s*(سنه|السنه|العام)/.test(nt)) {
      var oy = nt.match(/سنه\s*(\d{4})/);
      reopenYear(oy ? parseInt(oy[1], 10)
        : (/(اللي فاتت|السابقه|الماضيه)/.test(nt) ? new Date().getFullYear() - 1 : new Date().getFullYear()));
      return;
    }
    if (!S.awaiting && /(اخر التغييرات|آخر التغييرات|التغييرات|اللي عملته|السجل)/.test(nt)) {
      push({ who: 'app', type: 'report', report: changesCard() });
      return;
    }
    if (!S.awaiting && /(ملف المحاسب|ملف واحد للمحاسب|ملف للمحاسب|تصدير للمحاسب|حزمه المحاسب|حزمة المحاسب|ملف المراجع)/.test(nt)) {
      saveAccountantFile(); return;
    }
    if (!S.awaiting) {
      var det = detectReport(text);
      if (det) {
        var rep = buildReport(det.kind, det.arg, text);
        if (rep.ask) { ask('report_which', {}); return; }
        push({ who: 'app', type: 'report', report: rep });
        return;
      }
    }
    if (S.awaiting && S.awaiting.field === 'bankstmt') {
      var f2 = D.findAmount(D.norm(text));
      S.awaiting = null;
      if (f2) { push({ who: 'app', type: 'report', report: bankReconCard(f2.value) }); }
      else { push({ who: 'app', text: 'محتاج رقم رصيد كشف البنك عشان أقارنه.' }); }
      return;
    }
    if (S.awaiting && S.awaiting.field === 'assetLife') {
      answerAssetLife(text);
      return;
    }
    if (S.awaiting) {
      var a = S.awaiting;
      if (a.field === 'amount') {
        var f = D.findAmount(D.norm(text));
        if (f) {
          S.awaiting = null;
          var p1 = D.resolveAnswer(a.partial, { amount: f.value });
          present(p1);
          return;
        }
        S.awaiting = null;   // مش مبلغ؟ نرجع نفهم الجملة من الأول
      } else if (a.field === 'account') {
        var gRole = D.guessRole(text);
        var gAmt = a.partial && a.partial.amount;
        var gLines = (gRole && gAmt) ? D.entryForRole(gRole, gAmt, (a.partial && a.partial.method) || 'cash') : [];
        if (gLines && gLines.length) {
          S.awaiting = null;
          present({ kind: 'entry', amount: gAmt, method: (a.partial && a.partial.method) || 'cash',
                    lines: gLines, text: text, date: today() });
          return;
        }
        ask('account_ask', a.partial);
        return;
      } else if (a.field === 'party') {
        if (!/\d/.test(text)) {
          S.awaiting = null;
          var p2 = D.resolveAnswer(a.partial, { party: text });
          present(p2);
          return;
        }
        S.awaiting = null;
      }
    }

    // دفع من غير رقم فاتورة وعنده فواتير مفتوحة: نسأل واحدة واحدة
    if (!S.awaiting) {
      var np = D.parseOne(text);
      var pv = (np && np.items && np.items[0] && np.items[0].proposal) || np;
      if (pv && (pv.kind === 'collect' || pv.kind === 'settle') && pv.party && pv.amount && !pv.invNo) {
        var side2 = pv.kind === 'collect' ? 'sale' : 'purchase';
        if (askInvoice(pv.party, side2, pv.amount, text)) return;
      }
    }
    var think = showThinking();
    D.understand(text).then(function (res) {
      hideThinking(think);
      S.lastEngine = res.engine || 'local';
      var shown = 0;
      (res.items || []).forEach(function (it) {
        if (it.type === 'proposal') {
          present(it.proposal);
          shown++;
        }
      });
      (res.items || []).forEach(function (it) {
        if (it.type === 'question') { ask(it.kind, it.partial); shown++; }
      });
      if (!shown) ask('what', {});
    }).catch(function () {
      hideThinking(think);
    });
  }

  /* ---------- «بيفكّر…» ---------- */
  var thinkingNode = null;
  function showThinking() {
    hideThinking(thinkingNode);
    var n = el('div', 'msg app thinking');
    n.appendChild(document.createTextNode('بيفكّر'));
    var dots = el('span', 'dots');
    dots.appendChild(el('i', '')); dots.appendChild(el('i', '')); dots.appendChild(el('i', ''));
    n.appendChild(dots);
    $('log').appendChild(n);
    thinkingNode = n;
    scrollDown();
    return n;
  }
  function hideThinking(n) {
    if (n && n.parentNode) n.parentNode.removeChild(n);
    if (thinkingNode === n) thinkingNode = null;
  }

  /* ============================================================
     التقارير من الشات
     ============================================================ */
  function monthRange(offset) {
    var d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + (offset || 0));
    var from = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-01';
    var e = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    var to = e.getFullYear() + '-' + ('0' + (e.getMonth() + 1)).slice(-2) + '-' + ('0' + e.getDate()).slice(-2);
    return { from: from, to: to, label: 'شهر ' + (d.getMonth() + 1) + '/' + d.getFullYear() };
  }
  function yearRange(y) {
    return { from: y + '-01-01', to: y + '-12-31', label: 'سنة ' + y };
  }
  function monthRangeOf(y, m) {
    var e = new Date(y, m, 0);
    return { from: y + '-' + ('0' + m).slice(-2) + '-01',
      to: e.getFullYear() + '-' + ('0' + (e.getMonth() + 1)).slice(-2) + '-' + ('0' + e.getDate()).slice(-2),
      label: 'شهر ' + m + '/' + y };
  }
  // كلمات من غير و/ل/ب/ال في الأول، عشان «للسنة» تساوي «السنة»
  function stripToks(s) {
    return D.norm(s).split(' ').filter(Boolean).map(function (w) {
      var p = w;
      for (var i = 0; i < 3; i++) {
        if (/^[ولب]/.test(p) && p.length > 2) p = p.slice(1);
        else if (/^ال/.test(p) && p.length > 3) p = p.slice(2);
        else break;
      }
      return p;
    });
  }
  function hasPhrase(t, phrase) {
    var a = ' ' + stripToks(t).join(' ') + ' ';
    var b = ' ' + stripToks(phrase).join(' ') + ' ';
    return a.indexOf(b) >= 0;
  }
  function periodOf(text) {
    var t = D.norm(text);
    var yHit = t.match(/سنه\s*(\d{4})/);
    if (yHit) return yearRange(parseInt(yHit[1], 10));
    var moN = t.match(/(?:^|\s)شهر\s*(\d{1,2})(?:\s*[\/\-]\s*(\d{4}))?/);
    if (moN) {
      var mnNum = parseInt(moN[1], 10);
      if (mnNum >= 1 && mnNum <= 12) return monthRangeOf(moN[2] ? parseInt(moN[2], 10) : new Date().getFullYear(), mnNum);
    }
    var mnName = 0;
    AR_MONTHS.forEach(function (nm, i) { if (!mnName && t.indexOf(nm) >= 0) mnName = i + 1; });
    if (mnName) {
      var yrN = t.match(/(\d{4})/);
      return monthRangeOf(yrN ? parseInt(yrN[1], 10) : new Date().getFullYear(), mnName);
    }
    if (hasPhrase(t, 'السنة اللي فاتت') || hasPhrase(t, 'السنة السابقة') || hasPhrase(t, 'السنة الماضية')
      || hasPhrase(t, 'العام اللي فات') || hasPhrase(t, 'السنة الفاتت') || hasPhrase(t, 'السنة اللي عدت'))
      return yearRange(new Date().getFullYear() - 1);
    if (hasPhrase(t, 'السنة دي') || hasPhrase(t, 'السنة الحالية') || hasPhrase(t, 'العام ده')
      || hasPhrase(t, 'السنة الجديدة') || hasPhrase(t, 'هذه السنة') || hasPhrase(t, 'السنة'))
      return yearRange(new Date().getFullYear());
    if (hasPhrase(t, 'الشهر اللي فات') || hasPhrase(t, 'الشهر السابق') || hasPhrase(t, 'شهر فات')) return monthRange(-1);
    if (hasPhrase(t, 'الشهر ده') || hasPhrase(t, 'الشهر الحالي') || hasPhrase(t, 'اول الشهر')
      || hasPhrase(t, 'هذا الشهر') || hasPhrase(t, 'الشهر')) return monthRange(0);
    if (hasPhrase(t, 'امبارح')) { var y = new Date(); y.setDate(y.getDate() - 1); var iso = y.toISOString().slice(0, 10); return { from: iso, to: iso, label: 'امبارح' }; }
    if (hasPhrase(t, 'النهارده') || hasPhrase(t, 'النهاردة')) { var iso2 = new Date().toISOString().slice(0, 10); return { from: iso2, to: iso2, label: 'النهارده' }; }
    var m = t.match(/من\s*(\d{1,2})\s*(?:ل|الي|إلى|-)\s*(\d{1,2})/);
    if (m) {
      var now = new Date(), mm = ('0' + (now.getMonth() + 1)).slice(-2);
      return { from: now.getFullYear() + '-' + mm + '-' + ('0' + m[1]).slice(-2),
               to: now.getFullYear() + '-' + mm + '-' + ('0' + m[2]).slice(-2),
               label: 'من ' + m[1] + ' لـ ' + m[2] };
    }
    return { from: null, to: null, label: 'كل الفترة' };
  }

  var REPORT_CUES = ['تقرير', 'كشف', 'ميزان', 'ارصده', 'ارصدة', 'اعمار', 'دفتر', 'استاذ', 'قائمه', 'قائمة', 'المركز المالي', 'الميزانيه', 'ضريبه', 'حركه', 'اعرض', 'وريني', 'هات'];
  var ENTRY_CUES = ['دفعت', 'اشتريت', 'شريت', 'بعت', 'بعنا', 'حصلت', 'قبضت', 'استلمت', 'سددت', 'صرفت', 'حطيت', 'اخدت', 'خدت', 'راس مال', 'سلفه', 'قرض', 'فاتوره', 'مرتب', 'جرد', 'خصم', 'سلفة', 'شراء'];
  var PERIOD_TOKENS = ['الشهر', 'شهر', 'الشهرين', 'السنه', 'سنه', 'السنة', 'الاسبوع', 'اسبوع', 'الفتره', 'فتره', 'الفترة', 'النهارده', 'النهاردة', 'دلوقتي', 'ده', 'دا', 'دي', 'الحالي', 'الحاليه', 'الماضي', 'الماضيه', 'كل', 'كله', 'حاجه', 'من', 'لحد', 'الي', 'إلى'];

  function anyIn(t, arr) {
    for (var i = 0; i < arr.length; i++) { if (t.indexOf(D.norm(arr[i])) >= 0) return true; }
    return false;
  }

  function cleanArg(a) {
    var t = D.norm(a || '');
    var out = t.split(' ').filter(function (w) {
      if (!w) return false;
      for (var i = 0; i < PERIOD_TOKENS.length; i++) { if (w === D.norm(PERIOD_TOKENS[i])) return false; }
      return true;
    });
    return out.join(' ').trim();
  }

  function detectReport(text) {
    var t = D.norm(text);
    if (!t) return null;
    var words = t.split(' ').filter(Boolean).length;
    var startsWithAsk = /^(?:تقرير|التقرير|اعرضلي|اعرض|وريني|هات|كشف)\b/.test(t);
    // «فواتير» كلمة تقرير هنا، مع إن «فاتورة» من كلمات القيود
    if (/(^|\s)(اصول|الاصول|اصل ثابت|الاصول الثابته)(\s|$)/.test(t)) return { kind: 'assets', arg: null };
    if (/(^|\s)(المخزون|مخزون|الموجود في المخزن|الجرد)(\s|$)/.test(t)) return { kind: 'stock', arg: null };
    if (/سجل التدقيق|سجل التغييرات|التدقيق/.test(t)) return { kind: 'audit', arg: null };
    if (/الشهور المقفوله|الشهور المقفلة|الفترات المقفوله|الفترات المقفلة|الاقفالات|اقفالات|اقفال الشهور/.test(t)) return { kind: 'closed', arg: null };
    if (/المصروفات المقدمه|المصروفات المقدمة|مصروفات مقدمه|مصروفات مقدمة/.test(t)) return { kind: 'prepaids', arg: null };
    if (/التدفقات النقديه|التدفقات النقدية|الكاش فلو|تدفق نقدي|حركه النقديه|حركة النقدية/.test(t)) return { kind: 'cashflow', arg: null };
    if (/^(الشيكات|شيكات|كشف الشيكات)$/.test(t)) return { kind: 'cheques', arg: null };
    if (/تسوي[هة]\s*(ال)?بنك|تسوي[هة]\s*بنكي[هة]/.test(t)) return { kind: 'bankrecon', arg: null };
    var invQ = t.match(/(?:^|\s)فواتير\s+(.+)/);
    if (invQ) return { kind: 'invoices', arg: cleanArg(invQ[1]) };
    if (/(^|\s)فواتير(\s|$)|الفواتير/.test(t)) return { kind: 'invoices', arg: null };
    // «سنة 2025» مش مبلغ، فمنخليهوش يوقف طلب التقرير
    var amtText = t.replace(/(?:سنه|عام)\s*\d{4}/g, ' ');
    // جملة فيها مبلغ = قيد، مش طلب تقرير (إلا لو بدأت بـ«تقرير/كشف/اعرض»)
    if (!startsWithAsk && D.findAmount(amtText)) return null;
    // جملة فيها فعل قيد مش طلب تقرير
    if (!startsWithAsk && anyIn(t, ENTRY_CUES)) return null;
    var hasCue = startsWithAsk || anyIn(t, REPORT_CUES);
    if (!hasCue && words > 7) return null;

    if (/^(?:تقرير|التقرير|اعرضلي تقرير|اعرض تقرير|تقرير ايه)\s*$/.test(t)) return { kind: 'ask', arg: null };
    var m = t.match(/كشف حساب\s+(.+)/) || t.match(/كشف\s+(.+)/);
    if (m) return { kind: 'statement', arg: cleanArg(m[1]) };
    m = t.match(/(?:استاذ)\s+(.+)/);
    if (m) return { kind: 'ledger', arg: cleanArg(m[1]) };

    if (/(اعمار|أعمار)/.test(t) && /(تفصيل|بالتفصيل|لكل طرف|تفصيلي|بالفاتورة|فاتوره بفاتوره)/.test(t)) return { kind: 'aging_detail', arg: /مورد/.test(t) ? 'payable' : 'receivable' };
    if (anyIn(t, ['اعمار'])) return { kind: 'aging_cust', arg: null };
    if (anyIn(t, ['ارصدة الموردين', 'ارصده موردين', 'ارصدة موردين', 'مين ليه فلوس', 'الموردين اللي ليهم'])) return { kind: 'bal_supp', arg: null };
    if (anyIn(t, ['ارصدة العملاء', 'ارصده عملاء', 'ارصدة عملاء', 'مين عليه فلوس', 'العملاء اللي عليهم'])) return { kind: 'bal_cust', arg: null };
    if (anyIn(t, ['ميزان'])) return { kind: 'trial', arg: null };
    if (anyIn(t, ['دفتر اليوميه', 'دفتر اليومية', 'اليوميه', 'القيود'])) return { kind: 'journal', arg: null };
    if (anyIn(t, ['قائمة الدخل', 'قايمة الدخل', 'الارباح', 'صافي الربح'])) return { kind: 'income', arg: null };
    if (anyIn(t, ['المركز المالي', 'الميزانية العمومية', 'الميزانيه'])) return { kind: 'balance', arg: null };
    if (anyIn(t, ['ضريبة القيمة المضافة', 'ضريبه القيمه', 'تقرير الضريبة', 'الضريبة', 'ضريبه', 'اقرار الضريبه', 'الاقرار الضريبي', 'اقرار ضريبي'])) return { kind: 'vat', arg: null };
    if (anyIn(t, ['حركة الخزنة', 'حركه الخزنه', 'حركة الكاش', 'حركه الكاش', 'الخزنة', 'الخزنه'])) return { kind: 'cash', arg: null };
    if (anyIn(t, ['حركة البنك', 'حركه البنك'])) return { kind: 'bank', arg: null };
    if (anyIn(t, ['مصروفات'])) return { kind: 'expenses', arg: null };

    if (anyIn(t, ['تقرير المبيعات', 'مبيعات الشهر', 'مبيعات الفتره', 'مبيعات الفترة', 'مبيعات النهارده', 'مبيعات النهاردة'])) return { kind: 'sales', arg: null };
    return null;
  }

  function money2(n) { return D.money(n); }

  // البيان في التقارير: جملة صاحب الدفتر، مقصوصة على طول مقروء
  function memo2(x) {
    var t = String(x || '').replace(/\s+/g, ' ').trim();
    if (t.length > 60) t = t.slice(0, 58).trim() + '…';
    return t;
  }

  function roleName(role) {
    var n = role || '';
    (D.ACCOUNTS || []).forEach(function (a) { if (a.role === role) n = a.name; });
    return n;
  }

  function buildReport(kind, arg, text) {
    var per = periodOf(text);
    var E = S.entries, from = per.from, to = per.to;
    // قيد الإقفال مش حركة حقيقية، فمش بيظهر في قائمة الدخل ولا المصروفات ولا المبيعات
    if (kind === 'income' || kind === 'expenses' || kind === 'sales') {
      E = S.entries.filter(function (x) { return !x.closing; });
    }
    if (kind === 'statement') {
      var r = D.statement(E, arg, from, to);
      if (!r.rows.length) return { title: 'كشف حساب «' + arg + '»', period: per.label, cols: [], rows: [],
        note: 'مفيش حركة للطرف ده في الفترة دي.' };
      return { title: 'كشف حساب «' + arg + '»', period: per.label, cols: ['التاريخ', 'البيان', 'مدين', 'دائن', 'الرصيد'],
        rows: r.rows.map(function (x) { return [fmtDate(x.date), memo2(x.memo), money2(x.debit), money2(x.credit), money2(Math.abs(x.balance))]; }),
        totals: ['الإجمالي', '', money2(r.rows.reduce(function (a, x) { return a + x.debit; }, 0)), money2(r.rows.reduce(function (a, x) { return a + x.credit; }, 0)), money2(Math.abs(r.closing))],
        note: r.closing >= 0 ? ('مطلوب منه ' + money2(r.closing)) : ('مستحق له ' + money2(-r.closing)) };
    }
    if (kind === 'aging_detail') {
      var ad = D.agingItems(E, arg === 'payable' ? 'payable' : 'receivable', null);
      if (!ad.parties.length) return { title: ad.title, period: 'لحد النهارده', cols: [], rows: [],
        note: 'مفيش أرصدة مفتوحة على الأطراف.' };
      var arows = [];
      ad.parties.forEach(function (p) {
        p.items.slice().sort(function (x, y) { return x.date < y.date ? -1 : 1; }).forEach(function (it) {
          var m = memo2(it.memo);
          var noTxt = (it.no && m.indexOf(String(it.no)) < 0) ? ('فاتورة ' + it.no + ' · ') : '';
          arows.push([p.party, fmtDate(it.date) + ' · ' + noTxt + m + ' · ' + it.days + ' يوم', money2(it.amount)]);
        });
        arows.push([p.party, 'إجمالي ' + p.party + ' · ' + p.items.length + ' حركة', money2(p.total)]);
      });
      return { title: ad.title, period: 'لحد النهارده', cols: ['الطرف', 'الحركة', 'المتبقي'],
        rows: arows, totals: ['الإجمالي', '', money2(ad.total)],
        note: 'كل فاتورة لوحدها، والدفعات بتتخصم من أقدم فاتورة الأول.' };
    }
    if (kind === 'closed') {
      var rows = [];
      S.closedYears.slice().sort().forEach(function (y) { rows.push(['سنة ' + y, 'السنة كلها', '']); });
      S.closedMonths.slice().sort().forEach(function (k) {
        var n = S.entries.filter(function (x) { return monthKeyOf(x.date) === k; }).length;
        rows.push([monthLabel(k), 'شهر', n + ' قيد']);
      });
      if (!rows.length) return { title: 'الشهور المقفولة', period: 'لحد النهارده', cols: [], rows: [],
        note: 'مفيش شهر ولا سنة مقفولة. كل الفترات مفتوحة.' };
      return { title: 'الشهور المقفولة', period: 'لحد النهارده', cols: ['الفترة', 'نوع الإقفال', 'الحركة'], rows: rows };
    }
    if (kind === 'aging_cust' || kind === 'aging_supp') {
      var ag = D.aging(E, kind === 'aging_supp' ? 'payable' : 'receivable');
      return { title: ag.title, period: 'لحد النهارده', cols: ['الطرف', '0-30', '31-60', '61-90', '+90', 'الإجمالي'],
        rows: ag.rows.map(function (x) { return [x.party, money2(x.b0), money2(x.b31), money2(x.b61), money2(x.b90), money2(x.total)]; }),
        totals: ['الإجمالي', '', '', '', '', money2(ag.rows.reduce(function (a, x) { return a + x.total; }, 0))] };
    }
    if (kind === 'bal_cust' || kind === 'bal_supp') {
      var pb = D.partyBalances(E);
      var list = kind === 'bal_supp' ? pb.payables : pb.receivables;
      return { title: kind === 'bal_supp' ? 'أرصدة الموردين' : 'أرصدة العملاء', period: 'لحد النهارده', cols: ['الطرف', 'الرصيد'],
        rows: list.map(function (x) { return [x.party, money2(x.amount)]; }),
        totals: ['الإجمالي', money2(list.reduce(function (a, x) { return a + x.amount; }, 0))] };
    }
    if (kind === 'trial') {
      var tb = D.trialBalance(E);
      return { title: 'ميزان المراجعة', period: per.label, cols: ['الحساب', 'مدين', 'دائن'],
        rows: tb.rows.map(function (x) { return [x.name, x.debit ? money2(x.debit) : '', x.credit ? money2(x.credit) : '']; }),
        totals: ['الإجمالي', money2(tb.totalDr), money2(tb.totalCr)],
        note: tb.balanced ? 'الميزان متوازن' : 'فرق ' + money2(tb.diff) };
    }
    if (kind === 'journal') {
      var j = D.journal(E, from, to);
      var rows = [];
      j.rows.forEach(function (e) {
        e.lines.forEach(function (l, i) {
          rows.push([i === 0 ? fmtDate(e.date) : '', i === 0 ? (memo2(e.memo) || 'قيد') : '',
            l.name || roleName(l.role),
            l.debit ? money2(l.debit) : '', l.credit ? money2(l.credit) : '']);
        });
      });
      return { title: 'دفتر اليومية', period: per.label, cols: ['التاريخ', 'البيان', 'الحساب', 'مدين', 'دائن'], rows: rows, count: j.count,
        note: j.count + ' قيد' };
    }
    if (kind === 'ledger') {
      var role = null;
      D.ACCOUNTS.forEach(function (a) { if (!role && D.norm(a.name) === D.norm(arg)) role = a.role; });
      if (!role) D.ACCOUNTS.forEach(function (a) { if (!role && D.norm(a.name).indexOf(D.norm(arg)) === 0) role = a.role; });
      if (!role) return { ask: 'أستاذ أنهي حساب؟ اكتب اسم الحساب زي ما هو في الشجرة.' };
      var lg = D.ledger(E, role, from, to);
      return { title: lg.title, period: per.label, cols: ['التاريخ', 'البيان', 'مدين', 'دائن', 'الرصيد'],
        rows: lg.rows.map(function (x) { return [fmtDate(x.date), memo2(x.memo), x.debit ? money2(x.debit) : '', x.credit ? money2(x.credit) : '', money2(x.balance)]; }),
        totals: ['الرصيد', '', '', '', money2(lg.closing)] };
    }
    if (kind === 'income') {
      var is = D.incomeStatement(D.filtered(E, from, to));
      var rows2 = [];
      is.revenue.forEach(function (x) { rows2.push([x.name, money2(x.amount)]); });
      is.expenses.forEach(function (x) { rows2.push([x.name, '(' + money2(x.amount) + ')']); });
      return { title: 'قائمة الدخل', period: per.label, cols: ['البند', 'المبلغ'], rows: rows2,
        totals: [is.net >= 0 ? 'صافي الربح' : 'صافي الخسارة', money2(Math.abs(is.net))],
        neg: is.net < 0 };
    }
    if (kind === 'balance') {
      var bs = D.balanceSheet(E);
      var rows3 = [];
      bs.assets.forEach(function (x) { rows3.push(['أصول: ' + x.name, money2(x.amount)]); });
      bs.liabilities.forEach(function (x) { rows3.push(['التزامات: ' + x.name, money2(x.amount)]); });
      bs.equity.forEach(function (x) { rows3.push(['حقوق ملكية: ' + x.name, money2(x.amount)]); });
      return { title: 'المركز المالي', period: 'لحد النهارده', cols: ['البند', 'المبلغ'], rows: rows3,
        totals: ['الأصول / (الالتزامات + الحقوق)', money2(bs.totalAssets) + ' / ' + money2(bs.totalLiabsEquity)] };
    }
    if (kind === 'assets') {
      return assetsCard();
    }
    if (kind === 'stock') {
      return itemsCard();
    }
    if (kind === 'audit') {
      return auditCard();
    }
    if (kind === 'prepaids') {
      return prepaidCard();
    }
    if (kind === 'cheques') {
      return chequeReport();
    }
    if (kind === 'bankrecon') {
      return { title: 'التسوية البنكية', period: 'لحد النهارده', cols: ['البند', 'المبلغ'], rows: [],
        note: 'اكتب رصيد كشف البنك: «تسوية البنك 45000».' };
    }
    if (kind === 'cashflow') {
      var cf = cashFlow(from, to);
      return { title: 'التدفقات النقدية', period: per.label,
        cols: ['البند', 'داخل', 'خارج', 'الصافي'], rows: cf.rows,
        totals: ['صافي التغير في النقدية', D.money(cf.net)],
        note: 'تشغيل ' + cfMoney(cf.netOp) + ' · استثمار ' + cfMoney(cf.netInv) + ' · تمويل ' + cfMoney(cf.netFin) +
          ' · النقدية أول الفترة ' + D.money(cf.opening) + ' وآخرها ' + D.money(cf.closing) + '.' };
    }
    if (kind === 'invoices') {
      var inv = arg ? D.invoices(E, arg, null) : D.invoices(E, null, null);
      var open = inv.filter(function (x) { return x.due > 0.004; });
      var rowsI = inv.map(function (x) {
        return ['فاتورة ' + x.no + ' · ' + (x.party || ''), fmtDate(x.date), money2(x.total), money2(x.paid), money2(x.due)];
      });
      return { title: arg ? ('فواتير ' + arg) : 'الفواتير المفتوحة', period: 'لحد النهارده',
        cols: ['الفاتورة', 'التاريخ', 'الإجمالي', 'المدفوع', 'الباقي'], rows: rowsI,
        totals: ['الباقي على الكل', money2(open.reduce(function (a, x) { return a + x.due; }, 0))],
        note: rowsI.length ? '' : 'مفيش فواتير مسجلة لسه.' };
    }
    if (kind === 'vat') {
      var v = D.vatReturn(E, from, to);
      var vatRows = [
        ['المبيعات الخاضعة للضريبة', money2(v.salesBase)],
        ['ضريبة المبيعات (مخرجات)', money2(v.outVat)],
        ['المشتريات والمصروفات الخاضعة', money2(v.purchBase)],
        ['ضريبة المشتريات (مدخلات)', v.inVat ? ('(' + money2(v.inVat) + ')') : money2(0)]
      ];
      var oneMonth = per.from && per.to && per.from.slice(0, 7) === per.to.slice(0, 7);
      var closedNow = oneMonth && monthClosed(per.from);
      return { title: 'إقرار ضريبة القيمة المضافة', period: per.label, cols: ['البند', 'المبلغ'], rows: vatRows,
        totals: [v.net >= 0 ? 'الصافي المستحق للمصلحة' : 'رصيد ضريبة ليك يترحّل', money2(Math.abs(v.net))],
        note: (closedNow ? 'الشهر ده مقفول. ' : '')
          + (v.salesInvoices + v.purchaseEntries
            ? (v.salesInvoices + ' فاتورة بيع و' + v.purchaseEntries + ' فاتورة شراء في الفترة، والضريبة محسوبة من القيود نفسها.')
            : 'مفيش فواتير بضريبة في الفترة دي.') };
    }
    if (kind === 'expenses') {
      var rows4 = D.byAccountTotals(E, from, to, 'expense').map(function (x) { return [x.name, money2(x.amount)]; });
      return { title: 'المصروفات', period: per.label, cols: ['البند', 'المبلغ'], rows: rows4,
        totals: ['الإجمالي', money2(D.byAccountTotals(E, from, to, 'expense').reduce(function (a, x) { return a + x.amount; }, 0))] };
    }
    if (kind === 'sales') {
      var rows5 = D.byAccountTotals(E, from, to, 'revenue').map(function (x) { return [x.name, money2(Math.abs(x.amount))]; });
      return { title: 'المبيعات', period: per.label, cols: ['البند', 'المبلغ'], rows: rows5,
        totals: ['الإجمالي', money2(Math.abs(D.byAccountTotals(E, from, to, 'revenue').reduce(function (a, x) { return a + x.amount; }, 0)))] };
    }
    if (kind === 'cash' || kind === 'bank') {
      var mv = D.movement(E, kind === 'cash' ? 'cash' : 'bank', from, to);
      return { title: kind === 'cash' ? 'حركة الخزنة' : 'حركة البنك', period: per.label, cols: ['البند', 'المبلغ'],
        rows: [['داخل', money2(mv.inn)], ['خارج', '(' + money2(mv.out) + ')']],
        totals: ['الصافي', money2(mv.net)] };
    }
    return { ask: 'تقرير إيه؟ اختار من تحت.' };
  }

  function reportCard(rep) {
    var c = el('div', 'card report');
    var head = el('div', 'head');
    head.appendChild(document.createTextNode(rep.title));
    c.appendChild(head);
    var sub = el('div', 'rep-period', rep.period || '');
    c.appendChild(sub);
    if (!rep.rows || !rep.rows.length) {
      c.appendChild(el('div', 'rep-more', rep.note || 'مفيش حركة في الفترة دي.'));
      return c;
    }
    var max = 20, shown = rep.rows.slice(0, max);
    // عمود رقمي = كل خلاياه أرقام؛ غير كده نص بيلف
    var isNum = rep.cols.map(function (_, ci) {
      var any = false;
      rep.rows.forEach(function (r) {
        var v = String(r[ci] == null ? '' : r[ci]).trim();
        if (!v) return;
        if (/^[(\-]?[\d,]+(\.\d+)?\)?$/.test(v)) any = true;
        else any = false;
      });
      return any;
    });
    var wrap = el('div', 'rep-wrap');
    var table = el('table', 'rep');
    table.setAttribute('dir', 'rtl');   // أول عمود على اليمين دايماً، مهما كان الستايل
    var thead = el('thead');
    var trh = el('tr');
    rep.cols.forEach(function (cname, ci) { trh.appendChild(el('th', isNum[ci] ? 'num' : 'txt', cname)); });
    thead.appendChild(trh); table.appendChild(thead);
    var tbody = el('tbody');
    shown.forEach(function (r) {
      var tr = el('tr');
      r.forEach(function (cell, i) { tr.appendChild(el('td', isNum[i] ? 'num' : 'txt', cell)); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    if (rep.totals) {
      var tfoot = el('tfoot', rep.neg ? 'neg' : (rep.pos ? 'pos' : ''));
      var trf = el('tr');
      if (rep.totals.length === 2 && rep.cols.length > 2) {
        var lbl = el('td', 'txt', rep.totals[0]);
        lbl.setAttribute('colspan', String(rep.cols.length - 1));
        trf.appendChild(lbl);
        trf.appendChild(el('td', 'num', rep.totals[1]));
      } else {
        rep.totals.forEach(function (cell, i) { trf.appendChild(el('td', isNum[i] ? 'num' : 'txt', cell)); });
      }
      tfoot.appendChild(trf); table.appendChild(tfoot);
    }
    wrap.appendChild(table);
    c.appendChild(wrap);
    if (rep.rows.length > max) c.appendChild(el('div', 'rep-more', 'والباقي ' + (rep.rows.length - max) + ' صف'));
    if (rep.note) c.appendChild(el('div', 'calc', rep.note));
    var racts = el('div', 'acts');
    var rp = el('button', 'btn', 'طباعة'); rp.type = 'button';
    rp.onclick = function () { openPrintReport(rep); };
    racts.appendChild(rp);
    c.appendChild(racts);
    return c;
  }

  /* ---------- تأكيد / إلغاء ---------- */
  function yearClosed(dateStr) {
    var y = String(dateStr || '').slice(0, 4);
    return S.closedYears.some(function (x) { return String(x) === y; });
  }
  function monthKeyOf(dateStr) { return String(dateStr || '').slice(0, 7); }
  function cleanMonths(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (x) {
      var k = String(x || '');
      if (/^\d{4}-(0[1-9]|1[0-2])$/.test(k) && out.indexOf(k) < 0) out.push(k);
    });
    return out.sort();
  }
  function monthClosed(dateStr) {
    var k = monthKeyOf(dateStr);
    return S.closedMonths.some(function (x) { return String(x) === k; });
  }
  // مقفول = سنة مقفولة أو شهر مقفول
  function dateClosed(dateStr) { return yearClosed(dateStr) || monthClosed(dateStr); }
  function closedMsg(dateStr) {
    if (monthClosed(dateStr)) {
      var k = monthKeyOf(dateStr);
      push({ who: 'app', text: monthLabel(k) + ' مقفول، مش هسجل فيه قيد جديد.',
        sub: 'لو عايز تسجل فيه، اكتب «افتح ' + monthLabel(k) + '» الأول.' });
      return;
    }
    push({ who: 'app', text: 'سنة ' + String(dateStr).slice(0, 4) + ' مقفولة، مش هسجل فيها قيد جديد.',
      sub: 'لو عايز تسجل فيها، اكتب «افتح سنة ' + String(dateStr).slice(0, 4) + '» الأول.' });
  }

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
    var REV = { stock: 1, return: 1, closing: 1, opening: 1, discount: 1, adjust: 1 };
    // المخزون المستمر: المشتريات على المخزون، والبيعة بتطلّع تكلفة مبيعات
    if (stockMode() === 'perpetual' && (p.kind === 'purchase' || p.kind === 'purchReturn')) {
      p.lines.forEach(function (l) {
        if (l.role === 'purchases') l.role = 'inventory';
        if (l.role === 'purch_return') l.role = 'inventory';
      });
    }
    if (stockMode() === 'perpetual' && (p.kind === 'sale' || p.kind === 'salesReturn')) {
      var q0 = qtyOf(p.text || '');
      if (q0) {
        var cogs0 = itemCostFor(q0.name, q0.qty);
        if (cogs0 > 0) {
          p.lines.push({ role: 'cogs', party: null, debit: cogs0, credit: 0 });
          p.lines.push({ role: 'inventory', party: null, debit: 0, credit: cogs0 });
        }
      }
    }
    var check = D.validateEntry(p.lines, { reversing: !!REV[p.kind] });
    if (!check.ok) {
      push({ who: 'app', text: 'خليني أظبط القيد ده الأول، محتاج أعرف أكتر.' });
      ask('what', p);
      return;
    }
    if (dateClosed(p.date || today())) { closedMsg(p.date || today()); return; }
    var e = D.makeEntry(p.lines, p.text || '', p.date || today(), { kind: p.kind, raw: p.text });
    attachInvoice(e, p);
    if (p.kind === 'prepaid' && p.prepaid) { var pr0 = registerPrepaid(p); if (pr0) note += ' وهطفّيه ' + D.money(prepaidMonthly(pr0)) + ' في الشهر على ' + pr0.months + ' شهر.'; }
    var stockItem = trackStock(p.text || '', p.kind, p.amount || 0);
    S.entries.push(e);
    var payRes = applyInvoicePayment(e, p);
    logChange('add', e);
    m.status = 'done'; m.entryId = e.id;
    save(); renderLog();
    var changes = D.changesText(before, S.entries);
    var extra = '';
    if (payRes) extra = ' اتخصم ' + D.money(payRes.took) + ' من فاتورة ' + payRes.no + '، والباقي عليها ' + D.money(payRes.due) + '.';
    if (stockItem) extra += ' المخزن بقى فيه ' + stockItem.qty + ' ' + stockItem.name + '.';
    push({ who: 'app', text: 'تمام، اتسجل في ' + fmtDate(e.date) + '.' + note + extra, sub: changes || '' });
    if (p.kind === 'purchase' && p.asset) {
      var nm2 = assetNameOf(p.text || '') || 'الأصل';
      var a0 = registerAsset(nm2, entryTotal(e), 0, 0, e.date);
      S.awaiting = { field: 'assetLife', partial: { assetId: a0.id, name: nm2 } };
      push({ who: 'app', text: nm2 + ' عمرها كام سنة؟' });
    }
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
    if (dateClosed(date)) { closedMsg(date); closeSheet(); return; }
    var ed = S.editing;
    if (ed && ed.entry) {
      var before = S.entries.slice();
      var idx = S.entries.findIndex(function (x) { return x.id === ed.entry.id; });
      var neu = D.makeEntry(lines, ed.entry.memo, date, { kind: ed.entry.kind, id: ed.entry.id, raw: ed.entry.raw, ts: ed.entry.ts });
      if (idx >= 0) S.entries[idx] = neu;
      logChange('edit', neu);
      S.chat.forEach(function (msg) {
        if (msg.type === 'card' && msg.entryId === neu.id && msg.proposal) {
          msg.proposal.lines = neu.lines;
          msg.proposal.date = neu.date;
        }
      });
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
    row(p2.rows, 'إجمالي تكلفة البضاعة والمصروفات', money(is.totalExpenses), 'sub');
    row(p2.rows, is.net >= 0 ? 'صافي الربح' : 'صافي الخسارة', money(Math.abs(is.net)), 'total big ' + (is.net >= 0 ? 'pos' : 'neg'));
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

  function deleteEntry(id) { removeEntry(id, null); }

  /* ---------- التابات ---------- */
  function setTab(which) {
    var chat = which === 'chat';
    $('view-chat').classList.toggle('hidden', !chat);
    $('view-nums').classList.toggle('hidden', which !== 'nums');
    $('view-acc').classList.toggle('hidden', which !== 'acc');
    $('tab-chat').classList.toggle('on', chat);
    $('tab-nums').classList.toggle('on', which === 'nums');
    $('tab-acc').classList.toggle('on', which === 'acc');
    $('tab-chat').setAttribute('aria-selected', chat ? 'true' : 'false');
    $('tab-nums').setAttribute('aria-selected', which === 'nums' ? 'true' : 'false');
    $('tab-acc').setAttribute('aria-selected', which === 'acc' ? 'true' : 'false');
    if (which === 'nums') renderNums();
    if (which === 'acc') renderAccs();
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
  var MODEL_TIMEOUT = 8000;
  var modelOff = false;          // السيرفر مش موجود (404/501) → نبطّل نحاول في الجلسة دي
  var modelCool = 0;             // فشل مؤقت → نستنى شوية قبل ما نحاول تاني
  var modelFails = 0;            // فشل متتالي

  function modelEnabled() {
    var q = '';
    try { q = new URLSearchParams(location.search).get('model') || ''; } catch (e) {}
    if (q === '0') { try { localStorage.setItem(MODEL_KEY, '0'); } catch (e) {} return false; }
    if (q === '1') { try { localStorage.setItem(MODEL_KEY, '1'); } catch (e) {} return true; }
    try { if (localStorage.getItem(MODEL_KEY) === '0') return false; } catch (e) {}
    return true;
  }

  // أسماء بديلة للحسابات: الموديل بيعرف «مبيعات» مش «إيرادات»، وكلهم بيرجعوا لنفس الحساب عندنا
  var ALIASES = {
    'مبيعات': ['إيرادات', 'بيع', 'إيراد', 'دخل'],
    'خصم مبيعات': ['خصم مسموح', 'خصم مسموح به', 'خصم للعميل', 'خصومات'],
    'مشتريات بضاعة': ['مشتريات', 'شراء بضاعة', 'بضاعة مشتراة'],
    'موردين': ['دائنون', 'مورد'],
    'عملاء': ['مدينون', 'عميل'],
    'أصول (معدات)': ['معدات', 'أصول ثابتة', 'أجهزة'],
    'مرتبات': ['رواتب', 'أجور', 'أجور عمال'],
    'كهرباء ومياه': ['كهرباء', 'مياه'],
    'نقل وشحن': ['نقل', 'شحن', 'توصيل'],
    'صيانة وإصلاحات': ['صيانة', 'إصلاحات'],
    'فوائد وبنك': ['فوائد', 'عمولات بنك'],
    'ضرايب ورسوم': ['ضرائب', 'رسوم'],
    'مصاريف متنوعة': ['متنوعة', 'مصاريف'],
    'مسحوبات': ['سحب شخصي', 'مسحوبات المالك'],
    'رأس المال': ['راس المال']
  };

  function accountsPayload(text) {
    var list = D.ACCOUNTS.map(function (a) { return { name: a.name }; });
    D.ACCOUNTS.forEach(function (a) {
      (ALIASES[a.name] || []).forEach(function (al) { list.push({ name: al }); });
    });
    var pb = D.partyBalances(S.entries);
    pb.receivables.forEach(function (x) { list.push({ name: 'عملاء · ' + x.party }); });
    pb.payables.forEach(function (x) { list.push({ name: 'موردين · ' + x.party }); });
    // لو الجملة فيها اسم حد، نسمح للحساب باسمه عشان يقدر يقول «دائن أحمد»
    var party = null;
    try { party = D.extractParty(D.norm(text || ''), String(text || '')); } catch (e) { party = null; }
    if (party) {
      list.push({ name: 'موردين · ' + party });
      list.push({ name: 'عملاء · ' + party });
    }
    var seen = {};
    return list.filter(function (x) {
      if (seen[x.name]) return false;
      seen[x.name] = 1;
      return true;
    });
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
    if (!found) {
      // اسم بديل (مبيعات/رواتب/مشتريات...) → الحساب الأصلي
      for (var n in ALIASES) {
        if (!Object.prototype.hasOwnProperty.call(ALIASES, n)) continue;
        if (D.norm(n) === D.norm(base) || ALIASES[n].some(function (x) { return D.norm(x) === D.norm(base); })) {
          for (var j = 0; j < D.ACCOUNTS.length; j++) if (D.norm(D.ACCOUNTS[j].name) === D.norm(n)) { found = D.ACCOUNTS[j]; break; }
          break;
        }
      }
    }
    if (!found) return null;
    party = D.cleanParty(party) || null;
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
      partial_pay: p.partial_pay || p.partialPay || null,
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
        // بنقبل الشكلين: {debit, credit} و {side, amount}
        var amt = num(l.amount);
        var side = String(l.side || '').toLowerCase();
        if (side === 'debit' || side === 'dr') { base.debit = amt || num(l.debit); base.credit = 0; }
        else if (side === 'credit' || side === 'cr') { base.credit = amt || num(l.credit); base.debit = 0; }
        else { base.debit = num(l.debit); base.credit = num(l.credit); }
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
      if (it && it.type === 'question' && it.kind !== 'add_account' && (!it.partial || !it.partial.kind)) {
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

  var QKINDS = { method: 1, category: 1, amount: 1, party_collect: 1, what: 1 };

  function refine(p, clause) {
    // رقم جاي بعد «شهر/يوم/سنة» مش مبلغ — الموديل بيغلط فيه، والمحلي بيفهمها صح
    if (p.amount && D.isPeriodNumber(clause || '', p.amount)) { p.reject = true; return p; }
    // قاعدة ثابتة: طرف مسمّى ومن غير «كاش/بنك» = على الحساب
    if (!p.text) p.text = String(clause || '').trim();   // الوصف في التقارير = جملة صاحب الدفتر
    var t = D.norm(clause || '');
    if (p.party) {
      var cleaned = D.cleanParty(p.party);
      if (!cleaned) { p.missing = 'party_clean'; p.lines = []; return p; }
      p.party = cleaned;
      (p.lines || []).forEach(function (l) { if (l.party) l.party = D.cleanParty(l.party) || cleaned; });
    }
    var cashWords = /(كاش|نقدي|نقدا|في ايدي|من الدرج|فيزا|تحويل|بنك|انستاباي|محفظه)/;
    if ((p.kind === 'sale' || p.kind === 'purchase') && p.party && !p.method && !cashWords.test(t)) p.method = 'credit';
    // خصم/ضريبة: نحسبهم إحنا من الجملة ونبني القيد تاني
    var disc = D.findDiscount(t);
    var vat = D.findVat(t);
    // مفيش ذكر للضريبة في الجملة = مفيش ضريبة، حتى لو الموديل حطها
    if (!/ضريب/.test(t) && (p.lines || []).some(function (l) { return l.role === 'vat'; })) {
      p.vatRate = 0;
      p.lines = D.plan(p);
    }
    if (disc || vat != null) {
      if (disc) p.disc = disc;
      if (vat != null) p.vatRate = vat;
      if (disc && disc.pct && !/(قبل الخصم|بعد الخصم|قبل|بعد|صافي)/.test(t)) {
        p.missing = 'disc_base';
        p.lines = [];
        return p;
      }
      p.lines = D.plan(p);
    } else if ((p.kind === 'sale' || p.kind === 'purchase') && p.method === 'credit') {
      // لو السطور لسه على الكاش/البنك والصح إنها آجلة، نعيد بناءها؛ غير كده نسيب سطور الموديل زي ما هي
      var usesCash = (p.lines || []).some(function (l) { return l.role === 'cash' || l.role === 'bank'; });
      if (usesCash) p.lines = D.plan(p);
    }
    return p;
  }

  function askModel(clause) {
    var ctrl = null, timer = null;
    try { ctrl = new AbortController(); } catch (e) { ctrl = null; }
    var opts = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: clause, accounts: accountsPayload(clause), today: today() })
    };
    if (ctrl) { opts.signal = ctrl.signal; timer = setTimeout(function () { ctrl.abort(); }, MODEL_TIMEOUT); }
    return fetch(MODEL_URL, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r) throw new Error('status');
      if (r.status === 404 || r.status === 501 || r.status === 405) { modelOff = true; throw new Error('no endpoint'); }
      if (r.status !== 200) {
        modelFails++;
        modelCool = Date.now() + (modelFails >= 3 ? 60000 : 15000);
        throw new Error('status');
      }
      return r.json();
    }).then(function (j) {
      modelFails = 0;
      if (!j || j.error || !Array.isArray(j.items) || !j.items.length) throw new Error('shape');
      var items = [], bad = false;
      j.items.forEach(function (it) {
        if (!it || !it.type) return;
        if (it.type === 'proposal') {
          var raw = it.proposal || it;
          var unknown = null;
          (raw.lines || []).forEach(function (l) {
            if (unknown) return;
            var nm = l.account || l.name || l.account_name;
            if (nm && !lineFromSpec(nm)) unknown = String(nm).split('·')[0].trim();
          });
          if (unknown) {
            items.push({ type: 'question', kind: 'add_account', partial: { name: unknown, type: guessType(unknown), clause: clause } });
            return;
          }
          var p = mapProposal(raw);
          if (p) {
            p = refine(p, clause);
            if (p.reject) bad = true;
            else if (p.missing) items.push({ type: 'question', kind: p.missing, partial: p });
            else if (sanitize(p)) items.push({ type: 'proposal', proposal: p });
          } else bad = true;
        } else if (it.type === 'question' && it.kind) {
          var k = it.kind;
          if (k === 'unclear' || k === 'unknown' || k === 'not_understood') k = 'what';
          if (!QKINDS[k]) { bad = true; return; }     // سؤال مش من نوع اللي بعرفه → المحلي أحسن
          items.push({ type: 'question', kind: k, partial: it.partial || {} });
        }
      });
      if (bad || !items.length) throw new Error('unusable');
      return items;
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      // بطء أو نت قطع = مش مشكلة في السيرفر، منوقفش الموديل عشانها
      var msg = String(e && e.message);
      if (msg !== 'no endpoint' && msg !== 'status') modelFails = 0;
      throw e;
    });
  }

  function remoteUnderstand(text) {
    if (!modelEnabled() || modelOff) return Promise.reject(new Error('model off'));
    if (modelCool && Date.now() < modelCool) return Promise.reject(new Error('cooling'));
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.reject(new Error('offline'));
    if (location.protocol === 'file:') return Promise.reject(new Error('no host'));
    // جملة فيها أكتر من حاجة → سؤال لكل جزء، عشان مفيش جزء يضيع
    var clauses = D.splitClauses(text);
    if (!clauses.length) clauses = [String(text || '')];
    var jobs = clauses.map(askModel);
    return Promise.all(jobs).then(function (all) {
      var items = [];
      all.forEach(function (arr) { items = items.concat(arr); });
      if (!items.length) throw new Error('unusable');
      // الموديل قال «مش فاهم» والمحلل المحلي فاهم الجملة → ناخد المحلي
      var onlyWhat = items.every(function (it) { return it && it.type === 'question' && it.kind === 'what'; });
      if (onlyWhat) {
        var loc = D.understandLocal(text).items || [];
        var locOk = loc.some(function (it) {
          if (it.type === 'proposal' && it.proposal && it.proposal.lines && it.proposal.lines.length) return true;
          return it.type === 'question' && it.kind && it.kind !== 'what';
        });
        if (locOk) return { engine: 'local', items: loc };
      }
      // المحلل المحلي شايف دفع جزئي والموديل ضيّعه (الموديل ما بيرجّعش الحقل ده)
      if (clauses.length === 1) {
        var locAll = (D.understandLocal(text) || {}).items || [];
        var locPay = null;
        locAll.forEach(function (it) {
          if (!locPay && it.type === 'proposal' && it.proposal && it.proposal.partial_pay) locPay = it;
        });
        if (locPay) {
          var modHasPay = items.some(function (it) {
            return it.type === 'proposal' && it.proposal && it.proposal.partial_pay;
          });
          if (!modHasPay) return { engine: 'local-partial', items: locAll };
        }
      }
      // شبكة أمان: الموديل حطّ موردين/عملاء من غير اسم، والمحلل المحلي شايف حساب محدد بنفس المبلغ
      var bareParty = items.some(function (it) {
        if (!it || it.type !== 'proposal' || !it.proposal) return false;
        return (it.proposal.lines || []).some(function (l) {
          return (l.role === 'payable' || l.role === 'receivable') && !l.party && ((l.debit || 0) > 0 || (l.credit || 0) > 0);
        });
      });
      if (bareParty && clauses.length === 1) {
        var locItems = (D.understandLocal(text) || {}).items || [];
        var locProp = null;
        locItems.forEach(function (it) {
          if (!locProp && it.type === 'proposal' && it.proposal && (it.proposal.lines || []).length) locProp = it.proposal;
        });
        if (locProp) {
          var locParty = locProp.lines.some(function (l) { return l.role === 'payable' || l.role === 'receivable'; });
          var locSpecific = locProp.lines.some(function (l) {
            return l.role && l.role !== 'cash' && l.role !== 'bank' && l.role !== 'exp_other' &&
              l.role !== 'vat' && l.role !== 'vat_in' && l.role !== 'discount';
          });
          var locAmt = locProp.lines.reduce(function (a, l) { return a + (l.debit || 0); }, 0);
          var modAmt = 0;
          items.forEach(function (it) {
            if (modAmt || it.type !== 'proposal' || !it.proposal) return;
            (it.proposal.lines || []).forEach(function (l) { modAmt += (l.debit || 0); });
          });
          if (!locParty && locSpecific && locAmt > 0 && Math.abs(locAmt - modAmt) < 0.01) {
            return { engine: 'local-guard', items: locItems };
          }
        }
      }
      return { engine: 'model', items: mergeLocalPartial(items, text) };
    });
  }

  /* ---------- حسابات مضافة من الاستخدام ---------- */
  var ACC_KEY = 'daftar.accounts';
  function loadCustom() {
    try {
      var arr = JSON.parse(localStorage.getItem(ACC_KEY) || '[]');
      arr.forEach(function (x) { D.addAccount(x.name, x.type, x.code); });
    } catch (e) {}
  }
  function saveCustom() {
    try {
      var mine = D.ACCOUNTS.filter(function (a) { return a.custom; })
        .map(function (a) { return { name: a.name, type: a.type, code: a.code }; });
      localStorage.setItem(ACC_KEY, JSON.stringify(mine));
    } catch (e) {}
  }
  function guessType(name) {
    if (/مورد|دائن/.test(name)) return 'liability';
    if (/عميل|مدين/.test(name)) return 'asset';
    if (/قرض/.test(name)) return 'liability';
    if (/راس المال|رأس المال/.test(name)) return 'equity';
    if (/ايراد|إيراد|مبيعات/.test(name)) return 'revenue';
    return 'expense';
  }
  var TYPE_LABEL = { asset: 'الأصول', liability: 'الالتزامات', equity: 'حقوق الملكية', revenue: 'الإيرادات', expense: 'المصروفات' };

  /* ---------- إعدادات الضريبة ---------- */
  var VAT_KEY = 'daftar.vat';
  function loadVat() {
    var on = 1, rate = 14;
    try {
      var raw = localStorage.getItem(VAT_KEY);
      if (raw) { var o = JSON.parse(raw); on = o.on ? 1 : 0; rate = o.rate; }
    } catch (e) {}
    D.setVatRate(on ? rate : 0);
    return { on: on, rate: rate };
  }
  function saveVat() {
    var on = $('s-vat-on').value === '1' ? 1 : 0;
    var rate = parseFloat($('s-vat-rate').value);
    if (isNaN(rate) || rate < 0) rate = 0;
    try { localStorage.setItem(VAT_KEY, JSON.stringify({ on: on, rate: rate })); } catch (e) {}
    D.setVatRate(on ? rate : 0);
    $('set-wrap').classList.remove('on');
    $('set-wrap').setAttribute('aria-hidden', 'true');
    push({ who: 'app', text: on ? ('تمام، ضريبة القيمة المضافة ' + rate + '%.') : 'تمام، شلت الضريبة.' });
  }
  function openVat() {
    var v = loadVat();
    $('s-vat-on').value = v.on ? '1' : '0';
    $('s-vat-rate').value = v.rate;
    $('set-wrap').classList.add('on');
    $('set-wrap').setAttribute('aria-hidden', 'false');
  }


  /* ---------- الطباعة: فاتورة بيع/شراء وطباعة التقارير ---------- */
  var INV_KEY = 'daftar.inv';
  function loadInv() {
    try { var o = JSON.parse(localStorage.getItem(INV_KEY) || ''); if (o && typeof o === 'object' && o.map) return o; } catch (e) {}
    return { seq: 0, map: {} };
  }
  function saveInv(o) { try { localStorage.setItem(INV_KEY, JSON.stringify(o)); } catch (e) {} }
  function invNo(entryId) {
    var o = loadInv();
    if (!o.map[entryId]) { o.seq = (o.seq || 0) + 1; o.map[entryId] = o.seq; saveInv(o); }
    return o.map[entryId];
  }
  function pad4(n) { n = String(n); while (n.length < 4) n = '0' + n; return n; }

  var PRINT = { entryId: null, rep: null, size: 'a4' };

  function bizName() {
    try { return (JSON.parse(localStorage.getItem('daftar.biz') || '""') || '').trim(); } catch (e) { return ''; }
  }

  function docKind(kind) {
    if (kind === 'sale') return 'فاتورة بيع';
    if (kind === 'purchase') return 'فاتورة شراء';
    if (kind === 'expense') return 'سند صرف';
    if (kind === 'collect') return 'سند تحصيل';
    if (kind === 'settle') return 'سند سداد';
    if (kind === 'capital') return 'قيد رأس المال';
    return 'قيد يومية';
  }

  // القيد اللي جاي من الموديل ممكن ييجي من غير نوعه، فنستنتجه من سطوره
  function inferKind(e) {
    var k = e && e.kind;
    var known = { sale: 1, purchase: 1, expense: 1, collect: 1, settle: 1, capital: 1 };
    if (k && known[k]) return k;
    var lines = (e && e.lines) || [];
    var has = function (r) {
      return lines.some(function (l) { return l.role === r && ((l.debit || 0) > 0 || (l.credit || 0) > 0); });
    };
    var hasExp = lines.some(function (l) { return String(l.role || '').indexOf('exp_') === 0; });
    if (has('revenue')) return 'sale';
    if (has('purchases') || has('inventory') || has('cost')) return 'purchase';
    if (hasExp) return 'expense';
    if (has('receivable')) return 'collect';
    if (has('payable')) return 'settle';
    if (has('capital')) return 'capital';
    return 'journal';
  }

  function entryAmount(e) {
    var dr = 0;
    (e.lines || []).forEach(function (l) { dr += (l.debit || 0); });
    return D.round2(dr);
  }

  function entryParty(e) {
    var p = null;
    (e.lines || []).forEach(function (l) { if (!p && l.party) p = l.party; });
    return p;
  }

  function mainRole(e) {
    var skip = { cash: 1, bank: 1, payable: 1, receivable: 1, vat: 1, discount: 1 };
    var role = null;
    (e.lines || []).forEach(function (l) { if (!role && !skip[l.role]) role = l.role; });
    return role;
  }

  function entryItems(e) {
    if (e.items && e.items.length) return e.items;
    var nm = mainRole(e) ? D.accName(mainRole(e)) : (e.memo || 'قيمة القيد');
    return [{ name: nm, qty: 1, price: entryAmount(e) }];
  }

  function itemSum(items) {
    var t = 0;
    items.forEach(function (x) { t += (Number(x.qty) || 0) * (Number(x.price) || 0); });
    return D.round2(t);
  }

  function findEntry(id) {
    var e = null;
    S.entries.forEach(function (x) { if (x.id === id) e = x; });
    return e;
  }

  function openPrintEntry(entryId) {
    if (!findEntry(entryId)) return;
    PRINT.entryId = entryId; PRINT.rep = null;
    renderDoc();
    $('print-wrap').classList.add('on');
    $('print-wrap').setAttribute('aria-hidden', 'false');
    fitDoc();
  }

  function openPrintReport(rep) {
    PRINT.entryId = null; PRINT.rep = rep;
    renderDoc();
    $('print-wrap').classList.add('on');
    $('print-wrap').setAttribute('aria-hidden', 'false');
    fitDoc();
  }

  function closePrint() {
    $('print-wrap').classList.remove('on');
    $('print-wrap').setAttribute('aria-hidden', 'true');
    PRINT.entryId = null; PRINT.rep = null;
    $('doc').innerHTML = '';
  }

  function renderDoc() {
    var doc = $('doc');
    doc.className = 'sheet-doc' + (PRINT.size === 'a5' ? ' a5' : '');
    doc.innerHTML = '';
    if (PRINT.rep) { renderRepDoc(doc, PRINT.rep); fitDoc(); return; }
    var e = findEntry(PRINT.entryId);
    if (e) renderInvDoc(doc, e);
    fitDoc();
  }

  function docHead(title, meta) {
    var head = el('div', 'doc-head');
    var b = el('div', 'doc-brand');
    b.appendChild(el('div', 'doc-mark', 'د'));
    var nm = el('div', '');
    nm.appendChild(el('div', 'doc-name', 'دفتر'));
    var bn = bizName();
    if (bn) nm.appendChild(el('div', 'doc-biz', bn));
    b.appendChild(nm);
    head.appendChild(b);
    var t = el('div', 'doc-title');
    t.appendChild(document.createTextNode(title));
    if (meta) t.appendChild(el('div', 'doc-meta', meta));
    head.appendChild(t);
    return head;
  }

  function renderInvDoc(doc, e) {
    doc.appendChild(docHead(docKind(inferKind(e)), 'رقم ' + pad4(invNo(e.id)) + ' · ' + fmtDate(e.date)));
    var party = entryParty(e);
    if (party) {
      var pl = el('div', 'doc-party');
      pl.appendChild(document.createTextNode(e.kind === 'purchase' ? 'من: ' : (e.kind === 'sale' ? 'إلى: ' : 'الطرف: ')));
      pl.appendChild(el('b', '', party));
      doc.appendChild(pl);
    }
    var items = entryItems(e).slice();
    var tbl = el('table', 'doc');
    tbl.setAttribute('dir', 'rtl');
    var th = el('thead'), trh = el('tr');
    ['البند', 'الكمية', 'السعر', 'الإجمالي'].forEach(function (h, i) { trh.appendChild(el('th', i === 0 ? '' : 'n', h)); });
    th.appendChild(trh); tbl.appendChild(th);
    var tb = el('tbody');
    items.forEach(function (it, idx) {
      var tr = el('tr');
      var c0 = el('td', '');
      var inp = el('input', 'it-name');
      inp.type = 'text'; inp.value = it.name || ''; inp.placeholder = 'اسم البند';
      inp.onchange = function () { setItem(idx, 'name', this.value); };
      c0.appendChild(inp); tr.appendChild(c0);
      var c1 = el('td', 'n');
      var q = el('input', 'it-qty');
      q.type = 'number'; q.min = '0'; q.step = '1'; q.value = (it.qty || 1);
      q.onchange = function () { setItem(idx, 'qty', this.value); };
      c1.appendChild(q); tr.appendChild(c1);
      var c2 = el('td', 'n');
      var pr = el('input', 'it-price');
      pr.type = 'number'; pr.min = '0'; pr.step = '0.01'; pr.value = (it.price || 0);
      pr.onchange = function () { setItem(idx, 'price', this.value); };
      c2.appendChild(pr); tr.appendChild(c2);
      var c3 = el('td', 'n it-tot', D.money((Number(it.qty) || 0) * (Number(it.price) || 0)));
      tr.appendChild(c3);
      tb.appendChild(tr);
    });
    tbl.appendChild(tb);
    doc.appendChild(tbl);
    var sum = itemSum(items);
    var tot = el('div', 'doc-tot');
    tot.appendChild(el('span', '', 'الإجمالي'));
    tot.appendChild(el('b', '', D.money(sum)));
    doc.appendChild(tot);
    var amt = entryAmount(e);
    if (Math.abs(sum - amt) > 0.005) doc.appendChild(el('div', 'doc-note', 'قيمة القيد في الدفاتر: ' + D.money(amt)));
    doc.appendChild(el('div', 'doc-foot', 'اتعمل بـ دفتر'));
  }

  function setItem(idx, field, val) {
    var e = findEntry(PRINT.entryId);
    if (!e) return;
    var items = entryItems(e).map(function (x) { return { name: x.name, qty: x.qty, price: x.price }; });
    if (!items[idx]) return;
    items[idx][field] = (field === 'name') ? String(val || '') : (Number(val) || 0);
    e.items = items;
    save();
    renderDoc();
  }

  function addItem() {
    var e = findEntry(PRINT.entryId);
    if (!e) return;
    var items = entryItems(e).map(function (x) { return { name: x.name, qty: x.qty, price: x.price }; });
    items.push({ name: '', qty: 1, price: 0 });
    e.items = items;
    save();
    renderDoc();
  }

  function renderRepDoc(doc, rep) {
    doc.appendChild(docHead(rep.title, rep.period || ''));
    var tbl = el('table', 'doc');
    tbl.setAttribute('dir', 'rtl');   // أول عمود على اليمين في المطبوع كمان
    var th = el('thead'), trh = el('tr');
    rep.cols.forEach(function (c, i) { trh.appendChild(el('th', i === 0 ? '' : 'n', c)); });
    th.appendChild(trh); tbl.appendChild(th);
    var tb = el('tbody');
    rep.rows.forEach(function (r) {
      var tr = el('tr');
      r.forEach(function (cell, i) { tr.appendChild(el('td', i === 0 ? '' : 'n', cell)); });
      tb.appendChild(tr);
    });
    tbl.appendChild(tb);
    if (rep.totals) {
      var tf = el('tfoot'), trf = el('tr');
      if (rep.totals.length === 2 && rep.cols.length > 2) {
        var lbl2 = el('td', '', rep.totals[0]);
        lbl2.setAttribute('colspan', String(rep.cols.length - 1));
        trf.appendChild(lbl2);
        trf.appendChild(el('td', 'n', rep.totals[1]));
      } else {
        rep.totals.forEach(function (cell, i) { trf.appendChild(el('td', i === 0 ? '' : 'n', cell)); });
      }
      tf.appendChild(trf); tbl.appendChild(tf);
    }
    doc.appendChild(tbl);
    if (rep.note) doc.appendChild(el('div', 'doc-note', rep.note));
    doc.appendChild(el('div', 'doc-foot', 'اتعمل بـ دفتر'));
  }

  function setPaper(size) {
    PRINT.size = size;
    var st = $('page-rule');
    if (st) st.textContent = size === 'a5' ? '@page{size:A5;margin:10mm}' : '@page{size:A4;margin:12mm}';
    var a4 = $('p-a4'), a5 = $('p-a5');
    if (a4) a4.classList.toggle('on', size === 'a4');
    if (a5) a5.classList.toggle('on', size === 'a5');
    var doc = $('doc');
    if (doc) doc.className = 'sheet-doc' + (size === 'a5' ? ' a5' : '');
    fitDoc();
  }

  function fitDoc() {
    var doc = $('doc'), wrap = $('print-wrap'), sc = $('doc-scale');
    if (!doc || !wrap || !sc) return;
    doc.style.transform = '';
    doc.style.transformOrigin = 'top left';
    sc.style.width = '';
    sc.style.height = '';
    var avail = wrap.clientWidth - 28;
    var w = doc.offsetWidth || 794;
    var h = doc.offsetHeight || 1123;
    var k = Math.min(1, avail / w);
    if (k < 1) {
      sc.style.width = Math.round(w * k) + 'px';
      sc.style.height = Math.round(h * k) + 'px';
      doc.style.transform = 'scale(' + k + ')';
    }
  }


  /* ---------- شاشة الحسابات ---------- */
  var ACC_KEY2 = 'daftar.acc';
  var ACC_GROUPS = [
    { type: 'asset', label: 'أصول' },
    { type: 'liability', label: 'خصوم' },
    { type: 'equity', label: 'حقوق ملكية' },
    { type: 'revenue', label: 'إيرادات' },
    { type: 'expense', label: 'مصروفات' }
  ];
  var ACC_OPEN = {};
  var ACC_EDIT = null;   // null = حساب جديد

  function loadAccState() {
    var st = { renames: {}, off: [] };
    try { var o = JSON.parse(localStorage.getItem(ACC_KEY2) || ''); if (o) st = { renames: o.renames || {}, off: o.off || [] }; } catch (e) {}
    Object.keys(st.renames).forEach(function (r) { D.renameAccount(r, st.renames[r]); });
    st.off.forEach(function (r) { D.deactivateAccount(r); });
    return st;
  }
  function saveAccState() {
    var st = { renames: {}, off: [] };
    D.ACCOUNTS.forEach(function (a) {
      if (a.custom) return;
      if (a.off) st.off.push(a.role);
    });
    try {
      var old = JSON.parse(localStorage.getItem(ACC_KEY2) || '{}');
      if (old && old.renames) st.renames = old.renames;
    } catch (e) {}
    try { localStorage.setItem(ACC_KEY2, JSON.stringify(st)); } catch (e) {}
  }
  function rememberRename(role, name) {
    var st = { renames: {}, off: [] };
    try { var o = JSON.parse(localStorage.getItem(ACC_KEY2) || '{}'); if (o) { st.renames = o.renames || {}; st.off = o.off || []; } } catch (e) {}
    var a = null;
    D.ACCOUNTS.forEach(function (x) { if (x.role === role) a = x; });
    if (a && !a.custom) st.renames[role] = name;
    try { localStorage.setItem(ACC_KEY2, JSON.stringify(st)); } catch (e) {}
  }

  function accBalances() {
    var t = D.accountTotals(S.entries), out = {};
    D.ACCOUNTS.forEach(function (a) {
      var row = t[a.code] || { dr: 0, cr: 0 };
      var b = a.normal === 'debit' ? (row.dr - row.cr) : (row.cr - row.dr);
      out[a.role] = D.round2(b);
    });
    return out;
  }

  function renderAccs() {
    var wrap = $('accs');
    if (!wrap) return;
    wrap.innerHTML = '';
    var bals = accBalances();

    var head = el('div', 'acc-head');
    var add = el('button', 'btn primary', '+ حساب');
    add.type = 'button';
    add.onclick = function () { openAcc(null); };
    head.appendChild(add);
    wrap.appendChild(head);

    ACC_GROUPS.forEach(function (g) {
      var list = D.ACCOUNTS.filter(function (a) { return a.type === g.type; });
      var open = ACC_OPEN[g.type] !== false;
      var panelEl = el('div', 'panel acc-panel');
      var h = el('h2', 'acc-h');
      h.appendChild(el('span', 'acc-caret', open ? '▾' : '▸'));
      h.appendChild(document.createTextNode(g.label));
      var total = 0;
      list.forEach(function (a) { total += (bals[a.role] || 0); });
      var tag = el('span', 'tag ' + (total >= 0 ? 'ok' : 'bad'), D.money(Math.abs(total)));
      h.appendChild(tag);
      h.onclick = function () { ACC_OPEN[g.type] = !open; renderAccs(); };
      panelEl.appendChild(h);
      if (open) {
        var rows = el('div', 'rows acc-rows');
        list.forEach(function (a) {
          var r = el('div', 'row acc-row' + (a.off ? ' off' : ''));
          var n = el('span', 'n');
          n.appendChild(document.createTextNode(a.name));
          if (a.off) n.appendChild(el('span', 'acc-off', 'موقوف'));
          n.onclick = function () { openAcc(a.role); };
          r.appendChild(n);
          var v = el('span', 'v', D.money(bals[a.role] || 0));
          v.onclick = function () { openAcc(a.role); };
          r.appendChild(v);
          rows.appendChild(r);
        });
        panelEl.appendChild(rows);
      }
      wrap.appendChild(panelEl);
    });
  }

  function openAcc(role) {
    ACC_EDIT = role;
    var hint = $('a-hint');
    hint.textContent = '';
    if (role) {
      var a = null;
      D.ACCOUNTS.forEach(function (x) { if (x.role === role) a = x; });
      if (!a) return;
      $('acc-title').textContent = 'تعديل حساب';
      $('a-name').value = a.name;
      $('a-group').value = a.type;
      $('a-side').value = a.normal;
      $('a-group').disabled = true;
      $('a-side').disabled = true;
      $('a-off').classList.toggle('hidden', false);
      $('a-off').textContent = a.off ? 'تشغيل' : 'إيقاف';
      $('a-off').dataset.role = role;
    } else {
      $('acc-title').textContent = 'حساب جديد';
      $('a-name').value = '';
      $('a-group').value = 'expense';
      $('a-group').disabled = false;
      $('a-side').disabled = false;
      $('a-side').value = 'debit';
      $('a-off').classList.add('hidden');
      delete $('a-off').dataset.role;
    }
    $('acc-wrap').classList.add('on');
    $('acc-wrap').setAttribute('aria-hidden', 'false');
    setTimeout(function () { $('a-name').focus(); }, 60);
  }

  function closeAcc() {
    $('acc-wrap').classList.remove('on');
    $('acc-wrap').setAttribute('aria-hidden', 'true');
    ACC_EDIT = null;
  }

  function saveAcc() {
    var name = ($('a-name').value || '').trim();
    var hint = $('a-hint');
    if (!name) { hint.textContent = 'اكتب اسم الحساب الأول.'; return; }
    if (ACC_EDIT) {
      D.renameAccount(ACC_EDIT, name);
      rememberRename(ACC_EDIT, name);
      saveCustom();
    } else {
      var type = $('a-group').value;
      var acc = D.addAccount(name, type, null);
      if (!acc) { hint.textContent = 'فيه حساب بالاسم ده.'; return; }
      acc.normal = $('a-side').value === 'credit' ? 'credit' : 'debit';
      saveCustom();
    }
    closeAcc();
    renderAccs();
    renderLog();
    renderSum();
    if (!$('view-nums').classList.contains('hidden')) renderNums();
  }

  function toggleAcc() {
    var role = $('a-off').dataset.role;
    if (!role) return;
    var a = null;
    D.ACCOUNTS.forEach(function (x) { if (x.role === role) a = x; });
    if (!a) return;
    if (a.off) { D.activateAccount(role); saveAccState(); saveCustom(); closeAcc(); renderAccs(); renderLog(); return; }
    var u = D.accountUsage(S.entries, role);
    var bal = accBalances()[role] || 0;
    if (u.lines > 0 || Math.abs(bal) > 0.005) {
      var why = u.lines > 0
        ? ('«' + a.name + '» عليه حركة في ' + u.lines + ' سطر في الدفاتر، مش هينفع يتوقف.')
        : ('رصيد «' + a.name + '» ' + D.money(Math.abs(bal)) + '، مش هينفع يتوقف قبل ما يتقفل.');
      $('a-hint').textContent = why;
      return;
    }
    D.deactivateAccount(role);
    saveAccState();
    saveCustom();
    closeAcc();
    renderAccs();
    renderLog();
  }



  /* ---------- تصدير واستيراد ---------- */
  function exportPayload() {
    return JSON.stringify({ v: 1, app: 'daftar', exportedAt: new Date().toISOString(),
      entries: S.entries, chat: S.chat, changes: S.changes, closedYears: S.closedYears, closedMonths: S.closedMonths, assets: S.assets, items: S.items, prepaids: S.prepaids }, null, 1);
  }

  function exportBooks() {
    var payload = exportPayload();
    var name = 'daftar-' + today() + '.json';
    try {
      var blob = new Blob([payload], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 3000);
      push({ who: 'app', text: 'نزّلت نسخة من كتبك: ' + name,
        sub: 'احفظ الملف ده على تليفونك أو على درايف. تقدر تفتحه في دفتر على أي تليفون تاني بـ «استورد».' });
    } catch (err) {
      push({ who: 'app', text: 'مش قادر أنزّل الملف على المتصفح ده.',
        sub: 'افتح دفتر على كروم أو سفاري وجرب تاني.' });
    }
  }

  function pickImport() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.style.position = 'fixed'; inp.style.left = '-9999px';
    document.body.appendChild(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (inp.parentNode) inp.parentNode.removeChild(inp);
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () { readImport(String(fr.result || '')); };
      fr.onerror = function () { push({ who: 'app', text: 'مش قادر أقرا الملف ده.' }); };
      fr.readAsText(f);
    };
    inp.click();
  }

  function readImport(txt) {
    var data = null;
    try { data = JSON.parse(txt); } catch (e) { data = null; }
    if (!data || data.app !== 'daftar' || !Array.isArray(data.entries)) {
      push({ who: 'app', text: 'الملف ده مش نسخة من دفتر.' });
      return;
    }
    var clean = cleanEntries(data.entries);
    if (!clean.length && data.entries.length) {
      push({ who: 'app', text: 'الملف فيه قيود مش مفهومة، مش هفتحه.' });
      return;
    }
    var when = '';
    try { when = fmtDate(String(data.exportedAt || '').slice(0, 10)); } catch (e2) { when = ''; }
    var m = { who: 'app', type: 'q', qkind: 'import', partial: { data: data, clean: clean },
      text: 'هستبدل اللي عندي بـ ' + clean.length + ' قيد' + (when ? (' من نسخة ' + when) : '') + '. أعمل كده؟',
      options: [{ label: 'أيوه استورد', act: 'doimport' }, { label: 'لأ، سيبها', act: 'keep' }] };
    push(m);
  }

  function doImport(m) {
    var d = m.partial.data, clean = m.partial.clean || [];
    try { localStorage.setItem(BEFORE, localStorage.getItem(KEY) || ''); } catch (e) {}
    S.entries = clean;
    S.chat = Array.isArray(d.chat) ? d.chat : [];
    S.changes = Array.isArray(d.changes) ? d.changes : [];
    S.closedYears = Array.isArray(d.closedYears) ? d.closedYears : [];
    S.closedMonths = cleanMonths(d.closedMonths);
    S.assets = Array.isArray(d.assets) ? d.assets : [];
    S.items = Array.isArray(d.items) ? d.items : [];
    S.prepaids = Array.isArray(d.prepaids) ? d.prepaids : [];
    S.awaiting = null;
    m.text = 'تم. الكتب بقت ' + S.entries.length + ' قيد.';
    m.sub = 'النسخة اللي كانت عندك محفوظة عندي لو احتجتها.';
    m.options = [];
    save();
    renderLog(); renderSum(); renderNums();
  }



  /* ---------- الفواتير ---------- */
  function entryTotal(e) {
    return D.round2((e.lines || []).reduce(function (a, l) { return a + (l.debit || 0); }, 0));
  }

  function attachInvoice(e, p) {
    if (!p.invNo || !e) return;
    if (p.kind === 'sale' || p.kind === 'purchase') {
      e.invoice = { no: p.invNo, party: (p.party || ''), side: p.kind === 'sale' ? 'sale' : 'purchase',
        total: entryTotal(e), paid: 0 };
    }
  }

  function applyInvoicePayment(e, p) {
    if (!p.invNo || !e) return null;
    if (p.kind !== 'collect' && p.kind !== 'settle') return null;
    var hit = null;
    S.entries.forEach(function (x) {
      if (x.invoice && x.invoice.no === p.invNo && (!p.party || D.norm(x.invoice.party) === D.norm(p.party))) hit = x;
    });
    if (!hit) return null;
    var pay = p.amount || 0;
    var due = D.round2((hit.invoice.total || 0) - (hit.invoice.paid || 0));
    var take = Math.min(pay, due);
    hit.invoice.paid = D.round2((hit.invoice.paid || 0) + take);
    return { no: hit.invoice.no, took: take, due: D.round2((hit.invoice.total || 0) - hit.invoice.paid) };
  }

  function askInvoice(party, side, amount, text) {
    var list = D.openInvoices(S.entries, party, side);
    if (!list.length) return false;
    var m = { who: 'app', type: 'chips', text: 'عند ' + party + ' ' + list.length + ' فاتورة مفتوحة. دفع على أنهي واحدة؟' };
    m.options = list.slice(0, 6).map(function (x) {
      return { label: 'فاتورة ' + x.no + ' · باقي ' + D.money(x.due),
        fill: (side === 'sale' ? party + ' دفع ' : 'دفعت ل' + party + ' ') + D.money(amount) + ' عن فاتورة ' + x.no };
    });
    push(m);
    return true;
  }



  /* ---------- المخزون: كميات وتكلفة ---------- */
  function itemsReady() { if (!Array.isArray(S.items)) S.items = []; return S.items; }

  function qtyOf(text) {
    var t = D.norm(text || '');
    var m = t.match(/(\d{1,5})\s*([\u0600-\u06FF]{2,12})/);
    if (!m) return null;
    var qty = parseInt(m[1], 10);
    if (!(qty > 0)) return null;
    var word = m[2];
    if (/^(شهر|شهور|سنه|سنين|يوم|ايام|اسبوع|جنيه|الف|قرش|في|من|علي)/.test(word)) return null;
    return { qty: qty, name: word };
  }

  function findItem(name) {
    var out = null, target = D.norm(name);
    itemsReady().forEach(function (x) { if (D.norm(x.name) === target) out = x; });
    return out;
  }

  function addItemQty(name, qty, cost) {
    itemsReady();
    var it = findItem(name);
    if (!it) {
      it = { id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, qty: 0, cost: 0 };
      S.items.push(it);
    }
    it.qty = D.round2((it.qty || 0) + qty);
    it.cost = D.round2(Math.max(0, (it.cost || 0) + (cost || 0)));
    return it;
  }

  function takeItemQty(name, qty) {
    var it = findItem(name);
    if (!it) return null;
    var avg = it.qty > 0 ? D.round2(it.cost / it.qty) : 0;
    it.qty = D.round2(it.qty - qty);
    it.cost = D.round2(Math.max(0, it.cost - D.round2(avg * qty)));
    return it;
  }

  function trackStock(text, kind, amount) {
    var q = qtyOf(text);
    if (!q) return null;
    if (kind === 'purchase') return addItemQty(q.name, q.qty, amount || 0);
    if (kind === 'sale' || kind === 'salesReturn' || kind === 'shrinkage' || kind === 'drawGoods' || kind === 'purchReturn') {
      return takeItemQty(q.name, q.qty);
    }
    return null;
  }

  function itemsCard() {
    itemsReady();
    if (!S.items.length) {
      return { title: 'المخزون', period: 'لحد النهارده', cols: ['الصنف', 'الكمية', 'متوسط التكلفة', 'القيمة'],
        rows: [], note: 'لسه مفيش أصناف في المخزن.' };
    }
    var rows = S.items.map(function (x) {
      var avg = x.qty > 0 ? D.round2(x.cost / x.qty) : 0;
      return [x.name, String(x.qty), D.money(avg), D.money(D.round2(x.cost))];
    });
    var total = S.items.reduce(function (n, x) { return D.round2(n + (x.cost || 0)); }, 0);
    var neg = S.items.filter(function (x) { return x.qty < 0; });
    return { title: 'المخزون', period: 'لحد النهارده',
      cols: ['الصنف', 'الكمية', 'متوسط التكلفة', 'القيمة'], rows: rows,
      totals: ['قيمة المخزون', D.money(total)],
      note: 'الوضع: ' + stockModeText() + '. ' + (neg.length ? ('في ' + neg.length + ' صنف كميته سالبة، راجع الجرد.') : '') };
  }








  /* ---------- التسوية البنكية ---------- */
  function openCheques() {
    var inn = 0, out = 0;
    S.entries.forEach(function (e) {
      (e.lines || []).forEach(function (l) {
        if (l.role === 'chq_in') inn = D.round2(inn + (l.debit || 0) - (l.credit || 0));
        if (l.role === 'chq_out') out = D.round2(out + (l.credit || 0) - (l.debit || 0));
      });
    });
    return { in: inn, out: out };
  }

  function bankRecon(statement) {
    var t = D.accountTotals(S.entries);
    var book = D.round2(D.signedBal(t, 'bank'));
    var ch = openCheques();
    var adjusted = D.round2(book - ch.out + ch.in);
    var diff = D.round2(statement - adjusted);
    return { book: book, statement: statement, adjusted: adjusted, diff: diff, out: ch.out, inn: ch.in };
  }

  function bankReconCard(statement) {
    var r = bankRecon(statement);
    var rows = [
      ['رصيد البنك في الدفاتر', D.money(r.book)],
      ['ناقص: شيكات صادرة لسه ما اتصرفتش', '(' + D.money(r.out) + ')'],
      ['زايد: شيكات عندنا لسه ما اتحصّلتش', D.money(r.inn)],
      ['الرصيد المعدّل', D.money(r.adjusted)],
      ['رصيد كشف البنك', D.money(r.statement)]
    ];
    return { title: 'التسوية البنكية', period: 'لحد النهارده',
      cols: ['البند', 'المبلغ'], rows: rows,
      totals: [r.diff === 0 ? 'مطابق تماماً' : 'الفرق', r.diff === 0 ? D.money(0) : D.money(r.diff)],
      note: r.diff === 0
        ? 'الدفاتر وكشف البنك متطابقين بعد الشيكات اللي لسه ما اتصرفتش.'
        : ('في فرق ' + D.money(r.diff) + '. راجعه: إما حركة في البنك مش مسجلة، أو شيك لسه ما اتصرفش.') };
  }

  function askBankRecon() {
    S.awaiting = { field: 'bankstmt', partial: {} };
    push({ who: 'app', text: 'رصيد كشف البنك كام؟' });
  }

  /* ---------- الشيكات (واردة وصادرة، ومؤجلة) ---------- */
  function chequeParse(text) {
    var t = D.norm(text || '');
    if (!/شيك|شيكات/.test(t)) return null;
    var amt = D.findAmount(t);
    if (!amt) return { ask: 'amount' };
    var party = D.extractParty(t, text) || null;
    party = D.cleanParty(party) || null;
    var when = D.extractDate(t) || null;
    // شيك داخل: استلمت شيك / خدت شيك / قبضت شيك
    if (/(استلمت|اخدت|خدت|قبضت|وصلني)\s*(شيك|شيكات)|شيك\s*(وارد|من)/.test(t)) {
      return { kind: 'chqIn', amount: amt.value, party: party, date: when };
    }
    // تحصيل شيك عندنا
    if (/(حصلت|اتحصل|تحصل|اتقبض|قبضت)\s*(شيك)|شيك\s*(اتحصل|تحصل|اتقبض)/.test(t)) {
      return { kind: 'chqClearIn', amount: amt.value, party: party, date: when };
    }
    // شيك صادر
    if (/(عملت|كتبت|طلعت|اديت|سلمت)\s*(شيك)|شيك\s*(صادر|لـ|ل)/.test(t)) {
      return { kind: 'chqOut', amount: amt.value, party: party, date: when };
    }
    // صرف شيك صادر
    if (/شيك\s*(اتصرف|اتدفع|اتسدد|خلص)|(صرفت|دفعت)\s*(شيك)/.test(t)) {
      return { kind: 'chqClearOut', amount: amt.value, party: party, date: when };
    }
    return { ask: 'what' };
  }

  function chequeEntry(p) {
    var a = p.amount;
    var lines = [];
    if (p.kind === 'chqIn') {
      lines = [{ role: 'chq_in', party: null, debit: a, credit: 0 },
               { role: 'receivable', party: p.party || null, debit: 0, credit: a }];
    } else if (p.kind === 'chqOut') {
      lines = [{ role: 'payable', party: p.party || null, debit: a, credit: 0 },
               { role: 'chq_out', party: null, debit: 0, credit: a }];
    } else if (p.kind === 'chqClearIn') {
      lines = [{ role: 'bank', party: null, debit: a, credit: 0 },
               { role: 'chq_in', party: null, debit: 0, credit: a }];
    } else {
      lines = [{ role: 'chq_out', party: null, debit: a, credit: 0 },
               { role: 'bank', party: null, debit: 0, credit: a }];
    }
    return lines;
  }

  function chequeCard(p, text) {
    var lines = chequeEntry(p);
    present({ kind: p.kind, amount: p.amount, lines: lines, text: text,
      date: p.date || today(), party: p.party || null });
  }

  function chequeReport() {
    var rows = [], openIn = 0, openOut = 0;
    S.entries.forEach(function (e) {
      var party = null;
      (e.lines || []).forEach(function (l) { if (!party && l.party) party = l.party; });
      (e.lines || []).forEach(function (l) {
        if (l.role === 'chq_in' && l.debit) { openIn = D.round2(openIn + l.debit); rows.push(['شيك وارد', fmtDate(e.date), party || '—', D.money(l.debit)]); }
        if (l.role === 'chq_in' && l.credit) { openIn = D.round2(openIn - l.credit); rows.push(['تحصيل شيك', fmtDate(e.date), party || '—', '(' + D.money(l.credit) + ')']); }
        if (l.role === 'chq_out' && l.credit) { openOut = D.round2(openOut + l.credit); rows.push(['شيك صادر', fmtDate(e.date), party || '—', D.money(l.credit)]); }
        if (l.role === 'chq_out' && l.debit) { openOut = D.round2(openOut - l.debit); rows.push(['صرف شيك', fmtDate(e.date), party || '—', '(' + D.money(l.debit) + ')']); }
      });
    });
    return { title: 'الشيكات', period: 'لحد النهارده',
      cols: ['النوع', 'التاريخ', 'الطرف', 'المبلغ'], rows: rows,
      totals: ['شيكات عندنا ' + D.money(openIn) + ' · شيكات علينا ' + D.money(openOut), ''],
      note: rows.length ? '' : 'مفيش شيكات مسجلة.' };
  }

  /* ---------- وضع المخزون: جرد دوري (افتراضي) أو مستمر ---------- */
  function stockMode() {
    try { return localStorage.getItem('daftar.stockmode') === 'perpetual' ? 'perpetual' : 'periodic'; } catch (e) { return 'periodic'; }
  }
  function setStockMode(m) {
    try { localStorage.setItem('daftar.stockmode', m === 'perpetual' ? 'perpetual' : 'periodic'); } catch (e) {}
  }
  function stockModeText() { return stockMode() === 'perpetual' ? 'مستمر' : 'جرد دوري'; }

  function switchStockMode(nt) {
    var want = /(مستمر|دائم)/.test(nt) ? 'perpetual' : 'periodic';
    setStockMode(want);
    push({ who: 'app', text: 'وضع المخزون بقى: ' + (want === 'perpetual' ? 'مستمر' : 'جرد دوري') + '.',
      sub: want === 'perpetual'
        ? 'المشتريات بتروح على المخزون، وكل بيعة بتطلّع تكلفة مبيعات بمتوسط التكلفة، فالربح لحظي.'
        : 'المشتريات بتروح مصروف، والربح بيبقى مضبوط بعد الجرد.' });
  }

  function itemCostFor(name, qty) {
    var it = findItem(name);
    if (!it || !(it.qty > 0)) return 0;
    var avg = D.round2(it.cost / it.qty);
    return D.round2(avg * qty);
  }

  /* ---------- تصدير CSV لأي برنامج محاسبة تاني ---------- */
  function csvCell(v) {
    var x = (v == null ? '' : String(v));
    if (/[",\r\n]/.test(x)) x = '"' + x.replace(/"/g, '""') + '"';
    return x;
  }
  function csvText(rows) {
    return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function downloadText(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 3000);
      return true;
    } catch (e) { return false; }
  }
  function accByRole(role) {
    var out = null;
    (D.ACCOUNTS || []).forEach(function (a) { if (a.role === role) out = a; });
    return out;
  }
  function csvChart() {
    var rows = [['code', 'name', 'type', 'normal', 'active']];
    (D.ACCOUNTS || []).forEach(function (a) {
      rows.push([a.code, a.name, a.type, a.normal, (D.isOff && D.isOff(a.role)) ? 'no' : 'yes']);
    });
    return csvText(rows);
  }
  function csvJournal() {
    var rows = [['date', 'memo', 'account_code', 'account_name', 'party', 'debit', 'credit', 'entry_id']];
    S.entries.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).forEach(function (e) {
      (e.lines || []).forEach(function (l) {
        var acc = accByRole(l.role) || { code: '', name: l.role };
        rows.push([e.date, e.memo || '', acc.code, acc.name, l.party || '',
          (l.debit || 0) ? D.round2(l.debit) : '', (l.credit || 0) ? D.round2(l.credit) : '', e.id]);
      });
    });
    return csvText(rows);
  }
  function csvTrial() {
    var tb = D.trialBalance(S.entries);
    var rows = [['code', 'name', 'debit', 'credit']];
    tb.rows.forEach(function (r) {
      if (!r.debit && !r.credit) return;
      var acc = r.code ? r : (accByRole(r.role) || { code: '', name: r.name || r.role });
      rows.push([acc.code || '', acc.name || r.name || '', r.debit ? D.round2(r.debit) : '', r.credit ? D.round2(r.credit) : '']);
    });
    rows.push(['', 'TOTAL', D.round2(tb.totalDr), D.round2(tb.totalCr)]);
    return csvText(rows);
  }

  /* ---------- ملف واحد للمحاسب ---------- */
  function escHtml(x) {
    return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var ACC_TYPE_AR = { asset: 'أصول', liability: 'التزامات', equity: 'حقوق ملكية', revenue: 'إيرادات', expense: 'مصروفات' };

  function repTableHtml(rep) {
    if (!rep) return '';
    var h = '<section class="sec"><h2>' + escHtml(rep.title) + '</h2>';
    if (rep.period) h += '<div class="per">' + escHtml(rep.period) + '</div>';
    if (rep.cols && rep.cols.length) {
      h += '<table><thead><tr>' + rep.cols.map(function (c) { return '<th>' + escHtml(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
      (rep.rows || []).forEach(function (r) {
        h += '<tr>' + r.map(function (c) { return '<td>' + escHtml(c) + '</td>'; }).join('') + '</tr>';
      });
      if (rep.totals) h += '<tr class="tot">' + rep.totals.map(function (c) { return '<td>' + escHtml(c) + '</td>'; }).join('') + '</tr>';
      h += '</tbody></table>';
    }
    if (rep.note) h += '<div class="note">' + escHtml(rep.note) + '</div>';
    return h + '</section>';
  }

  function chartTableHtml() {
    var rows = (D.ACCOUNTS || []).map(function (a) {
      return '<tr><td>' + escHtml(a.code) + '</td><td>' + escHtml(a.name) + '</td><td>' + escHtml(ACC_TYPE_AR[a.type] || a.type) + '</td></tr>';
    }).join('');
    return '<section class="sec"><h2>دليل الحسابات</h2><table><thead><tr><th>الكود</th><th>الحساب</th><th>النوع</th></tr></thead><tbody>' + rows + '</tbody></table></section>';
  }

  function accountantHtml() {
    var day = today();
    var body = '';
    body += '<header class="cover"><h1>دفتر · ملف المحاسب</h1>'
      + '<div>الملف ده فيه كتب الحسابات كلها في مكان واحد: دليل الحسابات، دفتر اليومية، ميزان المراجعة، قائمة الدخل، المركز المالي، إقرار الضريبة، وأعمار الأطراف.</div>'
      + '<div class="meta">اتعمل في ' + escHtml(day) + ' · ' + S.entries.length + ' قيد · العملة: جنيه مصري</div></header>';
    body += chartTableHtml();
    ['journal', 'trial', 'income', 'balance'].forEach(function (k) {
      body += repTableHtml(buildReport(k, null, ''));
    });
    body += repTableHtml(buildReport('vat', null, ''));
    body += repTableHtml(buildReport('aging_detail', 'receivable', ''));
    body += repTableHtml(buildReport('aging_detail', 'payable', ''));
    body += repTableHtml(buildReport('closed', null, ''));
    var css = 'body{font-family:-apple-system,"Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif;'
      + 'margin:24px auto;max-width:900px;color:#22201c;background:#fff;line-height:1.6;padding:0 16px}'
      + 'h1{font-size:24px;margin:0 0 6px}h2{font-size:17px;margin:0 0 4px}'
      + '.cover{border-bottom:2px solid #4a5d3a;padding-bottom:12px;margin-bottom:20px}'
      + '.cover .meta{margin-top:8px;font-size:13px;color:#555}'
      + '.sec{margin:0 0 26px;page-break-inside:avoid}'
      + '.per{font-size:12px;color:#666;margin-bottom:6px}'
      + 'table{width:100%;border-collapse:collapse;font-size:13px;margin-top:4px}'
      + 'th,td{border-bottom:1px solid #e2ded6;padding:6px 8px;text-align:right;vertical-align:top}'
      + 'th{background:#f4f1ea;font-weight:600}'
      + 'tr.tot td{font-weight:700;border-top:2px solid #4a5d3a;background:#faf8f3}'
      + '.note{font-size:12px;color:#555;margin-top:6px}'
      + '@media print{body{margin:0;max-width:none}.sec{page-break-inside:avoid}tr{page-break-inside:avoid}}';
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
      + '<meta name="viewport" content="width=device-width, initial-scale=1">'
      + '<title>دفتر · ملف المحاسب · ' + escHtml(day) + '</title><style>' + css + '</style></head><body>'
      + body + '</body></html>';
  }

  function saveAccountantFile() {
    var day = today();
    var ok = downloadText('daftar-accountant-' + day + '.html', accountantHtml(), 'text/html;charset=utf-8');
    if (!ok) {
      push({ who: 'app', text: 'مش قادر أنزّل الملف على المتصفح ده.', sub: 'افتح دفتر على كروم أو سفاري وجرب تاني.' });
      return;
    }
    push({ who: 'app', text: 'جهزت ملف المحاسب: ملف واحد فيه كل حاجة.',
      sub: 'دليل الحسابات، دفتر اليومية، ميزان المراجعة، قائمة الدخل، المركز المالي، إقرار الضريبة، وأعمار العملاء والموردين. افتحه على أي متصفح، اطبعه أو ابعته للمحاسب زي ما هو.' });
  }

  function exportCsv(which) {
    var day = today();
    var made = [], fails = 0;
    if (which === 'chart' || which === 'all') { if (downloadText('daftar-chart-' + day + '.csv', csvChart())) made.push('دليل الحسابات'); else fails++; }
    if (which === 'journal' || which === 'all') { if (downloadText('daftar-journal-' + day + '.csv', csvJournal())) made.push('دفتر اليومية'); else fails++; }
    if (which === 'trial' || which === 'all') { if (downloadText('daftar-trial-' + day + '.csv', csvTrial())) made.push('ميزان المراجعة'); else fails++; }
    if (!made.length) {
      push({ who: 'app', text: 'مش قادر أنزّل الملفات على المتصفح ده.', sub: 'جرّب من كروم أو سفاري.' });
      return;
    }
    push({ who: 'app', text: 'نزّلت ' + made.join(' و') + '.',
      sub: (which === 'all' ? 'المتصفح ممكن يسألك تسمح بتنزيل أكتر من ملف، اختار السماح. ' : '') +
        'الملفات بترميز UTF-8 وتفتح في إكسل.' });
  }

  /* ---------- قائمة التدفقات النقدية (تشغيل / استثمار / تمويل) ---------- */
  var EXP_ROLES = ['exp_rent', 'exp_utilities', 'exp_phone', 'exp_salaries', 'exp_insurance', 'exp_fuel',
    'exp_transport', 'exp_maint', 'exp_ads', 'exp_office', 'exp_hospitality', 'exp_bank', 'exp_dep',
    'exp_clean', 'exp_guard', 'exp_buffet', 'exp_commission', 'exp_tax', 'exp_other', 'disc_received',
    'sal_accrued', 'ins_accrued', 'prepaid'];

  var CF_SECTIONS = [
    { key: 'op', label: 'أنشطة التشغيل', items: [
      { label: 'تحصيلات من العملاء ومبيعات نقدية', roles: ['receivable', 'revenue', 'sales_return', 'other_income', 'discount'] },
      { label: 'مدفوعات للموردين ومشتريات', roles: ['payable', 'purchases', 'cogs', 'purch_return', 'inventory'] },
      { label: 'مصروفات مدفوعة', roles: EXP_ROLES },
      { label: 'ضريبة القيمة المضافة', roles: ['vat', 'vat_in'] },
      { label: 'سلف وعهد موظفين', roles: ['emp_loan', 'custody'] }
    ] },
    { key: 'inv', label: 'أنشطة الاستثمار', items: [
      { label: 'شراء وبيع أصول ثابتة', roles: ['fixed', 'acc_dep'] }
    ] },
    { key: 'fin', label: 'أنشطة التمويل', items: [
      { label: 'رأس المال والمسحوبات', roles: ['capital', 'drawings', 'retained', 'opening'] },
      { label: 'قروض ودائنون', roles: ['loan', 'other_payable'] }
    ] }
  ];

  function cfRoleSection(role) {
    for (var i = 0; i < CF_SECTIONS.length; i++) {
      for (var j = 0; j < CF_SECTIONS[i].items.length; j++) {
        if (CF_SECTIONS[i].items[j].roles.indexOf(role) >= 0) return { sec: CF_SECTIONS[i].key, item: j };
      }
    }
    return null;
  }

  function cfMoney(n) { return n < 0 ? ('(' + D.money(-n) + ')') : D.money(n); }

  function cashOf(e) {
    var n = 0;
    (e.lines || []).forEach(function (l) {
      if (l.role === 'cash' || l.role === 'bank') n = D.round2(n + (l.debit || 0) - (l.credit || 0));
    });
    return n;
  }

  function cashFlow(from, to) {
    var acc = {};
    CF_SECTIONS.forEach(function (sec) {
      acc[sec.key] = { inn: 0, out: 0, items: sec.items.map(function (it) { return { inn: 0, out: 0 }; }) };
    });
    var opening = 0, net = 0;
    S.entries.forEach(function (e) {
      var c = cashOf(e);
      if (!c) return;
      if (from && String(e.date) < String(from)) { opening = D.round2(opening + c); return; }
      if (to && String(e.date) > to) return;
      net = D.round2(net + c);
      var hit = null;
      (e.lines || []).forEach(function (l) {
        if (hit || l.role === 'cash' || l.role === 'bank') return;
        var h = cfRoleSection(l.role);
        if (h) hit = h;
      });
      if (!hit) hit = { sec: 'op', item: 2 };
      var bucket = acc[hit.sec];
      if (c > 0) { bucket.inn = D.round2(bucket.inn + c); bucket.items[hit.item].inn = D.round2(bucket.items[hit.item].inn + c); }
      else { bucket.out = D.round2(bucket.out + (-c)); bucket.items[hit.item].out = D.round2(bucket.items[hit.item].out + (-c)); }
    });
    var rows = [], netOp = 0, netInv = 0, netFin = 0;
    CF_SECTIONS.forEach(function (sec) {
      var b = acc[sec.key];
      var secNet = D.round2(b.inn - b.out);
      if (!b.inn && !b.out) return;
      rows.push(['— ' + sec.label + ' —', '', '', '']);
      sec.items.forEach(function (it, i) {
        var x = b.items[i];
        if (!x.inn && !x.out) return;
        rows.push([it.label, x.inn ? D.money(x.inn) : '', x.out ? D.money(x.out) : '', cfMoney(D.round2(x.inn - x.out))]);
      });
      rows.push(['إجمالي ' + sec.label, b.inn ? D.money(b.inn) : '', b.out ? D.money(b.out) : '', cfMoney(secNet)]);
      if (sec.key === 'op') netOp = secNet;
      if (sec.key === 'inv') netInv = secNet;
      if (sec.key === 'fin') netFin = secNet;
    });
    return { rows: rows, net: net, opening: opening, closing: D.round2(opening + net),
      netOp: netOp, netInv: netInv, netFin: netFin };
  }

  /* ---------- المصروفات المقدمة وإطفاؤها ---------- */
  function prepaidsReady() { if (!Array.isArray(S.prepaids)) S.prepaids = []; return S.prepaids; }

  function prepaidMonthly(x) {
    var months = x.months > 0 ? x.months : 0;
    if (!months) return 0;
    return D.round2((x.total || 0) / months);
  }
  function prepaidUsed(x) { return D.round2(prepaidMonthly(x) * (x.runs || []).length); }
  function prepaidLeft(x) { return D.round2(Math.max(0, (x.total || 0) - prepaidUsed(x))); }

  function parsePrepaid(text) {
    var t = D.norm(text || '');
    var m = t.match(/(?:مصروف مقدم|مدفوع مقدما|مقدم)\s+([\u0600-\u06FF\s]{2,25}?)\s*(?:بـ|ب)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:علي|على|لمده|مده)?\s*(\d{1,3})\s*(شهر|شهور|سنه|سنين)/);
    if (!m) {
      push({ who: 'app', text: 'قوللي المصروف المقدم كده: «مصروف مقدم تأمين 12000 على 12 شهر».' });
      return;
    }
    var name = m[1].replace(/\s+/g, ' ').trim();
    var total = parseFloat(String(m[2]).replace(/,/g, ''));
    var months = parseInt(m[3], 10) * (/(سنه|سنين)/.test(m[4]) ? 12 : 1);
    if (!(total > 0) || !(months > 0)) {
      push({ who: 'app', text: 'محتاج المبلغ وعدد الشهور صح.' });
      return;
    }
    var role = D.guessRole(name), acc = null;
    (D.ACCOUNTS || []).forEach(function (a) { if (a.role === role) acc = a; });
    if (!acc || acc.type !== 'expense') role = 'exp_other';
    var method = /بنك|تحويل|فيزا|انستاباي/.test(t) ? 'bank' : 'cash';
    var lines = [{ role: 'prepaid', party: null, debit: total, credit: 0 },
                 { role: method, party: null, debit: 0, credit: total }];
    present({ kind: 'prepaid', amount: total, lines: lines, text: text, date: today(), party: null,
      prepaid: { name: name, total: total, months: months, expRole: role } });
  }

  function registerPrepaid(p) {
    if (!p || !p.prepaid) return null;
    prepaidsReady();
    var x = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: p.prepaid.name, total: D.round2(p.prepaid.total), months: p.prepaid.months,
      expRole: p.prepaid.expRole || 'exp_other', startMonth: monthKey(today()), runs: [] };
    S.prepaids.push(x);
    save();
    return x;
  }

  function askAmortize(key) {
    prepaidsReady();
    if (!S.prepaids.length) {
      push({ who: 'app', text: 'لسه مفيش مصروفات مقدمة مسجلة.',
        sub: 'قول مثلاً: «مصروف مقدم تأمين 12000 على 12 شهر» وأنا أطفيه كل شهر.' });
      return;
    }
    var pending = S.prepaids.filter(function (x) {
      return (x.runs || []).indexOf(key) < 0 && prepaidLeft(x) > 0;
    });
    if (!pending.length) {
      push({ who: 'app', text: 'مفيش إطفاء مستحق لـ ' + monthLabel(key) + '.' });
      return;
    }
    var total = pending.reduce(function (n, x) { return D.round2(n + Math.min(prepaidMonthly(x), prepaidLeft(x))); }, 0);
    push({ who: 'app', type: 'q', qkind: 'amort', partial: { key: key },
      text: 'هطفّي ' + monthLabel(key) + ' لـ ' + pending.length + ' مصروف مقدم، بإجمالي ' + D.money(total) + '. أعمل كده؟',
      options: [{ label: 'أيوه اطفيه', act: 'doamort' }, { label: 'لأ، سيبه', act: 'keep' }] });
  }

  function runAmortization(key) {
    prepaidsReady();
    var made = [];
    var date = monthEnd(key);
    if (dateClosed(date)) return { blocked: true, key: key };
    S.prepaids.forEach(function (x) {
      if ((x.runs || []).indexOf(key) >= 0) return;
      if (x.startMonth && key < x.startMonth) return;
      var amt = prepaidMonthly(x);
      var left = prepaidLeft(x);
      if (amt > left) amt = left;
      if (!(amt > 0)) return;
      var e = D.makeEntry([{ role: x.expRole || 'exp_other', debit: amt }, { role: 'prepaid', credit: amt }],
        'إطفاء ' + x.name + ' · ' + monthLabel(key), date, { kind: 'prepaidExpense' });
      e.amort = { prepaidId: x.id, month: key };
      S.entries.push(e);
      logChange('add', e);
      x.runs = (x.runs || []).concat([key]);
      made.push({ name: x.name, amount: amt });
    });
    if (made.length) { save(); renderLog(); renderSum(); renderNums(); }
    return { made: made, key: key };
  }

  function prepaidCard() {
    prepaidsReady();
    if (!S.prepaids.length) {
      return { title: 'المصروفات المقدمة', period: 'لحد النهارده',
        cols: ['المصروف', 'الإجمالي', 'اتطفّي', 'الباقي', 'شهور باقية'], rows: [],
        note: 'لسه مفيش مصروفات مقدمة.' };
    }
    var rows = S.prepaids.map(function (x) {
      var used = prepaidUsed(x);
      var monthsLeft = Math.max(0, (x.months || 0) - (x.runs || []).length);
      return [x.name, D.money(x.total), D.money(used), D.money(prepaidLeft(x)), String(monthsLeft)];
    });
    var left = S.prepaids.reduce(function (n, x) { return D.round2(n + prepaidLeft(x)); }, 0);
    return { title: 'المصروفات المقدمة', period: 'لحد النهارده',
      cols: ['المصروف', 'الإجمالي', 'اتطفّي', 'الباقي', 'شهور باقية'], rows: rows,
      totals: ['الباقي غير مطفأ', D.money(left)] };
  }

  /* ---------- تصحيح سريع: «ده أصل» ---------- */
  function lastPurchaseEntry() {
    var out = null;
    S.entries.forEach(function (e) {
      if (e.kind === 'purchase' && (e.lines || []).some(function (l) { return l.role === 'purchases'; })) out = e;
    });
    return out;
  }

  function markAsAsset() {
    var e = lastPurchaseEntry();
    if (!e) {
      push({ who: 'app', text: 'مفيش شراء قريب أحوّله لأصل.',
        sub: 'لو المشترى أصل، اكتبه من الأول: «اشتريت ماكينة بـ60000».' });
      return;
    }
    var cost = 0;
    e.lines.forEach(function (l) {
      if (l.role === 'purchases') { cost = D.round2(cost + (l.debit || 0)); l.role = 'fixed'; }
    });
    e.asset = true;
    logChange('edit', e);
    save();
    var nm = assetNameOf(e.memo || '') || 'الأصل';
    var a = registerAsset(nm, cost, 0, 0, e.date);
    S.awaiting = { field: 'assetLife', partial: { assetId: a.id, name: nm } };
    renderLog(); renderSum(); renderNums();
    push({ who: 'app', text: 'حولته لأصول ثابتة: ' + nm + ' بـ' + D.money(cost) + '.' });
    push({ who: 'app', text: nm + ' عمرها كام سنة؟' });
  }

  /* ---------- الأصول الثابتة والإهلاك ---------- */
  function assetsReady() { if (!Array.isArray(S.assets)) S.assets = []; return S.assets; }

  function monthKey(d) {
    var x = new Date(d);
    return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2);
  }
  function monthEnd(key) {
    var y = parseInt(key.slice(0, 4), 10), m = parseInt(key.slice(5, 7), 10);
    var last = new Date(y, m, 0);
    return last.getFullYear() + '-' + ('0' + (last.getMonth() + 1)).slice(-2) + '-' + ('0' + last.getDate()).slice(-2);
  }
  function monthLabel(key) { return 'شهر ' + parseInt(key.slice(5, 7), 10) + '/' + key.slice(0, 4); }

  function assetMonthly(a) {
    var base = D.round2((a.cost || 0) - (a.salvage || 0));
    if (base <= 0) return 0;
    if (!(a.lifeMonths > 0)) return 0;      // من غير عمر = من غير إهلاك لحد ما يحدده
    return D.round2(base / a.lifeMonths);
  }
  function assetAccum(a) {
    var months = (a.runs || []).length;
    var cap = D.round2((a.cost || 0) - (a.salvage || 0));
    return D.round2(Math.min(cap, assetMonthly(a) * months));
  }

  function assetNameOf(text) {
    var t = D.norm(text || '');
    var m = t.match(/(?:اشتريت|جبت|شريت|اشترينا|شترينا)\s+([\u0600-\u06FF]{3,20})/);
    var stop = /^(بضاعه|بضاعة|مخزون|اصول|اصل|شويه|حاجه|حاجات|مشتريات|اجهزه|ادوات)$/;
    if (m && !stop.test(m[1])) return m[1];
    var m2 = t.match(/([\u0600-\u06FF]{3,20})\s+بـ?\s*\d/);
    if (m2 && !stop.test(m2[1])) return m2[1];
    return null;
  }

  function answerAssetLife(text) {
    var a = S.awaiting && S.awaiting.partial;
    S.awaiting = null;
    var asset = null;
    assetsReady().forEach(function (x) { if (a && x.id === a.assetId) asset = x; });
    if (!asset) return;
    var t = D.norm(text || '');
    var months = null;
    var mm = t.match(/(\d{1,3})\s*(شهر|شهور)/);
    var my = t.match(/(\d{1,2})\s*(سنه|سنين|عام)/);
    if (mm) months = parseInt(mm[1], 10);
    else if (my) months = parseInt(my[1], 10) * 12;
    if (months && months > 0) {
      asset.lifeMonths = months;
      save();
      push({ who: 'app', text: 'تمام، ' + asset.name + ' عمرها ' + months + ' شهر، وإهلاكها ' + D.money(assetMonthly(asset)) + ' في الشهر.',
        sub: 'اكتب «اهلاك الشهر» كل شهر وأنا أسجله.' });
      return;
    }
    save();
    push({ who: 'app', text: 'سجلتها من غير إهلاك، قوللي عمرها وأنا أظبطها.' });
  }

  function registerAsset(name, cost, lifeMonths, salvage, startDate) {
    assetsReady();
    var a = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name, cost: D.round2(cost), lifeMonths: lifeMonths, salvage: D.round2(salvage || 0),
      startDate: startDate || today(), runs: [] };
    S.assets.push(a);
    save();
    return a;
  }

  function runDepreciation(key) {
    assetsReady();
    var made = [], skipped = 0;
    var date = monthEnd(key);
    if (dateClosed(date)) return { blocked: true, key: key };
    S.assets.forEach(function (a) {
      if ((a.startDate || '') > date) { skipped++; return; }
      if ((a.runs || []).indexOf(key) >= 0) { skipped++; return; }
      var amt = assetMonthly(a);
      if (!(amt > 0)) { skipped++; return; }
      var cap = D.round2((a.cost || 0) - (a.salvage || 0));
      if (assetAccum(a) + amt > cap) amt = D.round2(cap - assetAccum(a));
      if (!(amt > 0)) { skipped++; return; }
      var e = D.makeEntry([{ role: 'exp_dep', debit: amt }, { role: 'acc_dep', credit: amt }],
        'إهلاك ' + a.name + ' · ' + monthLabel(key), date, { kind: 'depreciation' });
      e.dep = { assetId: a.id, month: key };
      S.entries.push(e);
      logChange('add', e);
      a.runs = (a.runs || []).concat([key]);
      made.push({ name: a.name, amount: amt });
    });
    if (made.length) { save(); renderLog(); renderSum(); renderNums(); }
    return { made: made, skipped: skipped, key: key };
  }

  function askDepreciation(key) {
    assetsReady();
    if (!S.assets.length) {
      push({ who: 'app', text: 'لسه مفيش أصول مسجلة عندي.',
        sub: 'قول مثلاً: «أصل ماكينة 50000 عمرها 5 سنين» وأنا أحسب الإهلاك كل شهر.' });
      return;
    }
    var pending = S.assets.filter(function (a) { return (a.runs || []).indexOf(key) < 0 && assetMonthly(a) > 0; });
    var noLife = S.assets.filter(function (a) { return !(a.lifeMonths > 0); });
    if (!pending.length) {
      push({ who: 'app', text: 'مفيش إهلاك مستحق لـ ' + monthLabel(key) + '.',
        sub: noLife.length ? ('وفي ' + noLife.length + ' أصل من غير عمر، فمفيش إهلاك ليه لحد ما تقوللي عمره.') : '' });
      return;
    }
    var total = pending.reduce(function (n, a) { return D.round2(n + assetMonthly(a)); }, 0);
    push({ who: 'app', type: 'q', qkind: 'dep', partial: { key: key },
      text: 'هسجل إهلاك ' + monthLabel(key) + ' لـ ' + pending.length + ' أصل، بإجمالي ' + D.money(total) + '. أعمل كده؟',
      options: [{ label: 'أيوه سجله', act: 'dodep' }, { label: 'لأ، سيبه', act: 'keep' }] });
  }

  function assetsCard() {
    assetsReady();
    if (!S.assets.length) {
      return { title: 'الأصول', period: 'لحد النهارده', cols: ['الأصل', 'التكلفة', 'مجمع الإهلاك', 'القيمة الدفترية'],
        rows: [], note: 'لسه مفيش أصول مسجلة.' };
    }
    var rows = S.assets.map(function (a) {
      var acc = assetAccum(a);
      return [a.name, D.money(a.cost), D.money(acc), D.money(D.round2(a.cost - acc))];
    });
    var tot = S.assets.reduce(function (n, a) { return D.round2(n + assetAccum(a)); }, 0);
    var noLife = S.assets.filter(function (a) { return !(a.lifeMonths > 0); });
    return { title: 'الأصول', period: 'لحد النهارده',
      cols: ['الأصل', 'التكلفة', 'مجمع الإهلاك', 'القيمة الدفترية'], rows: rows,
      totals: ['إجمالي مجمع الإهلاك', D.money(tot)],
      note: noLife.length ? ('في ' + noLife.length + ' أصل من غير عمر، فمفيش إهلاك ليه. قوللي عمره وأنا أظبطه.') : '' };
  }


  /* ---------- قيد يدوي متعدد السطور ---------- */
  var SIDE_W = { 'مدين': 'dr', 'دائن': 'cr', 'داين': 'cr' };

  function parseManualEntry(text) {
    var t = D.norm(text || '');
    var t2 = t.replace(/\s*(و?(?:مدين|دائن|داين))\s+/g, ' | $1 ');
    var segs = t2.split('|').map(function (x) { return x.trim(); }).filter(Boolean);
    var parts = [];
    segs.forEach(function (seg) {
      var sideM = seg.match(/(مدين|دائن|داين)/);
      if (!sideM) return;
      var amtM = seg.match(/(\d[\d,]*(?:\.\d+)?)/);
      if (!amtM) return;
      var name = seg
        .replace(/(مدين|دائن|داين)/g, ' ')
        .replace(/\d[\d,]*(?:\.\d+)?/g, ' ')
        .replace(/(^|\s)(قيد|القيد|بـ|ب)(\s|$)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      var amt = parseFloat(String(amtM[1]).replace(/,/g, ''));
      if (!name || !(amt > 0)) return;
      parts.push({ name: name, amount: amt, side: SIDE_W[sideM[1]] });
    });
    if (parts.length < 2) {
      push({ who: 'app', text: 'محتاج سطرين على الأقل: حساب ومبلغ وكلمة مدين أو دائن.',
        sub: 'مثال: «قيد مدين كاش 1000 ودائن إيرادات أخرى 1000».' });
      return;
    }
    var lines = [], unknown = [];
    parts.forEach(function (x) {
      var role = D.guessRole(x.name);
      if (!role) { unknown.push(x.name); return; }
      lines.push({ role: role, party: null,
        debit: x.side === 'dr' ? x.amount : 0,
        credit: x.side === 'cr' ? x.amount : 0 });
    });
    if (unknown.length) {
      push({ who: 'app', text: 'مش عارف حساب «' + unknown[0] + '».',
        sub: 'اكتبه باسم من دليل الحسابات، زي «كاش» أو «إيرادات أخرى».' });
      return;
    }
    var dr = D.round2(lines.reduce(function (a, l) { return a + (l.debit || 0); }, 0));
    var cr = D.round2(lines.reduce(function (a, l) { return a + (l.credit || 0); }, 0));
    if (Math.abs(dr - cr) > 0.004) {
      push({ who: 'app', text: 'القيد مش متوازن: مدين ' + D.money(dr) + ' ودائن ' + D.money(cr) + '.',
        sub: 'الفرق ' + D.money(Math.abs(dr - cr)) + '. عدّل السطور وأنا أسجله.' });
      return;
    }
    present({ kind: 'manual', amount: dr, lines: lines, text: text, date: today(), party: null });
  }

  /* ---------- إقفال السنة ---------- */
  function askClose(year) {
    var c = D.closeYear(S.entries, year);
    if (!c) { push({ who: 'app', text: 'مفيش حركة في سنة ' + year + ' أقفلها.' }); return; }
    var net = c.net;
    var what = net >= 0 ? ('صافي الربح ' + D.money(net)) : ('صافي الخسارة ' + D.money(-net));
    push({ who: 'app', type: 'q', qkind: 'close', partial: { year: c.year, lines: c.lines },
      text: 'هقفل سنة ' + c.year + ' وأنقل ' + what + ' على «أرباح محتجزة». أعمل كده؟',
      options: [{ label: 'أيوه اقفل', act: 'doclose' }, { label: 'لأ، سيبها', act: 'keep' }] });
  }

  function doClose(m) {
    var year = m.partial.year, lines = m.partial.lines;
    var e = D.makeEntry(lines, 'إقفال سنة ' + year, year + '-12-31', { kind: 'closing' });
    e.closing = true;
    S.entries.push(e);
    logChange('close', e);
    if (S.closedYears.indexOf(year) < 0) S.closedYears.push(year);
    m.text = 'سنة ' + year + ' اتقفلت.';
    m.sub = 'أي قيد جديد بتاريخ جوه السنة دي هيتوقف لحد ما تقول «افتح سنة ' + year + '».';
    m.options = [];
    save();
    renderLog(); renderSum(); renderNums();
  }

  function reopenYear(year) {
    var idx = -1;
    S.entries.forEach(function (x, i) { if (x.closing && String(x.date).slice(0, 4) === String(year)) idx = i; });
    if (idx >= 0) {
      var e = S.entries[idx];
      logChange('reopen', e);
      S.entries.splice(idx, 1);
    }
    S.closedYears = S.closedYears.filter(function (y) { return String(y) !== String(year); });
    save();
    renderLog(); renderSum(); renderNums();
    push({ who: 'app', text: 'سنة ' + year + ' اتفتحت تاني، وقيد الإقفال اتشال.',
      sub: idx >= 0 ? '' : 'مفيش قيد إقفال كنت لاقيه، بس السنة بقت مفتوحة.' });
  }

  /* ---------- إقفال شهر ---------- */
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو', 'يوليو', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'];

  function monthFromText(nt) {
    var now = new Date();
    if (/الشهر اللي فات|الشهر السابق|شهر فات|الشهر الماضي|الشهر اللي عدي/.test(nt)) {
      return monthKey(new Date(now.getFullYear(), now.getMonth(), 0));
    }
    if (/الشهر ده|الشهر الحالي|هذا الشهر/.test(nt)) return monthKey(now);
    var ym = nt.match(/(\d{1,2})\s*[\/\-]\s*(\d{4})/);
    if (ym) {
      var m1 = parseInt(ym[1], 10), y1 = parseInt(ym[2], 10);
      if (m1 >= 1 && m1 <= 12) return y1 + '-' + ('0' + m1).slice(-2);
    }
    var yOnly = nt.match(/(?:سنه|عام)\s*(\d{4})/);
    var nmIdx = 0;
    AR_MONTHS.forEach(function (nm, i) { if (!nmIdx && nt.indexOf(nm) >= 0) nmIdx = i + 1; });
    if (nmIdx) {
      var yr = yOnly ? parseInt(yOnly[1], 10) : now.getFullYear();
      return yr + '-' + ('0' + nmIdx).slice(-2);
    }
    var num = nt.match(/شهر\s*(\d{1,2})(?:\s*(\d{4}))?/);
    if (num) {
      var m2 = parseInt(num[1], 10);
      if (m2 >= 1 && m2 <= 12) {
        var y2 = num[2] ? parseInt(num[2], 10) : (yOnly ? parseInt(yOnly[1], 10) : now.getFullYear());
        if (!num[2] && !yOnly && m2 > (now.getMonth() + 1)) y2 = y2 - 1;
        return y2 + '-' + ('0' + m2).slice(-2);
      }
    }
    return null;
  }

  function askCloseMonth(key) {
    if (!key) {
      push({ who: 'app', text: 'أقفل شهر إيه؟', sub: 'اكتب مثلاً «اقفل شهر 11» أو «اقفل الشهر اللي فات».' });
      return;
    }
    if (monthClosed(key + '-01')) {
      push({ who: 'app', text: monthLabel(key) + ' مقفول أصلاً.', sub: 'لو عايز تفتحه، اكتب «افتح ' + monthLabel(key) + '».' });
      return;
    }
    var inMonth = S.entries.filter(function (x) { return monthKeyOf(x.date) === key; });
    if (!inMonth.length) { push({ who: 'app', text: 'مفيش حركة في ' + monthLabel(key) + ' أقفلها.' }); return; }
    var total = inMonth.reduce(function (a, x) { return a + entryAmount(x); }, 0);
    push({ who: 'app', type: 'q', qkind: 'closemonth', partial: { key: key },
      text: 'هقفل ' + monthLabel(key) + ' بعد ' + inMonth.length + ' قيد بإجمالي ' + D.money(total) + '. مش هينفع أسجل فيه قيد جديد بعد كده. أعمل كده؟',
      options: [{ label: 'أيوه اقفله', act: 'doclosemonth' }, { label: 'لأ، سيبه', act: 'keep' }] });
  }

  function doCloseMonth(m) {
    var key = m.partial.key;
    if (S.closedMonths.indexOf(key) < 0) S.closedMonths.push(key);
    S.closedMonths = cleanMonths(S.closedMonths);
    m.text = monthLabel(key) + ' اتقفل.';
    m.sub = 'أي قيد جديد بتاريخ جوه الشهر ده هيتوقف لحد ما تقول «افتح ' + monthLabel(key) + '».';
    m.options = [];
    save(); renderLog(); renderSum(); renderNums();
  }

  function reopenMonth(key) {
    if (!key) { push({ who: 'app', text: 'أفتح شهر إيه؟', sub: 'اكتب مثلاً «افتح شهر 11».' }); return; }
    var had = monthClosed(key + '-01');
    S.closedMonths = S.closedMonths.filter(function (x) { return String(x) !== key; });
    save(); renderLog(); renderSum(); renderNums();
    if (had) push({ who: 'app', text: monthLabel(key) + ' اتفتح تاني.', sub: 'تقدر تسجل فيه قيود من دلوقتي.' });
    else push({ who: 'app', text: monthLabel(key) + ' كان مفتوح أصلاً.', sub: 'مفيش حاجة اتغيرت.' });
  }

  /* ---------- سجل التغييرات والحذف ---------- */
  function logChange(action, e) {
    if (!e) return;
    S.changes.unshift({ ts: Date.now(), action: action, id: e.id, memo: e.memo || '', amount: entryAmount(e),
      lines: (e.lines || []).map(function (l) { return { role: l.role, party: l.party || null, debit: l.debit || 0, credit: l.credit || 0 }; }) });
  }

  function findEntryIndex(id) {
    var idx = -1;
    S.entries.forEach(function (x, i) { if (x.id === id) idx = i; });
    return idx;
  }

  function askDelete(entryId, chatIndex) {
    var idx = findEntryIndex(entryId);
    var e = idx >= 0 ? S.entries[idx] : null;
    var what = e ? ('«' + (e.memo || 'قيد') + '» بمبلغ ' + D.money(entryAmount(e))) : 'القيد ده';
    var m = { who: 'app', type: 'q', qkind: 'del', partial: { entryId: entryId, chatIndex: chatIndex }, text: 'أحذف ' + what + '؟' };
    m.options = [{ label: 'أيوه احذفه', act: 'del' }, { label: 'لأ، سيبه', act: 'keep' }];
    push(m);
  }

  function removeEntry(entryId, chatIndex) {
    var idx = findEntryIndex(entryId);
    if (idx < 0) return;
    var e = S.entries[idx];
    logChange('delete', e);
    S.entries.splice(idx, 1);
    var m = chatIndex == null ? null : S.chat[chatIndex];
    if (m && m.entryId === entryId) m.status = 'deleted';
    save();
    renderLog(); renderSum(); renderNums();
    push({ who: 'app', type: 'q', qkind: 'undo', partial: {}, text: 'اتحذف القيد، والأرقام اتحدثت.', sub: 'لو ده بالغلط، دوس «رجّع القيد».',
      options: [{ label: 'رجّع القيد', act: 'restore', entry: e, index: idx }] });
  }

  function restoreEntry(entry, index, msg) {
    if (!entry) return;
    var at = typeof index === 'number' ? Math.min(index, S.entries.length) : S.entries.length;
    S.entries.splice(at, 0, entry);
    logChange('restore', entry);
    S.chat.forEach(function (x) {
      if (x.type === 'card' && x.entryId === entry.id && x.status === 'deleted') x.status = 'done';
    });
    if (msg) { msg.options = []; msg.sub = 'اترجّع القيد.'; }
    save();
    renderLog(); renderSum(); renderNums();
    push({ who: 'app', text: 'رجّع القيد تاني، والأرقام رجعت زي ما كانت.' });
  }

  function auditCard() {
    var rows = S.changes.map(function (c) {
      var d = new Date(c.ts);
      var p2 = function (x) { return (x < 10 ? '0' : '') + x; };
      var when = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
      var act = c.action === 'delete' ? 'حذف' : (c.action === 'edit' ? 'تعديل'
        : (c.action === 'restore' ? 'ترجيع' : (c.action === 'close' ? 'إقفال' : (c.action === 'reopen' ? 'فتح سنة' : 'تسجيل'))));
      return [when, act, c.memo || 'قيد', D.money(c.amount)];
    });
    return { title: 'سجل التدقيق', period: rows.length + ' حركة', cols: ['الوقت', 'الحركة', 'القيد', 'المبلغ'],
      rows: rows, note: rows.length ? '' : 'لسه مفيش حركات.' };
  }

  function changesCard() {
    var rows = S.changes.slice(0, 30).map(function (c) {
      var d = new Date(c.ts);
      var p2 = function (x) { return (x < 10 ? '0' : '') + x; };
      var when = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
      var act = c.action === 'delete' ? 'حذف' : (c.action === 'edit' ? 'تعديل'
        : (c.action === 'restore' ? 'ترجيع' : 'تسجيل'));
      return [when, act, c.memo || 'قيد', D.money(c.amount)];
    });
    return { title: 'آخر التغييرات', period: rows.length ? ('آخر ' + rows.length + ' حركة') : 'لسه مفيش حاجة',
      cols: ['الوقت', 'الحركة', 'القيد', 'المبلغ'], rows: rows, note: rows.length ? '' : 'لسه مفيش تغييرات.' };
  }

  function init() {
    load();
    seed();
    try { D.setRemoteEngine(remoteUnderstand); } catch (e) {}
    if (STORE.loadNote) push({ who: 'app', text: STORE.loadNote });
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
    $('tab-acc').onclick = function () { setTab('acc'); };
    $('a-save').onclick = saveAcc;
    $('a-cancel').onclick = closeAcc;
    $('a-off').onclick = toggleAcc;
    $('acc-wrap').addEventListener('click', function (ev) { if (ev.target === $('acc-wrap')) closeAcc(); });
    $('f-save').onclick = saveSheet;
    $('f-cancel').onclick = closeSheet;
    loadVat();
    loadCustom();
    loadAccState();
    $('gear').onclick = openVat;
    $('s-save').onclick = saveVat;
    $('s-cancel').onclick = function () { $('set-wrap').classList.remove('on'); };
    $('sheet-wrap').addEventListener('click', function (ev) { if (ev.target === $('sheet-wrap')) closeSheet(); });
    $('p-close').onclick = closePrint;
    $('p-do').onclick = function () { window.print(); };
    $('p-add').onclick = addItem;
    $('p-a4').onclick = function () { setPaper('a4'); };
    $('p-a5').onclick = function () { setPaper('a5'); };
    setPaper('a4');
    window.addEventListener('resize', function () { if ($('print-wrap').classList.contains('on')) fitDoc(); });
    window.addEventListener('resize', function () { if (!$('view-nums').classList.contains('hidden')) renderNums(); });
  }

  document.addEventListener('DOMContentLoaded', init);
  window.DAFTAR_APP = { submit: submit, state: S, confirmCard: confirmCard, modelEnabled: modelEnabled, askClose: askClose, reopenYear: reopenYear, askCloseMonth: askCloseMonth, doCloseMonth: doCloseMonth, reopenMonth: reopenMonth, monthFromText: monthFromText, monthClosed: monthClosed, dateClosed: dateClosed, askDepreciation: askDepreciation, runDepreciation: runDepreciation, assetsCard: assetsCard, itemsCard: itemsCard, markAsAsset: markAsAsset, auditCard: auditCard, parsePrepaid: parsePrepaid, runAmortization: runAmortization, prepaidCard: prepaidCard, cashFlow: cashFlow, exportCsv: exportCsv, stockMode: stockMode, chequeParse: chequeParse, bankRecon: bankRecon, bankReconCard: bankReconCard, chequeReport: chequeReport, setStockMode: setStockMode, csvChart: csvChart, csvJournal: csvJournal, csvTrial: csvTrial, parseManualEntry: parseManualEntry, accountantHtml: accountantHtml, saveAccountantFile: saveAccountantFile, trackStock: trackStock, answerAssetLife: answerAssetLife, askInvoice: askInvoice, exportPayload: exportPayload, readImport: readImport, exportBooks: exportBooks, periodOf: periodOf, buildReport: buildReport };
})();
