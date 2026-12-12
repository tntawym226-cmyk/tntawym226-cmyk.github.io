/* TANTAWE POS — boot, the lock, the shell, and the sale flow. */
(function () {
  'use strict';
  var P = window.POS, H = window.H, esc = H.esc, money = H.money, icon = H.icon;
  var S = null;
  var DEMO = !!P.DEMO;

  window.UI = {
    cart: [], orderDisc: 0, view: 'sale', openCart: false,
    saleQ: '', prodQ: '', prodCat: '', saleNoQ: '', salesMode: 'today',
    reportDay: P.dayKey()
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------------- toast ---------------- */
  function toast(msg, kind) {
    var box = $('#toasts');
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .3s';
      el.style.opacity = '0';
      setTimeout(function () { el.remove(); }, 320);
    }, kind === 'bad' ? 3600 : 2200);
  }

  /* ---------------- sheets ---------------- */
  function sheetHtml(title, body, foot, opts) {
    opts = opts || {};
    return '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="sheet-head"><h3>' + title + '</h3>' +
      '<button class="icon-btn" data-act="sheet-close" aria-label="إغلاق">' + icon('x', 18) + '</button></div>' +
      '<div class="sheet-body">' + body + '</div>' +
      (foot ? '<div class="sheet-foot">' + foot + '</div>' : '') + '</div>';
  }
  function sheet(inner) {
    var sc = $('#scrim');
    sc.className = 'scrim';
    sc.setAttribute('data-act', 'sheet-close');
    sc.innerHTML = inner;
  }
  function closeSheet() {
    var sc = $('#scrim');
    sc.className = '';
    sc.innerHTML = '';
    sc.removeAttribute('data-act');
  }

  /* ---------------- gate ---------------- */
  function showGate(html) {
    var g = $('#gate');
    $('#app').hidden = true;
    g.hidden = false;
    g.innerHTML = '<div class="gate-card">' + html + '</div>';
  }

  function setupHtml(msg) {
    return '<h1>كاشير</h1>' +
      '<p class="lead">برنامج كاشير بيشتغل على الجهاز ده من غير نت. اختار كود تدخله كل مرة يفتح البرنامج، والبيانات بتتحفظ مشفّرة بيه.</p>' +
      '<label class="field"><span>الكود (٦ أرقام على الأقل)</span>' +
      '<input class="pin-in" id="pin-a" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="••••••"></label>' +
      '<label class="field"><span>اكتب الكود تاني</span>' +
      '<input class="pin-in" id="pin-b" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="••••••"></label>' +
      '<p class="note" style="margin:-6px 0 0">٦ أرقام على الأقل — الأطول أأمن</p>' +
      '<div class="warnbox" style="margin:14px 0 18px">' + icon('alert', 18) +
      '<div>الكود ده مش محفوظ عند حد غيرك. خليه في مكان، وفي الشاشة اللي جاية هتلاقي كود استرجاع من ١٢ كلمة — ده اللي بيرجّعلك البيانات لو نسيت الكود.</div></div>' +
      '<div class="err" id="gate-err">' + esc(msg || '') + '</div>' +
      '<button class="btn primary block lg" data-act="setup-go">شغّل الكاشير</button>';
  }

  function recoveryScreen(words) {
    var last3 = words.slice(-3);
    showGate(
      '<h1>كود الاسترجاع</h1>' +
      '<p class="lead">دي الـ١٢ كلمة اللي هتفتح المحل لو نسيت الكود. اكتبهم على ورق دلوقتي — مش صورة على نفس الموبايل. لو ضاع الورق والكود، مفيش حد يرجّع البيانات، لا إحنا ولا غيرنا.</p>' +
      '<div class="rc-grid">' + words.map(function (w, i) {
        return '<span><b>' + (i + 1) + '</b>' + esc(w) + '</span>';
      }).join('') + '</div>' +
      '<div class="warnbox" style="margin:14px 0">' + icon('alert', 18) +
      '<div>مفيش استرجاع من عندنا. لو ضاع الكود والورقة، البيانات مش هتفتح.</div></div>' +
      '<label class="field"><span>اكتب آخر ٣ كلمات عشان تتأكد إنك كتبتهم</span>' +
      '<input class="input" id="rc-check" autocomplete="off" placeholder="' + esc(last3.join(' ')) + '"></label>' +
      '<label class="chk"><input type="checkbox" id="rc-ack"><span>حفظت الكلمات دي في مكان أمين</span></label>' +
      '<div class="err" id="gate-err"></div>' +
      '<button class="btn primary block lg" data-act="rc-done" data-last="' + esc(last3.join(' ')) + '">كتبتهم، ابدأ</button>');
  }

  function lockHtml(msg) {
    return '<h1>الكود</h1>' +
      '<p class="lead">ادخل الكود اللي اخترته أول مرة.</p>' +
      '<input class="pin-in" id="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8" placeholder="••••••">' +
      '<div class="err" id="gate-err">' + esc(msg || '') + '</div>' +
      '<div class="keypad">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) {
        return '<button data-act="pin-key" data-k="' + n + '">' + n + '</button>';
      }).join('') +
      '<button class="fn" data-act="pin-key" data-k="del">مسح</button>' +
      '<button data-act="pin-key" data-k="0">0</button>' +
      '<button class="fn" data-act="pin-key" data-k="go" style="color:var(--accent-strong);font-weight:700">فتح</button>' +
      '</div>' +
      '<button class="btn ghost block" style="margin-top:10px" data-act="rec-open">دخلت بكود الاسترجاع</button>' +
      '<button class="btn ghost block" style="margin-top:6px" data-act="forgot">نسيت الكود؟</button>';
  }

  function gateError(msg) {
    var e = $('#gate-err');
    if (e) e.textContent = msg;
  }

  function boot() {
    if (!P.hasCrypto()) {
      showGate('<h1>المتصفح ده قديم</h1><p class="lead">البرنامج محتاج متصفح حديث عشان يحمي البيانات. افتحه من كروم أو سفاري أو إيدج المحدثين.</p>');
      return;
    }
    if (DEMO) {
      if (!P.isSetup()) {
        if (sessionStorage.getItem('pos_demo_ok') === '1') {
          P.unlock('1234').then(enterApp).catch(function () { showGate(lockHtml()); });
          return;
        }
        showGate(lockHtml());
        return;
      }
      P.setup('1234').then(function () {
        S = P.state();
        if (!S.products.length) P.demoSeed();
        sessionStorage.setItem('pos_demo_ok', '1');
        enterApp();
      }).catch(function () { showGate(setupHtml('حصلت مشكلة في التجهيز، حدّث الصفحة.')); });
      return;
    }
    // isSetup() is true when no code has been chosen yet: first run asks for one
    if (P.isSetup()) showGate(setupHtml());
    else showGate(lockHtml());
  }

  function enterApp() {
    S = P.state();
    $('#gate').hidden = true;
    $('#gate').innerHTML = '';
    $('#app').hidden = false;
    renderShell();
    render();
    startIdle();
    try {
      if ('serviceWorker' in navigator && location.protocol === 'https:') {
        navigator.serviceWorker.register('/pos/sw.js', { scope: '/pos/' }).catch(function () {});
      }
    } catch (e) {}
    if (!DEMO && !S.products.length) setTimeout(onboard, 400);
  }

  function onboard() {
    sheet(sheetHtml('أول خطوتين', '<p class="note" style="margin-bottom:14px">عشان تبدأ تبيع محتاج حاجتين:</p>' +
      '<div class="kv"><span>١. ضيف أصنافك</span><b>الاسم والسعر</b></div>' +
      '<div class="kv"><span>٢. افتح وردية</span><b>النقدية في الدرج</b></div>' +
      '<p class="note" style="margin-top:14px">وبعدها امسح الباركود أو دوس على الصنف، واقبض.</p>',
      '<button class="btn" data-act="goto-products">ضيف أصناف</button>' +
      '<button class="btn primary" data-act="goto-shift">افتح وردية</button>'));
  }

  /* ---------------- shell ---------------- */
  // the cashier's mark: the same T geometry as the site, in the cashier's own gold,
  // drawn inline so it stays sharp and carries no background box
  var MARK = '<svg class="brand-mark" viewBox="0 0 512 512" aria-hidden="true" focusable="false">' +
    '<path fill="#FFFFFF" d="M 106 111 H 406 A 20 20 0 0 1 426 131 V 199 H 302 V 391 A 10 10 0 0 1 292 401 H 220 A 10 10 0 0 1 210 391 V 199 H 86 V 131 A 20 20 0 0 1 106 111 Z"/></svg>';

  var TABS = [
    ['sale', 'البيع', 'cart'],
    ['sales', 'الفواتير', 'receipt'],
    ['products', 'الأصناف', 'box'],
    ['shift', 'الوردية', 'clock'],
    ['reports', 'التقارير', 'chart'],
    ['settings', 'الإعدادات', 'gear']
  ];

  function renderShell() {
    var sh = P.currentShift();
    var s = S.settings;
    $('#top').innerHTML =
      '<div class="brand">' + MARK +
      '<div class="who"><b>' + esc(s.shop || 'كاشير') + '</b><span>' + (DEMO ? 'نسخة تجريبية' : 'بيانات على الجهاز') + '</span></div></div>' +
      '<div class="spacer"></div>' +
      (sh ? '<span class="shift-chip"><span class="dot"></span>وردية <b>#' + sh.no + '</b></span>' :
        '<span class="shift-chip off"><span class="dot"></span>مفيش وردية</span>') +
      '<button class="icon-btn" data-act="lock-now" aria-label="قفل">' + icon('lock', 18) + '</button>';
    $('#nav').innerHTML = TABS.map(function (t) {
      return '<a href="#' + t[0] + '" data-act="nav" data-view="' + t[0] + '" class="' + (UI.view === t[0] ? 'on' : '') + '">' +
        icon(t[2], 21) + '<span>' + t[1] + '</span></a>';
    }).join('');
  }

  function render(keepFocus) {
    var active = document.activeElement;
    var fid = active && active.id, sel = null;
    try { sel = active && active.selectionStart; } catch (e) {}
    var map = { sale: 'sale', sales: 'sales', products: 'products', shift: 'shift', reports: 'reports', settings: 'settings' };
    var fn = window.Views[map[UI.view] || 'sale'];
    $('#view').innerHTML = fn();
    $$('#nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-view') === UI.view); });
    if (keepFocus && fid) {
      var el = document.getElementById(fid);
      if (el) {
        el.focus();
        if (sel !== null) { try { el.setSelectionRange(sel, sel); } catch (e) {} }
      }
    }
    if (UI.view === 'sale') {
      var sc = document.getElementById('scan');
      if (sc && !keepFocus && window.innerWidth > 999) sc.focus();
    }
  }

  function go(v) {
    UI.view = v;
    if (v === 'reports') UI.reportDay = P.dayKey();
    render();
    $('#view').scrollTop = 0;
  }

  /* ---------------- idle lock ---------------- */
  var lastAct = Date.now();
  function bump() { lastAct = Date.now(); }
  function startIdle() {
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
      document.addEventListener(ev, bump, { passive: true });
    });
    setInterval(function () {
      if (!P.isUnlocked()) return;
      var mins = S && S.settings ? (S.settings.lockMinutes || 0) : 0;
      if (mins > 0 && Date.now() - lastAct > mins * 60000) lockNow();
    }, 20000);
  }

  function lockNow() {
    if (!P.isUnlocked()) return;
    P.saveNow().catch(function () {});
    P.lock();
    S = null;
    UI.cart = []; UI.orderDisc = 0; UI.openCart = false;
    closeSheet();
    showGate(lockHtml());
  }

  /* ---------------- cart ---------------- */
  function addToCart(pid, qty) {
    var p = P.findProduct(pid);
    if (!p) return;
    var line = UI.cart.filter(function (l) { return l.pid === pid; })[0];
    if (line) line.qty += qty;
    else UI.cart.push({
      pid: p.id, name: p.name, price: p.price, qty: qty,
      lineDisc: 0, taxable: p.taxable !== false, stock: p.stock
    });
    render();
  }

  function handleScan(raw) {
    var v = String(raw || '').trim();
    if (!v) return;
    var m = v.match(/^(\d{1,4})\s*\*\s*(.+)$/);
    var qty = 1, code = v;
    if (m) { qty = Math.max(1, parseInt(m[1], 10)); code = m[2].trim(); }
    var p = P.findProductByBarcode(code);
    if (!p) {
      var hits = S.products.filter(function (x) {
        return !x.archived && (x.name || '').indexOf(code) >= 0;
      });
      if (hits.length === 1) p = hits[0];
    }
    if (p) {
      addToCart(p.id, qty);
      UI.saleQ = '';
      render();
      return;
    }
    UI.saleQ = '';
    render();
    quickAdd(code);
  }

  function quickAdd(code) {
    sheet(sheetHtml('الصنف مش موجود',
      '<p class="note" style="margin-bottom:14px">مفيش صنف بالباركود <b class="num">' + esc(code) + '</b>. تضيفه دلوقتي؟</p>' +
      '<label class="field"><span>اسم الصنف</span><input class="input" id="qa-name" placeholder="مثال: أرز مصري ١ كجم"></label>' +
      '<div class="row" style="gap:10px"><label class="field grow"><span>السعر (ج.م)</span>' +
      '<input class="input num" id="qa-price" inputmode="decimal" placeholder="0.00"></label>' +
      '<label class="field grow"><span>الرصيد</span><input class="input num" id="qa-stock" inputmode="numeric" value="1"></label></div>' +
      '<input type="hidden" id="qa-code" value="' + esc(code) + '">',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="quick-add-save">ضيف وبيعه</button>'));
    setTimeout(function () { var e = $('#qa-name'); if (e) e.focus(); }, 50);
  }

  /* ---------------- pay ---------------- */
  var pay = { mode: 'cash', total: 0, cash: 0, card: 0, target: 'cash' };

  function openPay() {
    if (!UI.cart.length) return;
    var t = P.cartTotals(UI.cart, UI.orderDisc);
    pay = { mode: 'cash', total: t.total, cash: t.total, card: 0, target: 'cash' };
    sheet(sheetHtml('الدفع', payBody(), payFoot()));
    setTimeout(updatePay, 30);
  }

  function payBody() {
    return '<div class="pay-total"><div class="k">المطلوب</div><div class="v">' + money(pay.total) + '</div></div>' +
      '<div class="seg" id="pay-modes">' +
      '<button data-act="pay-mode" data-mode="cash" class="' + (pay.mode === 'cash' ? 'on' : '') + '">كاش</button>' +
      '<button data-act="pay-mode" data-mode="card" class="' + (pay.mode === 'card' ? 'on' : '') + '">فيزا</button>' +
      '<button data-act="pay-mode" data-mode="split" class="' + (pay.mode === 'split' ? 'on' : '') + '">مختلط</button>' +
      '</div>' +
      '<div id="pay-inputs" style="margin-top:14px">' + payInputs() + '</div>' +
      '<div class="change" id="pay-change"><span class="k">الباقي</span><span class="v" id="pay-change-v">0.00</span></div>' +
      '<div class="quick">' +
      '<button data-act="pay-exact">بالظبط</button>' +
      '<button data-act="pay-set" data-v="5000">50</button>' +
      '<button data-act="pay-set" data-v="10000">100</button>' +
      '<button data-act="pay-set" data-v="20000">200</button>' +
      '</div>' +
      '<div class="pad">' +
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(function (n) {
        return '<button data-act="pay-key" data-k="' + n + '">' + n + '</button>';
      }).join('') +
      '<button data-act="pay-key" data-k="00">00</button>' +
      '<button data-act="pay-key" data-k="0">0</button>' +
      '<button data-act="pay-key" data-k="del" aria-label="مسح">⌫</button>' +
      '</div>';
  }

  function payInputs() {
    if (pay.mode === 'card') {
      return '<div class="kv"><span>المبلغ على الفيزا</span><b>' + money(pay.total) + '</b></div>';
    }
    if (pay.mode === 'split') {
      return '<div class="row" style="gap:10px">' +
        '<label class="field grow" style="margin:0"><span>كاش</span>' +
        '<input class="input num" id="pay-cash" inputmode="decimal" value="' + money(pay.cash) + '" data-inp="pay-cash"></label>' +
        '<label class="field grow" style="margin:0"><span>فيزا</span>' +
        '<input class="input num" id="pay-card" inputmode="decimal" value="' + money(pay.card) + '" data-inp="pay-card"></label>' +
        '</div>';
    }
    return '<label class="field" style="margin:0"><span>المدفوع كاش</span>' +
      '<input class="input num" id="pay-cash" inputmode="decimal" style="height:56px;font-size:24px;font-weight:700;text-align:center" value="' + money(pay.cash) + '" data-inp="pay-cash"></label>';
  }

  function payFoot() {
    return '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" id="pay-go" data-act="pay-go">تأكيد الدفع</button>';
  }

  function updatePay() {
    var c = $('#pay-cash'), k = $('#pay-card');
    if (c) pay.cash = P.toP(c.value) || 0;
    if (k) pay.card = P.toP(k.value) || 0;
    if (pay.mode === 'card') { pay.card = pay.total; pay.cash = 0; }
    var sum = pay.cash + pay.card;
    var diff = sum - pay.total;
    var box = $('#pay-change'), v = $('#pay-change-v');
    if (box && v) {
      if (diff < 0) {
        box.classList.add('short');
        box.querySelector('.k').textContent = 'ناقص';
        v.textContent = money(-diff);
      } else {
        box.classList.remove('short');
        box.querySelector('.k').textContent = 'الباقي';
        v.textContent = money(diff);
      }
    }
    var go = $('#pay-go');
    if (go) go.disabled = diff < 0;
  }

  function payKey(k) {
    var el = pay.mode === 'split' && pay.target === 'card' ? $('#pay-card') : $('#pay-cash');
    if (!el) return;
    var cur = el.value.replace(/[^\d.]/g, '');
    if (k === 'del') cur = cur.slice(0, -1);
    else cur = cur + k;
    if (cur.length > 9) cur = cur.slice(0, 9);
    el.value = cur;
    updatePay();
  }

  function doPay() {
    var c = $('#pay-cash'), k = $('#pay-card');
    if (c) pay.cash = P.toP(c.value) || 0;
    if (k) pay.card = P.toP(k.value) || 0;
    if (pay.mode === 'card') { pay.card = pay.total; pay.cash = 0; }
    if (pay.cash + pay.card < pay.total) { toast('المبلغ أقل من المطلوب', 'bad'); return; }
    var sale;
    try {
      sale = P.commitSale({
        cart: UI.cart, orderDisc: UI.orderDisc,
        cash: pay.cash, card: pay.card
      });
    } catch (e) {
      toast(e.message === 'no-shift' ? 'افتح وردية الأول' : 'مش قادر أسجل الفاتورة', 'bad');
      return;
    }
    UI.cart = []; UI.orderDisc = 0; UI.openCart = false;
    renderShell();
    render();
    successSheet(sale);
  }

  function successSheet(sale) {
    sheet(sheetHtml('تم البيع',
      '<div class="done"><div class="tick">' + icon('check', 30) + '</div>' +
      '<h3>فاتورة رقم ' + sale.no + '</h3>' +
      '<div class="amt">' + money(sale.total) + ' ج.م</div>' +
      (sale.change > 0 ? '<p class="soft" style="margin-top:6px">الباقي للعميل <b class="num">' + money(sale.change) + '</b> ج.م</p>' : '') +
      '</div>' +
      '<div class="kv" style="margin-top:14px"><span>طريقة الدفع</span><b>' + H.payLabel(sale) + '</b></div>' +
      '<div class="kv"><span>الضريبة (مضمنة)</span><b>' + money(sale.tax) + '</b></div>' +
      '<div class="kv"><span>عدد الأصناف</span><b>' + sale.lines.length + '</b></div>',
      '<button class="btn" data-act="print-sale-80" data-no="' + sale.no + '">' + icon('printer', 17) + '٨٠ مم</button>' +
      '<button class="btn" data-act="print-sale-a4" data-no="' + sale.no + '">' + icon('printer', 17) + 'A4</button>' +
      '<button class="btn primary" data-act="sheet-close">فاتورة جديدة</button>'));
  }

  /* ---------------- actions ---------------- */
  var ACTIONS = {};

  ACTIONS['setup-go'] = function () {
    var a = $('#pin-a'), b = $('#pin-b');
    var pin = (a.value || '').trim(), pin2 = (b.value || '').trim();
    if (!/^\d{6,8}$/.test(pin)) { gateError('الكود لازم ٦ أرقام على الأقل (لحد ٨).'); return; }
    if (pin !== pin2) { gateError('الكودين مش زي بعض.'); return; }
    P.setup(pin).then(function (words) { recoveryScreen(words); })
      .catch(function () { gateError('حصلت مشكلة، جرّب تاني.'); });
  };

  ACTIONS['pin-key'] = function (el) {
    var k = el.getAttribute('data-k'), inp = $('#pin');
    if (!inp) return;
    if (k === 'del') inp.value = inp.value.slice(0, -1);
    else if (k === 'go') return ACTIONS['unlock-go']();
    else if (inp.value.length < 8) inp.value += k;
    gateError('');
  };

  ACTIONS['unlock-go'] = function () {
    var inp = $('#pin');
    if (!inp) return;
    var pin = (inp.value || '').trim();
    if (!pin) { gateError('اكتب الكود.'); return; }
    var wait = P.lockoutLeft();
    if (wait > 0) { gateError('جرّب بعد ' + wait + ' ثانية.'); return; }
    P.unlock(pin).then(enterApp).catch(function (e) {
      inp.value = '';
      var m = e.message;
      if (m === 'wrong-locked') gateError('غلط كذا مرة. استنى ٣٠ ثانية وجرّب تاني.');
      else if (m === 'locked') gateError('مقفول مؤقتًا، استنى شوية.');
      else gateError('الكود غلط.');
    });
  };

  ACTIONS['rc-done'] = function (el) {
    var want = (el.getAttribute('data-last') || '').trim();
    var got = ($('#rc-check').value || '').replace(/\s+/g, ' ').trim();
    if (got !== want) { gateError('الكلمات مش زي اللي فوق. بص عليهم تاني واكتبهم.'); return; }
    var ack = $('#rc-ack');
    if (!ack || !ack.checked) { gateError('علّم على «حفظت الكلمات دي في مكان أمين» عشان تكمل.'); return; }
    enterApp();
  };

  ACTIONS['rec-open'] = function () {
    sheet(sheetHtml('كود الاسترجاع',
      '<p class="note" style="margin-bottom:12px">اكتب الـ١٢ كلمة اللي كتبتهم على الورق، بينهم مسافة.</p>' +
      '<label class="field"><span>كود الاسترجاع</span>' +
      '<textarea class="input" id="rec-code" rows="3" autocomplete="off" placeholder="كلمة كلمة كلمة …"></textarea></label>' +
      '<div class="err" id="rec-err"></div>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn primary" data-act="rec-go">فتح</button>'));
  };

  ACTIONS['rec-go'] = function () {
    var txt = $('#rec-code').value || '';
    var e = $('#rec-err');
    P.unlockWithRecovery(txt).then(function () {
      closeSheet();
      enterApp();
    }).catch(function (err) {
      if (e) e.textContent = err.message === 'locked' ? 'استنى شوية وجرّب تاني.' : 'الكود مش مظبوط. راجع الكلمات وترتيبها.';
    });
  };

  ACTIONS['forgot'] = function () {
    sheet(sheetHtml('نسيت الكود',
      '<p class="note" style="margin-bottom:12px">الكود بيفتح المحل. لو نسيته، فيه طريق واحد تاني: الـ١٢ كلمة اللي كتبتهم على ورق، من «دخلت بكود الاسترجاع». لو الورق ضاع كمان، البيانات مش هتفتح تاني، وأي حاجة تعملها من هنا هتمسح اللي على الجهاز وتبدأ من الأول.</p>',
      '<button class="btn" data-act="sheet-close">رجوع</button>' +
      '<button class="btn danger" data-act="forgot-wipe">ابدأ من جديد</button>'));
  };
  ACTIONS['forgot-wipe'] = function () {
    sheet(sheetHtml('مسح الجهاز والبدء من جديد',
      '<div class="warnbox">' + icon('alert', 18) + '<div>ده بيمسح كل حاجة على الجهاز ده ومفيش رجوع. لو فيه نسخة احتياطية عندك، رجّعها بعد ما تعمل كود جديد.</div></div>' +
      '<label class="field" style="margin-top:14px"><span>اكتب كلمة «امسح» عشان تأكد</span><input class="input" id="wipe-word"></label>',
      '<button class="btn" data-act="sheet-close">إلغاء</button>' +
      '<button class="btn danger" data-act="forgot-wipe-go">امسح</button>'));
  };
  ACTIONS['forgot-wipe-go'] = function () {
    if (($('#wipe-word').value || '').trim() !== 'امسح') { toast('اكتب «امسح» زي ما هي', 'bad'); return; }
    P.wipe();
    location.reload();
  };

  ACTIONS['nav'] = function (el) { go(el.getAttribute('data-view')); };
  ACTIONS['goto-shift'] = function () { closeSheet(); go('shift'); };
  ACTIONS['goto-products'] = function () { closeSheet(); go('products'); };
  ACTIONS['goto-sale'] = function () { closeSheet(); go('sale'); };
  ACTIONS['lock-now'] = function () { closeSheet(); lockNow(); };
  ACTIONS['sheet-close'] = function () { closeSheet(); };

  ACTIONS['add'] = function (el) { addToCart(el.getAttribute('data-id'), 1); };
  ACTIONS['cat'] = function (el) { UI.prodCat = el.getAttribute('data-cat'); render(); };
  ACTIONS['qty-inc'] = function (el) {
    var i = +el.getAttribute('data-i');
    if (UI.cart[i]) { UI.cart[i].qty += 1; render(); }
  };
  ACTIONS['qty-dec'] = function (el) {
    var i = +el.getAttribute('data-i');
    if (!UI.cart[i]) return;
    UI.cart[i].qty -= 1;
    if (UI.cart[i].qty <= 0) UI.cart.splice(i, 1);
    render();
  };
  ACTIONS['cart-clear'] = function () {
    if (!UI.cart.length) return;
    UI.cart = []; UI.orderDisc = 0;
    render();
  };
  ACTIONS['cart-open'] = function () { UI.openCart = true; render(); };
  ACTIONS['cart-close'] = function () { UI.openCart = false; render(); };

  ACTIONS['line-open'] = function (el) {
    var i = +el.getAttribute('data-i'), l = UI.cart[i];
    if (!l) return;
    var t = P.cartTotals(UI.cart, UI.orderDisc);
    var c = t.lines[i];
    sheet(sheetHtml(esc(l.name),
      '<div class="kv"><span>السعر</span><b>' + money(l.price) + '</b></div>' +
      '<div class="kv"><span>الإجمالي</span><b>' + money(c.final) + '</b></div>' +
      '<label class="field" style="margin-top:14px"><span>الكمية</span>' +
      '<input class="input num" id="ln-qty" inputmode="numeric" value="' + l.qty + '"></label>' +
      '<label class="field"><span>خصم على الصنف (ج.م)</span>' +
      '<input class="input num" id="ln-disc" inputmode="decimal" value="' + money(l.lineDisc || 0) + '"></label>',
      '<button class="btn danger" data-act="line-del" data-i="' + i + '">' + icon('trash', 17) + 'امسح</button>' +
      '<button class="btn primary" data-act="line-save" data-i="' + i + '">حفظ</button>'));
  };

  ACTIONS['line-save'] = function (el) {
    var i = +el.getAttribute('data-i'), l = UI.cart[i];
    if (!l) return;
    var q = Math.max(1, Math.min(999, parseInt($('#ln-qty').value, 10) || 1));
    var d = P.toP($('#ln-disc').value) || 0;
    l.qty = q;
    l.lineDisc = Math.max(0, Math.min(d, l.price * q));
    closeSheet();
    render();
  };
  ACTIONS['line-del'] = function (el) {
    var i = +el.getAttribute('data-i');
    UI.cart.splice(i, 1);
    closeSheet();
    render();
  };

  ACTIONS['disc-open'] = function () {
    var t = P.cartTotals(UI.cart, UI.orderDisc);
    var base = t.gross - t.lineDiscTotal;
    sheet(sheetHtml('خصم على الفاتورة',
      '<label class="field"><span>الخصم (ج.م)</span>' +
      '<input class="input num" id="d-amt" inputmode="decimal" value="' + money(UI.orderDisc) + '"></label>' +
      '<label class="field"><span>أو نسبة %</span>' +
      '<input class="input num" id="d-pct" inputmode="decimal" placeholder="0"></label>' +
      '<div class="quick">' +
      [5, 10, 15, 20].map(function (p) {
        return '<button data-act="disc-pct" data-p="' + p + '">' + p + '%</button>';
      }).join('') +
      '</div>' +
      '<p class="note" style="margin-top:12px">الإجمالي قبل الخصم ' + money(base) + ' ج.م. الخصم بيتوزع على الأصناف بالنسبة عشان الضريبة تفضل مضبوطة.</p>',
      '<button class="btn" data-act="disc-clear">مسح الخصم</button>' +
      '<button class="btn primary" data-act="disc-save">حفظ</button>'));
  };

  ACTIONS['disc-pct'] = function (el) {
    var p = +el.getAttribute('data-p');
    var t = P.cartTotals(UI.cart, 0);
    var base = t.gross - t.lineDiscTotal;
    var amt = Math.round(base * p / 100);
    $('#d-amt').value = money(amt);
    $('#d-pct').value = p;
  };
  ACTIONS['disc-save'] = function () {
    var amt = P.toP($('#d-amt').value) || 0;
    var t0 = P.cartTotals(UI.cart, 0);
    var base = t0.gross - t0.lineDiscTotal;
    UI.orderDisc = Math.max(0, Math.min(amt, base));
    closeSheet();
    render();
  };
  ACTIONS['disc-clear'] = function () {
    UI.orderDisc = 0;
    closeSheet();
    render();
  };

  ACTIONS['pay-open'] = openPay;
  ACTIONS['pay-mode'] = function (el) {
    pay.mode = el.getAttribute('data-mode');
    if (pay.mode === 'cash') pay.cash = pay.total;
    if (pay.mode === 'card') { pay.card = pay.total; pay.cash = 0; }
    if (pay.mode === 'split') { pay.cash = pay.total; pay.card = 0; }
    $('#pay-modes').innerHTML = ['cash|كاش', 'card|فيزا', 'split|مختلط'].map(function (x) {
      var p = x.split('|');
      return '<button data-act="pay-mode" data-mode="' + p[0] + '" class="' + (pay.mode === p[0] ? 'on' : '') + '">' + p[1] + '</button>';
    }).join('');
    $('#pay-inputs').innerHTML = payInputs();
    updatePay();
  };
  ACTIONS['pay-exact'] = function () {
    if (pay.mode === 'split') { pay.card = 0; pay.cash = pay.total; }
    else pay.cash = pay.total;
    $('#pay-inputs').innerHTML = payInputs();
    updatePay();
  };
  ACTIONS['pay-set'] = function (el) {
    var v = +el.getAttribute('data-v');
    if (pay.mode === 'split') { pay.card = 0; pay.cash = Math.max(v, pay.total); }
    else pay.cash = Math.max(v, pay.total);
    $('#pay-inputs').innerHTML = payInputs();
    updatePay();
  };
  ACTIONS['pay-key'] = function (el) { payKey(el.getAttribute('data-k')); };
  ACTIONS['pay-go'] = doPay;

  ACTIONS['quick-add-save'] = function () {
    var name = ($('#qa-name').value || '').trim();
    var price = P.toP($('#qa-price').value);
    var stock = parseInt($('#qa-stock').value, 10);
    if (!name) { toast('اكتب اسم الصنف', 'bad'); return; }
    if (price === null || price < 0) { toast('اكتب سعر صح', 'bad'); return; }
    var p = P.saveProduct({
      name: name, price: price, barcode: ($('#qa-code').value || '').trim(),
      stock: isNaN(stock) ? 0 : stock, category: '', taxable: true, unit: 'قطعة'
    });
    closeSheet();
    addToCart(p.id, 1);
    toast('اتضاف: ' + name);
  };

  /* ---------------- inputs ---------------- */
  var INPUTS = {
    'sale-q': function (v) { UI.saleQ = v; if (window.Views.refreshSaleGrid) window.Views.refreshSaleGrid(); },
    'prod-q': function (v) { UI.prodQ = v; if (window.Views.refreshProducts) window.Views.refreshProducts(); },
    'sale-no-q': function (v) { UI.saleNoQ = v; render(true); },
    'report-date': function (v) { if (v) { UI.reportDay = v; render(true); } },
    'pay-cash': function () { pay.target = 'cash'; updatePay(); },
    'pay-card': function () { pay.target = 'card'; updatePay(); }
  };
  var ENTERS = {
    'sale-q': function (v) { handleScan(v); }
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'sheet-close') {
      if (el.classList.contains('scrim') && e.target !== el) return;
      closeSheet();
      return;
    }
    var fn = ACTIONS[act] || (window.ExtraActions && window.ExtraActions[act]);
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });

  document.addEventListener('input', function (e) {
    var el = e.target.closest('[data-inp]');
    if (!el) return;
    var fn = INPUTS[el.getAttribute('data-inp')];
    if (fn) fn(el.value, el);
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'rc-ack' && e.target.checked) gateError('');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var el = e.target.closest('[data-inp]');
      if (el) {
        var fn = ENTERS[el.getAttribute('data-inp')];
        if (fn) { e.preventDefault(); fn(el.value, el); return; }
      }
      if (e.target.id === 'pin') { ACTIONS['unlock-go'](); return; }
      if (e.target.id === 'pin-b') { ACTIONS['setup-go'](); return; }
    }
  });

  window.App = {
    toast: toast, sheet: sheet, sheetHtml: sheetHtml, closeSheet: closeSheet,
    render: render, renderShell: renderShell, go: go, getS: function () { return S; },
    ACTIONS: ACTIONS, addToCart: addToCart, lockNow: lockNow
  };

  boot();
})();
