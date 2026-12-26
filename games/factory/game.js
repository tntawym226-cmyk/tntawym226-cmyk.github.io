/* مصنع (MASNA3) — screens, the line, sound, autosave.
   The rules live in sim.js; this file draws them and takes taps. */
(function () {
  'use strict';
  var SIM = window.MASNA3_SIM, DATA = window.MASNA3_DATA, MISSIONS = window.MASNA3_MISSIONS, BRAND = window.MASNA3;
  SIM.configure(DATA.machines, DATA.products);
  var MACH = SIM.machines(), PROD = SIM.products();

  var T = {
    ar: { tagline: 'خط إنتاج',
      intro: 'ماكينات على صف، وطلبيات، وعاملين. المنتج بيمشي خطوة خطوة، وأبطأ ماكينة هي اللي بتحدد سرعة المصنع كله — شوف الصندوق اللي بيتكدس قدامها.',
      day: 'اليوم', cash: 'الكاش', order: 'الطلبية', nextDay: 'اليوم الجاي', restart: 'من الأول',
      help: 'طريقة اللعب', mapShort: 'المراحل', level: 'مرحلة', locked: 'اقفل المرحلة اللي قبلها',
      goal: 'الهدف', shipped: 'وحدة اتشحنت', earned: 'تحصيل', orders: 'طلبيات خلصت',
      empty: 'فاضي', pick: 'دوس على الماكينة تحت وحطها في خانة', slow: 'الاختناق',
      power: 'كهربا', crew: 'طاقم', take: 'اقبل الطلبية', taken: 'شغال عليها',
      upkeep: 'صيانة', wages: 'أجور', advance: 'عربون', net: 'الصافي', perDay: 'في اليوم',
      upgrade: 'ترقية', scrap: 'هدم', hire: 'عامل +١', full: 'الطاقم كامل',
      winTitle: 'الطلبية الأخيرة اتشحنت', loseTime: 'خلص الوقت', loseCash: 'الكاش خلص',
      winSub: 'الهدف اتحقق. المصنع شغال.', loseTimeSub: 'الوقت خلص والهدف لسه. جرّب خط أسرع.',
      loseCashSub: 'المصاريف اليومية كلّت الكاش. الخط كان بيصرف أكتر ما بيكسب.',
      again: 'جرّبها تاني', next: 'المرحلة اللي بعدها', map: 'المراحل',
      months: 'يوم', built: 'ماكينات', spent: 'اتصرف', par: 'أسرع فوز مسجّل',
      helpTitle: 'طريقة اللعب', reset: 'امسح التقدم', resetAsk: 'متأكد؟', yes: 'أيوه', no: 'لأ',
      resetDone: 'التقدم اتمسح', poor: 'الكاش مش مكفي', noOrder: 'اختار طلبية الأول',
      setup: 'الخط بيتجهّز', ready: 'الخط جاهز', speed: 'السرعة', rate: 'وحدة/يوم',
      costs: 'المصاريف', made: 'اتعمل', of: 'من', pct: '٪' },
    en: { tagline: 'Production line',
      intro: 'Machines in a row, orders, and a crew. The product moves step by step, and the slowest machine sets the pace — watch the bin in front of it fill up.',
      day: 'Day', cash: 'Cash', order: 'Order', nextDay: 'Next day', restart: 'Start over',
      help: 'How to play', mapShort: 'Levels', level: 'Level', locked: 'Finish the level before it',
      goal: 'Target', shipped: 'units shipped', earned: 'collected', orders: 'orders done',
      empty: 'Empty', pick: 'Tap a machine below, then a slot', slow: 'Bottleneck',
      power: 'power', crew: 'crew', take: 'Take the order', taken: 'In production',
      upkeep: 'upkeep', wages: 'wages', advance: 'advance', net: 'net', perDay: 'a day',
      upgrade: 'Upgrade', scrap: 'Scrap', hire: 'Worker +1', full: 'Crew is full',
      winTitle: 'The last order shipped', loseTime: 'Out of time', loseCash: 'Out of cash',
      winSub: 'Target met. The line is running.', loseTimeSub: 'The deadline came and the target did not. Try a faster line.',
      loseCashSub: 'Daily costs ate the cash. The line was spending more than it made.',
      again: 'Play again', next: 'Next level', map: 'Levels',
      months: 'days', built: 'machines', spent: 'spent', par: 'fastest recorded win',
      helpTitle: 'How to play', reset: 'Erase progress', resetAsk: 'Sure?', yes: 'Yes', no: 'No',
      resetDone: 'Progress erased', poor: 'Not enough cash', noOrder: 'Pick an order first',
      setup: 'Setting up', ready: 'Line ready', speed: 'Speed', rate: 'units/day',
      costs: 'Costs', made: 'made', of: 'of', pct: '%' }
  };
  var GOAL_LABEL = { shipped: { ar: 'وحدة اتشحنت', en: 'Units shipped' }, earned: { ar: 'تحصيل', en: 'Collected' }, orders: { ar: 'طلبيات', en: 'Orders' }, cash: { ar: 'كاش', en: 'Cash' } };

  var KEY = 'masna3-v1';
  var save = { stars: {}, best: {}, sound: true, lang: 'ar', run: null };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var o = JSON.parse(raw); if (o) { save.stars = o.stars || {}; save.best = o.best || {}; save.sound = o.sound !== false; save.lang = o.lang === 'en' ? 'en' : 'ar'; save.run = o.run || null; } }
  } catch (e) {}
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

  var L = save.lang;
  function t(k) { return (T[L] && T[L][k]) || T.ar[k] || k; }
  function bi(o) { return o ? (o[L] || o.ar || o.en || '') : ''; }
  function fmt(n) {
    var neg = n < 0, v = String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (L === 'ar') v = v.replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }).replace(/,/g, '٬');
    return (neg ? (L === 'ar' ? '−' : '-') : '') + v;
  }
  function pct(n) { return fmt(n) + t('pct'); }

  /* sound */
  var AC = null;
  function ac() { if (AC) return AC; var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { AC = null; } return AC; }
  function tone(f, dur, type, vol, delay) {
    if (!save.sound) return; var a = ac(); if (!a) return; if (a.state === 'suspended') a.resume();
    var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sfx(n) {
    if (n === 'build') { tone(180, 0.09, 'square', 0.04); tone(420, 0.07, 'triangle', 0.03, 0.05); }
    else if (n === 'tap') tone(600, 0.04, 'sine', 0.03);
    else if (n === 'no') tone(150, 0.13, 'sawtooth', 0.045);
    else if (n === 'day') { tone(330, 0.05, 'triangle', 0.03); tone(440, 0.05, 'triangle', 0.025, 0.06); }
    else if (n === 'ship') { [523, 659, 784].forEach(function (f, i) { tone(f, 0.16, 'sine', 0.05, i * 0.07); }); }
    else if (n === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'sine', 0.055, i * 0.09); }); }
    else if (n === 'lose') { [330, 262, 196].forEach(function (f, i) { tone(f, 0.26, 'triangle', 0.05, i * 0.11); }); }
  }

  function $(id) { return document.getElementById(id); }
  var mapScreen = $('mapScreen'), gameScreen = $('gameScreen'), chaptersEl = $('chapters');
  var hudDay = $('hudDay'), hudCash = $('hudCash'), hudNet = $('hudNet'), hudOrder = $('hudOrder'), hudOrderSub = $('hudOrderSub');
  var lineEl = $('line'), moneyEl = $('moneyBar'), ordersEl = $('orders'), paletteEl = $('palette'), slotTools = $('slotTools');
  var overlay = $('overlay'), ovStars = $('ovStars'), ovTitle = $('ovTitle'), ovSub = $('ovSub'), ovStats = $('ovStats'), ovActions = $('ovActions');
  var sheet = $('sheet'), sheetTitle = $('sheetTitle'), sheetBody = $('sheetBody'), toastEl = $('toast');

  var st = null, mission = null, idx = -1, sel = -1, pick = null, toastTimer = null;

  function toast(msg, bad) {
    toastEl.textContent = msg; toastEl.classList.toggle('bad', !!bad); toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }
  function starsFor(m, day) { if (day <= m.par) return 3; if (day <= m.par + 2) return 2; return 1; }
  function unlocked(i) { return i === 0 || !!save.stars[MISSIONS[i - 1].id]; }
  function starRow(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆'; return s; }

  /* ------------------------------------------------------------------ map */
  function renderMap() {
    chaptersEl.innerHTML = '';
    var done = 0;
    MISSIONS.forEach(function (m) { if (save.stars[m.id]) done++; });
    $('mapBar').style.width = (done / MISSIONS.length * 100) + '%';
    $('mapProgress').textContent = done + ' / ' + MISSIONS.length;
    var next = 0;
    for (var i = 0; i < MISSIONS.length; i++) { if (!save.stars[MISSIONS[i].id]) { next = i; break; } }
    DATA.chapters.forEach(function (ch) {
      var list = MISSIONS.filter(function (m) { return m.ch === ch.n; });
      if (!list.length) return;
      var box = document.createElement('section');
      box.className = 'chapter';
      box.innerHTML = '<div class="chapter-head"><span class="chapter-n">' + fmt(ch.n) + '</span>'
        + '<span class="chapter-title">' + bi(ch.title) + '</span>'
        + '<span class="chapter-sub">' + bi(ch.sub) + '</span></div>';
      var grid = document.createElement('div');
      grid.className = 'levels';
      list.forEach(function (m) {
        var gi = MISSIONS.indexOf(m), stars = save.stars[m.id] || 0, ok = unlocked(gi);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'lvl' + (stars ? ' lvl--done' : '') + (ok ? '' : ' lvl--locked') + (gi === next ? ' lvl--next' : '');
        b.innerHTML = ok
          ? '<span class="lvl-n">' + fmt(gi + 1) + '</span><span class="lvl-name">' + bi(m.name) + '</span><span class="lvl-stars">' + starRow(stars) + '</span>'
          : '<span class="lvl-n">🔒</span>';
        b.addEventListener('click', function () {
          if (!ok) { sfx('no'); toast(t('locked')); return; }
          sfx('tap'); openMission(gi);
        });
        grid.appendChild(b);
      });
      box.appendChild(grid);
      chaptersEl.appendChild(box);
    });
    var tipsBox = document.querySelector('[data-tips]');
    if (tipsBox) {
      tipsBox.innerHTML = '';
      DATA.tips.forEach(function (tip) { var p = document.createElement('p'); p.className = 'tip'; p.textContent = bi(tip); tipsBox.appendChild(p); });
    }
  }

  /* ----------------------------------------------------------------- game */
  function openMission(i) {
    idx = i; mission = MISSIONS[i];
    st = null;
    if (save.run && save.run.id === mission.id && save.run.st) {
      try { st = JSON.parse(save.run.st); st.mission = mission; } catch (e) { st = null; }
      if (st && st.over) st = null;
    }
    if (!st) st = SIM.newState(mission);
    sel = -1; pick = null;
    mapScreen.hidden = true; gameScreen.hidden = false;
    renderAll();
  }
  function toMap() { gameScreen.hidden = true; mapScreen.hidden = false; st = null; mission = null; renderMap(); }

  function saveRun() {
    if (!st || st.over) { save.run = null; persist(); return; }
    var copy = {}; for (var k in st) if (k !== 'mission') copy[k] = st[k];
    save.run = { id: mission.id, st: JSON.stringify(copy) };
    persist();
  }

  function renderAll() {
    if (!st) return;
    var cs = SIM.compute(st), gs = SIM.goalState(st, cs);
    hudDay.textContent = fmt(st.day) + ' / ' + fmt(mission.days);
    hudCash.textContent = fmt(st.cash);
    /* the minus is a neutral character: isolated with LRI/PDI it stays on the
       leading side of the number instead of jumping to its end in Arabic */
    hudNet.textContent = (cs.costs ? '\u2066−' + fmt(cs.costs) + '\u2069 ' + t('perDay') : '');
    hudNet.className = 'hud-s ' + (cs.costs ? 'neg' : '');
    var p = st.taken ? PROD[st.taken.product] : null;
    hudOrder.textContent = p ? bi(p.name) : '—';
    hudOrderSub.textContent = p ? fmt(st.made) + ' / ' + fmt(st.taken.qty) : t('noOrder');
    renderLine(cs);
    renderMoney(cs);
    renderOrders();
    renderSlotTools();
    renderPalette();
    $('dayBtn').disabled = !!st.over;
    saveRun();
  }

  function renderLine(cs) {
    var recipe = st.product ? PROD[st.product].recipe : null;
    /* only the steps the recipe needs: an unused slot past the end of the
       recipe is not a missing step and should not look like one */
    var n = recipe ? recipe.length : st.slots.length;
    var minCap = Infinity, slowAt = -1;
    if (recipe) recipe.forEach(function (_, i) { if (cs.cap[i] < minCap) { minCap = cs.cap[i]; slowAt = i; } });
    var html = '';
    for (var i = 0; i < n; i++) {
      var s = st.slots[i], need = recipe && i < recipe.length ? recipe[i] : null;
      var d = s ? MACH[s.type] : null;
      var isSlow = recipe && i < recipe.length && i === slowAt && cs.rate > 0;
      var empty = !s;
      var off = s && (cs.powerRatio < 0.999 || (s.staff || 0) < (d.crew || 1));
      var bin = Math.min(48, st.bins[i] || 0);
      var crates = Math.min(8, Math.ceil(bin / 5));
      var crateHtml = '';
      for (var c = 0; c < crates; c++) crateHtml += '<i class="crate on"></i>';
      html += '<div class="station' + (isSlow ? ' slow' : '') + (empty ? ' empty' : '') + (off ? ' off' : '') + '" data-i="' + i + '">'
        + '<div class="mach">' + icon(s ? s.type : (need || 'blank'))
        + '<span class="mach-name">' + (s ? bi(d.name) : (need ? bi(MACH[need].name) : t('empty'))) + '</span>'
        + '<span class="mach-cap">' + (s ? fmt(Math.round((d.cap + (d.capUp || 0) * (s.level - 1)) * 10) / 10) : '—') + '</span>'
        + '</div>'
        + '<div class="bin' + (crates ? '' : ' bin--empty') + '">' + crateHtml + '</div>'
        + '<div class="bin-n">' + (bin ? fmt(Math.round(bin)) : '') + '</div>'
        + '<div class="lamps">'
        + '<span class="lamp ' + (s ? (cs.powerRatio > 0.999 ? 'on' : 'bad') : '') + '">⚡</span>'
        + '<span class="lamp ' + (s ? ((s.staff || 0) >= (d.crew || 1) ? 'on' : 'bad') : '') + '">' + (s ? fmt(s.staff || 0) + '/' + fmt(d.crew || 1) : '—') + '</span>'
        + '</div>'
        + (sel === i ? '<span class="sel-outline"></span>' : '')
        + '</div>';
      if (i < n - 1) html += '<div class="arrow">' + (i + 1 < (recipe ? recipe.length : n) ? '←' : '') + '</div>';
    }
    lineEl.innerHTML = html;
    [].forEach.call(lineEl.querySelectorAll('.station'), function (el) {
      el.addEventListener('click', function () { sel = +el.dataset.i; pick = null; sfx('tap'); renderAll(); });
    });
  }

  function renderMoney(cs) {
    var chips = [];
    chips.push('<span class="mchip neg">' + t('upkeep') + ' <b><bdi>−' + fmt(cs.upkeep) + '</bdi></b></span>');
    chips.push('<span class="mchip neg">' + t('wages') + ' <b><bdi>−' + fmt(cs.wages) + '</bdi></b></span>');
    if (st.taken) chips.push('<span class="mchip pos">' + t('advance') + ' <b><bdi>+' + fmt(Math.round(st.taken.price * (mission.dep == null ? 0.25 : mission.dep))) + '</bdi></b></span>');
    if (st.setup > 0) chips.push('<span class="mchip">' + t('setup') + ' <b>' + fmt(st.setup) + '</b></span>');
    else if (cs.rate > 0) chips.push('<span class="mchip pos">' + t('speed') + ' <b>' + fmt(Math.round(cs.rate * 10) / 10) + '</b> ' + t('rate') + '</span>');
    moneyEl.innerHTML = chips.join('');
  }

  function renderOrders() {
    if (st.taken) {
      var p = PROD[st.taken.product];
      ordersEl.innerHTML = '<button class="order order--taken" type="button" disabled>'
        + '<span class="order-name">' + bi(p.name) + ' · ' + t('taken') + '</span>'
        + '<span class="order-meta">' + fmt(st.made) + ' / ' + fmt(st.taken.qty) + ' · ' + fmt(st.taken.price) + '</span></button>';
      return;
    }
    if (!st.orders.length) { ordersEl.innerHTML = ''; return; }
    ordersEl.innerHTML = st.orders.map(function (o, k) {
      var p = PROD[o.product];
      var dep = Math.round(o.price * (mission.dep == null ? 0.25 : mission.dep));
      return '<button class="order" type="button" data-k="' + k + '">'
        + '<span class="order-name">' + bi(p.name) + ' × ' + fmt(o.qty) + '</span>'
        + '<span class="order-meta">' + fmt(o.price) + ' · ' + t('advance') + ' ' + fmt(dep) + '</span></button>';
    }).join('');
    [].forEach.call(ordersEl.querySelectorAll('.order'), function (el) {
      el.addEventListener('click', function () {
        var o = st.orders[+el.dataset.k];
        var r = SIM.takeOrder(st, o.id);
        if (r.ok) { sfx('ship'); sel = -1; renderAll(); }
      });
    });
  }

  function renderSlotTools() {
    var s = sel >= 0 ? st.slots[sel] : null;
    var html = '';
    html += '<button type="button" id="upBtn"' + (!s ? ' disabled' : '') + '>' + t('upgrade') + (s ? ' · ' + fmt(Math.round(MACH[s.type].cost * 0.8 * s.level)) : '') + '</button>';
    html += '<button type="button" id="hireBtn">' + t('hire') + ' · ' + fmt(mission.hire || 120) + '</button>';
    html += '<button type="button" id="scrapBtn"' + (!s ? ' disabled' : '') + '>' + t('scrap') + '</button>';
    slotTools.innerHTML = html;
    $('upBtn').addEventListener('click', function () {
      if (sel < 0) return;
      var r = SIM.upgrade(st, sel);
      if (!r.ok) { sfx('no'); toast(r.why === 'cash' ? t('poor') : r.why === 'max' ? 'MAX' : '', true); return; }
      sfx('build'); SIM.staff(st); renderAll();
    });
    $('hireBtn').addEventListener('click', function () {
      var r = SIM.hire(st, 1);
      if (!r.ok) { sfx('no'); toast(t('poor'), true); return; }
      sfx('tap'); SIM.staff(st); renderAll();
    });
    $('scrapBtn').addEventListener('click', function () {
      if (sel < 0) return;
      SIM.clear(st, sel); sfx('tap'); renderAll();
    });
  }

  function renderPalette() {
    var list = DATA.machines.filter(function (m) { return mission.unlocked === 'all' || mission.unlocked.indexOf(m.id) >= 0; });
    paletteEl.innerHTML = list.map(function (m) {
      return '<button class="chip' + (pick === m.id ? ' sel' : '') + (st.cash < m.cost ? ' poor' : '') + '" type="button" data-id="' + m.id + '">'
        + icon(m.id) + '<span class="chip-name">' + bi(m.name) + '</span><span class="chip-cost">' + fmt(m.cost) + '</span></button>';
    }).join('');
    [].forEach.call(paletteEl.querySelectorAll('.chip'), function (el) {
      el.addEventListener('click', function () {
        var id = el.dataset.id;
        if (st.cash < MACH[id].cost) { sfx('no'); toast(t('poor'), true); return; }
        if (sel < 0) {
          var free = st.slots.indexOf(null);
          if (free < 0) { sel = 0; } else sel = free;
        }
        var r = SIM.place(st, sel, id);
        if (!r.ok) { sfx('no'); toast(r.why === 'cash' ? t('poor') : t('empty'), true); return; }
        sfx('build'); SIM.staff(st); sel = -1; renderAll();
      });
    });
  }

  /* ---------------------------------------------------------------- turns */
  function nextDay() {
    if (!st || st.over) return;
    var res = SIM.advance(st);
    if (!res) return;
    sfx('day');
    if (res.events && res.events.length) { sfx('ship'); toast(bi(PROD[res.events[0].product].name) + ' — +' + fmt(res.events[0].pay)); }
    renderAll();
    if (st.over) setTimeout(endGame, 220);
  }

  function endGame() {
    var cs = SIM.compute(st), win = st.over === 'win';
    var stars = win ? starsFor(mission, st.wonAt) : 0;
    if (win) {
      save.stars[mission.id] = Math.max(save.stars[mission.id] || 0, stars);
      if (!save.best[mission.id] || st.wonAt < save.best[mission.id]) save.best[mission.id] = st.wonAt;
      save.run = null; persist(); sfx('win');
    } else { sfx('lose'); }
    ovStars.innerHTML = win ? starRow(stars) : '';
    ovTitle.textContent = win ? t('winTitle') : (st.reason === 'bankrupt' ? t('loseCash') : t('loseTime'));
    ovSub.textContent = win ? t('winSub') : (st.reason === 'bankrupt' ? t('loseCashSub') : t('loseTimeSub'));
    var rows = [
      [t('day'), fmt(win ? st.wonAt : st.day) + ' / ' + fmt(mission.days)],
      [t('cash'), fmt(st.cash)],
      [t('shipped'), fmt(st.shipped)],
      [t('earned'), fmt(st.earned)],
      [t('orders'), fmt(st.done)],
      [t('spent'), fmt(st.spent)],
      [t('built'), fmt(st.slots.filter(Boolean).length)],
      [t('par'), fmt(mission.par) + ' ' + t('months')]
    ];
    ovStats.innerHTML = rows.map(function (r) { return '<div class="ov-stat"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
    ovActions.innerHTML = '';
    if (win && idx < MISSIONS.length - 1) {
      var bn = document.createElement('button');
      bn.type = 'button'; bn.className = 'btn btn--primary'; bn.textContent = t('next');
      bn.addEventListener('click', function () { hideOverlay(); openMission(idx + 1); });
      ovActions.appendChild(bn);
    }
    var br = document.createElement('button');
    br.type = 'button'; br.className = 'btn' + (win ? '' : ' btn--primary'); br.textContent = t('again');
    br.addEventListener('click', function () { hideOverlay(); openMission(idx); });
    ovActions.appendChild(br);
    var bm = document.createElement('button');
    bm.type = 'button'; bm.className = 'btn'; bm.textContent = t('map');
    bm.addEventListener('click', function () { hideOverlay(); toMap(); });
    ovActions.appendChild(bm);
    overlay.classList.add('show'); overlay.setAttribute('aria-hidden', 'false');
  }
  function hideOverlay() { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); }

  /* --------------------------------------------------------------- sheet */
  function openSheet(title, html) { sheetTitle.textContent = title; sheetBody.innerHTML = html; sheet.classList.add('show'); sheet.setAttribute('aria-hidden', 'false'); }
  function closeSheet() { sheet.classList.remove('show'); sheet.setAttribute('aria-hidden', 'true'); }
  function helpSheet() {
    var mach = DATA.machines.map(function (m) {
      return '<div class="row"><span>' + bi(m.name) + '</span><b>' + fmt(m.cost) + ' · ' + fmt(m.cap) + ' ' + t('rate') + ' · ⚡' + fmt(m.power) + '</b></div>';
    }).join('');
    var prods = DATA.products.map(function (p) {
      return '<div class="row"><span>' + bi(p.name) + '</span><b>' + p.recipe.map(function (r) { return bi(MACH[r].name); }).join(' ← ') + '</b></div>';
    }).join('');
    var html = '<h3>' + (L === 'ar' ? 'الخط' : 'The line') + '</h3><ul>'
      + '<li>' + (L === 'ar' ? 'المنتج بيمشي على الخانات بالترتيب. الخانة لازم يكون فيها الماكينة الصح، ولو ناقصة الخط بيقف.' : 'The product moves through the slots in order. A slot needs the right machine; a gap stops the line.') + '</li>'
      + '<li>' + (L === 'ar' ? 'الصندوق اللي قدام كل ماكينة هو اللي مستني. اللي بيتكدس هو <b>الاختناق</b> — زوّدها الأول.' : 'The bin in front of each machine is what is waiting. The one piling up is the <b>bottleneck</b> — upgrade that first.') + '</li>'
      + '<li>' + (L === 'ar' ? 'كل يوم بتدفع صيانة وأجور قبل أي تحصيل. الطلبية بتدّي <b>عربون</b> يوم ما تقبلها.' : 'Every day you pay upkeep and wages before anything comes in. An order pays an <b>advance</b> the day you accept it.') + '</li>'
      + '<li>' + (L === 'ar' ? 'الماكينة محتاجة كهربا وطاقم. اللمبة الحمرا معناها إنها واقفة.' : 'A machine needs power and its crew. A red lamp means it is not running.') + '</li>'
      + '</ul><h3>' + (L === 'ar' ? 'الماكينات' : 'Machines') + '</h3>' + mach
      + '<h3>' + (L === 'ar' ? 'المنتجات' : 'Products') + '</h3>' + prods
      + '<div class="sheet-foot"><button class="btn" id="resetBtn" type="button">' + t('reset') + '</button></div>';
    openSheet(t('helpTitle'), html);
    var rb = $('resetBtn');
    if (rb) rb.addEventListener('click', function () {
      openSheet(t('reset'), '<p>' + t('resetAsk') + '</p><div class="sheet-foot">'
        + '<button class="btn btn--primary" id="rYes" type="button">' + t('yes') + '</button>'
        + '<button class="btn" id="rNo" type="button">' + t('no') + '</button></div>');
      $('rYes').addEventListener('click', function () { save.stars = {}; save.best = {}; save.run = null; persist(); closeSheet(); toast(t('resetDone')); if (st) toMap(); else renderMap(); });
      $('rNo').addEventListener('click', closeSheet);
    });
  }

  /* --------------------------------------------------------------- icons */
  function icon(kind) {
    var s = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
    switch (kind) {
      case 'cut': return '<svg viewBox="0 0 24 24" ' + s + '><circle cx="7" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><path d="M10 7l10 10M10 17L20 7"/></svg>';
      case 'weld': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M4 19l7-7"/><path d="M14 3l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></svg>';
      case 'press': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M5 4h14M12 4v6M6 10h12v3H6zM9 13v7M15 13v7"/></svg>';
      case 'paint': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M5 4h9v5H5z"/><path d="M14 6.5h4v5h-7v3"/><rect x="9.5" y="14.5" width="3" height="6" rx="1"/></svg>';
      case 'assembly': return '<svg viewBox="0 0 24 24" ' + s + '><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg>';
      case 'polish': return '<svg viewBox="0 0 24 24" ' + s + '><circle cx="12" cy="12" r="7"/><path d="M9 12l2 2 4-4"/></svg>';
      case 'pack': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v8l9 4 9-4V8"/><path d="M12 12v8"/></svg>';
      default: return '<svg viewBox="0 0 24 24" ' + s + '><rect x="5" y="5" width="14" height="14" rx="2" stroke-dasharray="3 3"/></svg>';
    }
  }

  /* ---------------------------------------------------------------- wire */
  $('dayBtn').addEventListener('click', nextDay);
  $('restartBtn').addEventListener('click', function () { if (idx >= 0) { save.run = null; persist(); openMission(idx); } });
  $('mapBtn').addEventListener('click', toMap);
  $('helpBtn').addEventListener('click', helpSheet);
  $('sheetClose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  overlay.addEventListener('click', function (e) { if (e.target === overlay) hideOverlay(); });
  $('soundBtn').addEventListener('click', function () {
    save.sound = !save.sound; document.body.classList.toggle('muted', !save.sound);
    this.setAttribute('aria-pressed', save.sound ? 'true' : 'false'); persist(); if (save.sound) sfx('tap');
  });
  $('langBtn').addEventListener('click', function () { L = L === 'ar' ? 'en' : 'ar'; save.lang = L; persist(); applyLang(); });

  function applyLang() {
    document.documentElement.lang = L;
    document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
    $('langBtn').firstChild.textContent = L === 'ar' ? 'EN' : 'ع';
    [].forEach.call(document.querySelectorAll('[data-i18n]'), function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $('brandName').textContent = bi(BRAND.name);
    $('brandSub').textContent = bi(BRAND.sub);
    $('mapTitle').textContent = bi(BRAND.name);
    $('mapFootName').textContent = BRAND.name.en;
    document.title = L === 'ar' ? 'سَلسَلة — خط إنتاج' : 'SALSALA — production line';
    if (st) renderAll(); else renderMap();
    renderMap();
  }

  function init() {
    document.body.classList.toggle('muted', !save.sound);
    $('soundBtn').setAttribute('aria-pressed', save.sound ? 'true' : 'false');
    $('brandLogo').innerHTML = BRAND.logo;
    $('mapLogo').innerHTML = BRAND.logo;
    applyLang();
    renderMap();
    /* #f07 opens level 7, #f07#p shows the bot's own run of it, and #walk
       drives the real buttons with real clicks so the tap path itself is
       tested, not just the engine. */
    var parts = (location.hash || '').split(/[#&+]/).filter(Boolean);
    var level = null, wantBot = false, wantWalk = false;
    parts.forEach(function (p) {
      var m = /^f(\d+)$/.exec(p);
      if (m) level = parseInt(m[1], 10) - 1;
      if (p === 'p') wantBot = true;
      if (p === 'walk') wantWalk = true;
    });
    if (level != null && level >= 0 && level < MISSIONS.length) {
      openMission(level);
      if (wantBot) { st = SIM.botPlay(mission); st.mission = mission; sel = -1; renderAll(); }
      if (wantWalk) walkTest();
    }
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  function walkTest() {
    var log = [];
    function click(el, name) { if (!el) { log.push(name + ':MISSING'); return false; } el.click(); log.push(name + ':ok'); return true; }
    var i = 0;
    if (!st) return;
    click(ordersEl.querySelector('.order'), 'order');
    var recipe = st.product ? PROD[st.product].recipe : [];
    recipe.forEach(function (step, k) {
      if (st.slots[k] && st.slots[k].type === step) return;
      click(lineEl.querySelector('.station[data-i="' + k + '"]'), 'slot' + k);
      var chip = paletteEl.querySelector('.chip[data-id="' + step + '"]');
      click(chip, 'buy' + step);
    });
    click(lineEl.querySelector('.station[data-i="0"]'), 'select0');
    click($('upBtn'), 'upgrade');
    click($('hireBtn'), 'hire');
    var before = st.day;
    for (var d = 0; d < 3; d++) click($('dayBtn'), 'day' + d);
    var cs = SIM.compute(st);
    log.push('day ' + before + '->' + st.day, 'rate ' + cs.rate, 'cash ' + Math.round(st.cash), 'made ' + st.made);
    document.title = 'WALK ' + log.join(' ');
  }

  init();
})();
