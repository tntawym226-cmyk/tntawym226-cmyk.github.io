/* محافظة (MAHAFZA) — screens, board, sound, save.
   The rules live in sim.js; this file only draws them and takes taps. */
(function () {
  'use strict';

  var SIM = window.MAHAFZA_SIM;
  var DATA = window.MAHAFZA_DATA;
  var MISSIONS = window.MAHAFZA_MISSIONS;
  var BRAND = window.MAHAFZA;
  var WEEKLY = window.MAHAFZA_WEEKLY;

  SIM.configure(DATA.buildings);
  var DEF = SIM.defs();

  /* ------------------------------------------------------------ strings */
  var T = {
    ar: {
      tagline: 'ابني محافظتك',
      intro: 'أرض فاضية، وميزانية، و٦٠ هدف. مدّ الطرق، ابني العمارات، وصّل الكهربا والمية والصحة والتعليم، وخد بالك من الرضا — المدينة بتكبر بمزاج الناس.',
      month: 'الشهر', cash: 'الكاش', pop: 'سكان', happy: 'رضا',
      nextMonth: 'الشهر الجاي', restart: 'من الأول', help: 'طريقة اللعب', mapShort: 'المراحل',
      goal: 'الهدف', chapter: 'باب', level: 'مرحلة',
      locked: 'اقفل المرحلة اللي قبلها الأول',
      poor: 'الكاش مش مكفي',
      taken: 'الخلية مش فاضية — اهدها الأول',
      lockedB: 'المبنى ده مش مفتوح في الفصل ده لسه',
      cant: 'مش ينفع يتحط هنا',
      notReach: 'بعيد عن الطريق — مش هيشتغل',
      onRoad: 'على الطريق',
      gate: 'بوابة المدينة',
      bulldoze: 'هدم',
      selectTool: 'اختار حاجة من تحت وحطها على الأرض',
      reach: 'الخلايا اللي حواليها خط دهبي دي اللي بيوصلها الطريق.',
      winTitle: 'المدينة قامت', loseTime: 'خلص الوقت', loseCash: 'الكاش خلص',
      winSub: 'الهدف اتحقق. المدينة اللي بنيتها فضلت واقفة.',
      loseTimeSub: 'الوقت خلص والهدف لسه. جرّب خطة تانية.',
      loseCashSub: 'الكاش نزل تحت الصفر شهرين ورا بعض. المدينة ما استحملتش.',
      again: 'جرّبها تاني', next: 'المرحلة اللي بعدها', map: 'المراحل',
      stars: 'نجوم', months: 'شهور', built: 'مباني', spent: 'اتصرف',
      par: 'أسرع فوز مسجّل', best: 'أحسن نتيجة',
      helpTitle: 'طريقة اللعب',
      reset: 'امسح التقدم', resetAsk: 'متأكد؟ هتمسح كل النجوم والمراحل المفتوحة.',
      resetDone: 'التقدم اتمسح', yes: 'أيوه', no: 'لأ',
      net: 'الصافي', perMonth: 'كل شهر',
      okGoal: 'الهدف اتحقق',
      h1: 'الشهر', h2: 'الفلوس', h3: 'الرضا', h4: 'الخدمات',
      served: 'موصول', unserved: 'مش موصول',
      upkeep: 'مصاريف', income: 'دخل', demand: 'مطلوب', supply: 'متاح',
      pct: '٪'
    },
    en: {
      tagline: 'Build your city',
      intro: 'Empty land, a budget and 60 targets. Lay roads, raise blocks, bring power, water, health and schools, and watch the mood of the street.',
      month: 'Month', cash: 'Cash', pop: 'People', happy: 'Happiness',
      nextMonth: 'Next month', restart: 'Start over', help: 'How to play', mapShort: 'Levels',
      goal: 'Target', chapter: 'Chapter', level: 'Level',
      locked: 'Finish the level before it first',
      poor: 'Not enough cash',
      taken: 'That cell is not empty — bulldoze it first',
      lockedB: 'That building is not open in this chapter yet',
      cant: 'It cannot go here',
      notReach: 'Too far from a road — it will not work',
      onRoad: 'On the road',
      gate: 'City gate',
      bulldoze: 'Demolish',
      selectTool: 'Pick something below and drop it on the land',
      reach: 'The cells inside the gold outline are the ones a road reaches.',
      winTitle: 'The city stands', loseTime: 'Out of time', loseCash: 'Out of cash',
      winSub: 'Target met. What you built is still standing.',
      loseTimeSub: 'The deadline came and the target did not. Try another plan.',
      loseCashSub: 'Cash sat below zero for two months running. The city could not carry it.',
      again: 'Play again', next: 'Next level', map: 'Levels',
      stars: 'stars', months: 'months', built: 'buildings', spent: 'spent',
      par: 'fastest recorded win', best: 'best result',
      helpTitle: 'How to play',
      reset: 'Erase progress', resetAsk: 'Sure? Every star and unlocked level goes.',
      resetDone: 'Progress erased', yes: 'Yes', no: 'No',
      net: 'net', perMonth: 'per month',
      okGoal: 'Target met',
      h1: 'Month', h2: 'Money', h3: 'Happiness', h4: 'Services',
      served: 'connected', unserved: 'not connected',
      upkeep: 'running costs', income: 'income', demand: 'needed', supply: 'supplied',
      pct: '%'
    }
  };

  var GOAL_LABEL = {
    pop: { ar: 'سكان', en: 'Population' },
    minPop: { ar: 'سكان', en: 'Population' },
    happy: { ar: 'رضا', en: 'Happiness' },
    health: { ar: 'تغطية صحية', en: 'Health cover' },
    school: { ar: 'تغطية تعليمية', en: 'School cover' },
    jobs: { ar: 'وظايف', en: 'Jobs' },
    pollutionMax: { ar: 'تلوث', en: 'Pollution' }
  };

  /* --------------------------------------------------------------- save */
  var KEY = 'mahafza-v1';
  var save = { stars: {}, best: {}, sound: true, lang: 'ar', week: null, bestWeek: 0 };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') {
        save.stars = o.stars || {};
        save.best = o.best || {};
        save.sound = o.sound !== false;
        save.lang = o.lang === 'en' ? 'en' : 'ar';
        save.week = o.week || null;
        save.bestWeek = o.bestWeek || 0;
      }
    }
  } catch (e) {}
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
  }

  var L = save.lang;
  function t(k) { return (T[L] && T[L][k]) || T.ar[k] || k; }
  function bi(obj) { return obj ? (obj[L] || obj.ar || obj.en || '') : ''; }

  function fmt(n) {
    var neg = n < 0;
    var v = String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (L === 'ar') v = v.replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }).replace(/,/g, '٬');
    return (neg ? (L === 'ar' ? '−' : '-') : '') + v;
  }
  function pct(n) { return fmt(n) + t('pct'); }

  /* -------------------------------------------------------------- audio */
  var AC = null;
  function ac() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { AC = null; }
    return AC;
  }
  function tone(freq, dur, type, vol, delay) {
    if (!save.sound) return;
    var a = ac(); if (!a) return;
    if (a.state === 'suspended') a.resume();
    var t0 = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sfx(name) {
    if (name === 'build') { tone(520, 0.08, 'triangle', 0.05); tone(780, 0.06, 'sine', 0.03, 0.05); }
    else if (name === 'road') tone(320, 0.06, 'square', 0.028);
    else if (name === 'no') tone(150, 0.13, 'sawtooth', 0.045);
    else if (name === 'month') { tone(300, 0.05, 'triangle', 0.035); }
    else if (name === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'sine', 0.055, i * 0.09); }); }
    else if (name === 'lose') { [330, 262, 196].forEach(function (f, i) { tone(f, 0.28, 'triangle', 0.05, i * 0.11); }); }
    else if (name === 'tap') tone(640, 0.04, 'sine', 0.03);
  }

  /* --------------------------------------------------------------- dom */
  function $(id) { return document.getElementById(id); }
  var mapScreen = $('mapScreen'), gameScreen = $('gameScreen');
  var chaptersEl = $('chapters'), mapBar = $('mapBar'), mapProgress = $('mapProgress');
  var hudMonth = $('hudMonth'), hudCash = $('hudCash'), hudNet = $('hudNet');
  var hudPop = $('hudPop'), hudHappy = $('hudHappy');
  var goalCard = $('goalCard'), paletteEl = $('palette'), boardWrap = $('boardWrap');
  var canvas = $('board'), ctx = canvas.getContext('2d'), fxEl = $('boardFx'), hintEl = $('boardHint');
  var overlay = $('overlay'), ovStars = $('ovStars'), ovTitle = $('ovTitle'), ovSub = $('ovSub');
  var ovStats = $('ovStats'), ovActions = $('ovActions');
  var sheet = $('sheet'), sheetTitle = $('sheetTitle'), sheetBody = $('sheetBody');
  var toastEl = $('toast');

  /* ------------------------------------------------------------- state */
  var st = null, mission = null, missionIndex = -1;
  var tool = null, sel = -1;
  var cell = 0, boardPx = 0, dpr = Math.min(window.devicePixelRatio || 1, 3);
  var anim = {}, dirty = true, visible = false;
  var toastTimer = null;

  function toast(msg, bad) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('bad', !!bad);
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function hint(msg, bad) {
    if (!msg) { hintEl.classList.remove('show'); return; }
    hintEl.textContent = msg;
    hintEl.classList.toggle('bad', !!bad);
    hintEl.classList.add('show');
  }

  /* ------------------------------------------------------------- weekly */
  /* Three tasks a week, counted from what the player actually does. The week
     rolls itself: a new ISO week starts a fresh board and keeps the best one. */
  var week = null;
  function rollWeek() {
    var id = WEEKLY.weekId(new Date());
    if (!save.week || save.week.id !== id) {
      save.week = { id: id, counts: {}, done: 0 };
      persist();
    }
    week = save.week;
  }
  function weekTasks() { return WEEKLY.draw(week.id); }
  function weekBump(kind, value) {
    if (!week) return;
    var before = week.done;
    WEEKLY.bump(week.counts, kind, value);
    week.done = weekTasks().filter(function (t) {
      return WEEKLY.progress(t, week.counts).done;
    }).length;
    if (week.done > before) {
      sfx('win');
      toast((L === 'ar' ? 'مهمة الأسبوع خلصت — ' : 'Weekly task done — ') + fmt(week.done) + '/' + fmt(3));
      if (week.done > save.bestWeek) save.bestWeek = week.done;
    }
    persist();
    if (!gameScreen.hidden) { /* nothing on the game screen shows it */ }
  }
  function renderWeek() {
    var card = $('weekCard');
    if (!card) return;
    if (!week) rollWeek();
    var tasks = weekTasks();
    var rows = tasks.map(function (t) {
      var p = WEEKLY.progress(t, week.counts);
      return '<div class="week-row' + (p.done ? ' done' : '') + '">'
        + '<span class="week-lab">' + bi(t) + '</span>'
        + '<span class="week-n">' + fmt(Math.min(p.have, p.target)) + ' / ' + fmt(p.target) + '</span>'
        + '<span class="week-bar"><i style="width:' + Math.round(p.pct * 100) + '%"></i></span>'
        + '</div>';
    }).join('');
    card.innerHTML = '<div class="week-head"><span class="week-title">'
      + (L === 'ar' ? 'مهام الأسبوع' : 'This week') + '</span>'
      + '<span class="week-best">' + (L === 'ar' ? 'أحسن أسبوع ' : 'Best week ') + fmt(save.bestWeek) + '/' + fmt(3) + '</span></div>'
      + rows;
  }

  /* --------------------------------------------------------------- map */
  function starsFor(m, months) {
    if (months <= m.par) return 3;
    if (months <= m.par + 2) return 2;
    return 1;
  }
  function isUnlocked(i) {
    if (i === 0) return true;
    return !!save.stars[MISSIONS[i - 1].id];
  }

  function renderMap() {
    chaptersEl.innerHTML = '';
    var done = 0;
    MISSIONS.forEach(function (m) { if (save.stars[m.id]) done++; });
    mapBar.style.width = (done / MISSIONS.length * 100) + '%';
    mapProgress.textContent = fmt(done) + ' / ' + fmt(MISSIONS.length);

    var nextIndex = 0;
    for (var i = 0; i < MISSIONS.length; i++) { if (!save.stars[MISSIONS[i].id]) { nextIndex = i; break; } }

    DATA.chapters.forEach(function (ch, ci) {
      var list = MISSIONS.filter(function (m) { return m.ch === ch.n; });
      if (!list.length) return;
      var box = document.createElement('section');
      box.className = 'chapter';
      var head = document.createElement('div');
      head.className = 'chapter-head';
      head.innerHTML = '<span class="chapter-n">' + fmt(ch.n) + '</span>'
        + '<span class="chapter-title">' + bi(ch.title) + '</span>'
        + '<span class="chapter-sub">' + bi(ch.sub) + '</span>';
      box.appendChild(head);
      var grid = document.createElement('div');
      grid.className = 'levels';
      list.forEach(function (m) {
        var idx = MISSIONS.indexOf(m);
        var stars = save.stars[m.id] || 0;
        var unlocked = isUnlocked(idx);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'lvl' + (stars ? ' lvl--done' : '') + (unlocked ? '' : ' lvl--locked') + (idx === nextIndex ? ' lvl--next' : '');
        b.setAttribute('aria-label', t('level') + ' ' + fmt(idx + 1) + ' — ' + bi(m.name) + (stars ? ' — ' + fmt(stars) + ' ' + t('stars') : ''));
        b.innerHTML = unlocked
          ? '<span class="lvl-n">' + fmt(idx + 1) + '</span><span class="lvl-name">' + bi(m.name) + '</span>'
            + '<span class="lvl-stars">' + starRow(stars) + '</span>'
          : '<span class="lvl-n">' + icon('lock') + '</span>';
        b.addEventListener('click', function () {
          if (!unlocked) { sfx('no'); toast(t('locked')); return; }
          sfx('tap');
          openMission(idx);
        });
        grid.appendChild(b);
      });
      box.appendChild(grid);
      chaptersEl.appendChild(box);
    });

    renderWeek();

    var tipsBox = document.querySelector('[data-tips]');
    if (tipsBox) {
      tipsBox.innerHTML = '';
      DATA.tips.forEach(function (tip) {
        var p = document.createElement('p');
        p.className = 'tip';
        p.textContent = bi(tip);
        tipsBox.appendChild(p);
      });
    }
  }
  function starRow(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆';
    return s;
  }

  /* -------------------------------------------------------------- start */
  function openMission(idx) {
    missionIndex = idx;
    mission = MISSIONS[idx];
    st = SIM.newState(mission);
    tool = null; sel = -1; anim = {};
    mapScreen.hidden = true;
    gameScreen.hidden = false;
    visible = true;
    buildPalette();
    renderAll();
    resizeBoard();
    hint(t('selectTool'));
    setTimeout(function () { hint(''); }, 2600);
    wake();
  }

  function toMap() {
    visible = false;
    gameScreen.hidden = true;
    mapScreen.hidden = false;
    st = null; mission = null;
    renderMap();
  }

  /* ------------------------------------------------------------ palette */
  function buildPalette() {
    paletteEl.innerHTML = '';
    /* Demolish goes first: it is the one tool that must never be off-screen,
       and it makes the row visibly continue past the edge. */
    var bd = document.createElement('button');
    bd.type = 'button';
    bd.className = 'chip chip--tool';
    bd.innerHTML = '<span class="chip-ic">' + icon('bulldoze') + '</span><span class="chip-name">' + t('bulldoze') + '</span><span class="chip-cost">0</span>';
    bd.addEventListener('click', function () { setTool('bulldoze'); });
    paletteEl.appendChild(bd);
    (mission.unlocked === 'all'
      ? DATA.buildings
      : DATA.buildings.filter(function (b) { return mission.unlocked.indexOf(b.id) >= 0; })
    ).forEach(addChip);
    paletteEl.scrollLeft = 0;
    syncPalette();
    setTimeout(updatePaletteFade, 0);
  }

  /* A soft edge on the side that still has chips past it, so the row looks
     like something you can pull instead of something that got cut. */
  function updatePaletteFade() {
    var max = paletteEl.scrollWidth - paletteEl.clientWidth;
    var x = Math.abs(paletteEl.scrollLeft);
    paletteEl.classList.toggle('more-end', max > 2 && x < max - 2);
    paletteEl.classList.toggle('more-start', max > 2 && x > 2);
  }
  function addChip(b) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'chip';
    el.dataset.id = b.id;
    el.innerHTML = '<span class="chip-ic">' + icon(b.shape) + '</span><span class="chip-name">' + bi(b.name) + '</span><span class="chip-cost">' + fmt(b.cost) + '</span>';
    el.addEventListener('click', function () {
      if (st.cash < b.cost) { sfx('no'); toast(t('poor')); return; }
      setTool(b.id);
    });
    paletteEl.appendChild(el);
  }
  function setTool(id) {
    tool = (tool === id) ? null : id;
    sfx('tap');
    syncPalette();
    if (tool && tool !== 'bulldoze') hint(t('reach'));
    else if (tool === 'bulldoze') hint(t('bulldoze'));
    else hint('');
    dirty = true;
    wake();
  }
  function syncPalette() {
    [].forEach.call(paletteEl.children, function (el) {
      var id = el.dataset.id;
      el.classList.toggle('sel', (tool === id) || (id === undefined && tool === 'bulldoze'));
      if (id) el.classList.toggle('poor', st.cash < DEF[id].cost);
    });
  }

  /* --------------------------------------------------------------- hud */
  function renderAll() {
    if (!st) return;
    var cs = SIM.compute(st);
    var gs = SIM.goalState(st, cs);
    hudMonth.textContent = fmt(st.month) + ' / ' + fmt(mission.months);
    hudCash.textContent = fmt(st.cash);
    hudNet.textContent = (cs.net >= 0 ? '+' : '') + fmt(cs.net) + ' ' + t('perMonth');
    hudNet.className = 'hud-s ' + (cs.net >= 0 ? 'pos' : 'neg');
    hudPop.textContent = fmt(st.pop);
    hudHappy.textContent = fmt(Math.round(cs.happiness));
    hudHappy.parentNode.classList.toggle('warn', cs.happiness < 35);

    var items = gs.items.slice().sort(function (a, b) {
      return (a.k === 'minPop' ? 1 : 0) - (b.k === 'minPop' ? 1 : 0);
    }).map(function (it) {
      var label = GOAL_LABEL[it.k] ? bi(GOAL_LABEL[it.k]) : it.k;
      var isPct = it.k === 'health' || it.k === 'school';
      var v = isPct ? pct(it.v) : fmt(it.v);
      var tv = (it.max ? '≤ ' : '') + (isPct ? pct(it.t) : fmt(it.t));
      return '<span class="goal-item ' + (it.ok ? 'ok' : 'no') + '">' + label + ': <b>' + v + '</b> / ' + tv + '</span>';
    }).join('');
    goalCard.innerHTML = '<div class="goal-top"><span class="goal-name">' + bi(mission.name) + '</span>'
      + '<span class="goal-pct">' + (gs.ok ? t('okGoal') : pct(Math.round(gs.pct * 100))) + '</span></div>'
      + '<div class="goal-bar"><i style="width:' + Math.round(gs.pct * 100) + '%"></i></div>'
      + '<div class="goal-items">' + items + '</div>';

    renderStats(cs);
    syncPalette();
    updatePaletteFade();
    $('monthBtn').disabled = !!st.over;
    dirty = true;
    wake();
  }

  function renderStats(cs) {
    function pill(label, value, bad) {
      return '<span class="stat' + (bad ? ' bad' : '') + '">' + label + ' <b>' + value + '</b></span>';
    }
    var out = [];
    /* Every pill is "how much of the demand is covered", so 100% means fine
       and anything less is red — the same reading for all five. */
    out.push(pill(L === 'ar' ? 'كهربا' : 'Power', pct(Math.min(100, Math.round(cs.powerRatio * 100))), cs.powerRatio < 0.999));
    out.push(pill(L === 'ar' ? 'مية' : 'Water', pct(Math.min(100, Math.round(cs.waterRatio * 100))), cs.waterRatio < 0.999));
    if (cs.housing > 0) {
      out.push(pill(L === 'ar' ? 'صحة' : 'Health', pct(Math.round(cs.healthCov * 100)), cs.healthCov < 0.995));
      out.push(pill(L === 'ar' ? 'تعليم' : 'School', pct(Math.round(cs.schoolCov * 100)), cs.schoolCov < 0.995));
      out.push(pill(L === 'ar' ? 'وظايف' : 'Jobs', pct(Math.min(100, Math.round(cs.employment * 100))), cs.employment < 0.9));
    }
    $('boardStats').innerHTML = out.join('');
  }

  /* ------------------------------------------------------------- board */
  function resizeBoard() {
    if (!st) return;
    var r = boardWrap.getBoundingClientRect();
    var pad = 8;
    var size = Math.max(120, Math.min(r.width - pad * 2, r.height - pad * 2));
    boardPx = Math.floor(size);
    cell = Math.floor(boardPx / st.n);
    boardPx = cell * st.n;
    canvas.width = Math.round(boardPx * dpr);
    canvas.height = Math.round(boardPx * dpr);
    canvas.style.width = boardPx + 'px';
    canvas.style.height = boardPx + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
    wake();
  }

  function wake() {
    if (!visible) return;
    if (wake.pending) return;
    wake.pending = true;
    requestAnimationFrame(function () {
      wake.pending = false;
      if (!visible) return;
      draw();
      if (animating()) wake();
    });
  }
  function animating() {
    var now = performance.now();
    for (var k in anim) { if (now - anim[k] < 260) return true; }
    return false;
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function draw() {
    if (!st || !cell) return;
    var n = st.n, cs = SIM.compute(st), now = performance.now();
    ctx.clearRect(0, 0, boardPx, boardPx);

    // ground
    var g = ctx.createLinearGradient(0, 0, boardPx, boardPx);
    g.addColorStop(0, '#0E1822');
    g.addColorStop(1, '#0A1017');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, boardPx, boardPx);

    var reach = cs.reach;
    for (var i = 0; i < n * n; i++) {
      var x = (i % n) * cell, y = ((i / n) | 0) * cell;
      drawTile(i, x, y, st.terrain[i], st.cells[i], reach[i]);
    }

    // reach outline when a tool is picked
    if (tool && tool !== 'bulldoze') {
      ctx.save();
      ctx.strokeStyle = 'rgba(227,168,87,.55)';
      ctx.lineWidth = 1.5;
      for (var j = 0; j < n * n; j++) {
        if (!reach[j] || st.cells[j] || st.terrain[j]) continue;
        var rx = (j % n) * cell, ry = ((j / n) | 0) * cell;
        ctx.strokeRect(rx + 1, ry + 1, cell - 2, cell - 2);
      }
      ctx.restore();
    }

    // selection
    if (sel >= 0) {
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      roundRect(ctx, (sel % n) * cell + 1, ((sel / n) | 0) * cell + 1, cell - 2, cell - 2, 6);
      ctx.stroke();
      ctx.restore();
    }

    // gate marker
    var gx = (st.gate % n) * cell, gy = ((st.gate / n) | 0) * cell;
    ctx.save();
    ctx.fillStyle = 'rgba(227,168,87,.9)';
    ctx.beginPath();
    ctx.arc(gx + cell / 2, gy + cell / 2, Math.max(2.5, cell * 0.11), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTile(i, x, y, terrain, id, reached) {
    var pad = Math.max(1, cell * 0.05);
    var w = cell - pad * 2;
    // base ground
    if (!terrain && !id) {
      ctx.fillStyle = reached ? 'rgba(78,154,145,.10)' : 'rgba(255,255,255,.022)';
      roundRect(ctx, x + pad, y + pad, w, w, Math.max(2, cell * 0.16));
      ctx.fill();
    }
    if (terrain === 'water') {
      /* no gap between water cells: a river should read as one body */
      var wg = ctx.createLinearGradient(x, y, x, y + cell);
      wg.addColorStop(0, '#1C4B72');
      wg.addColorStop(1, '#16395A');
      ctx.fillStyle = wg;
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = 'rgba(140,205,255,.16)';
      ctx.lineWidth = Math.max(1, cell * 0.03);
      var t = performance.now() / 1400;
      for (var k2 = 0; k2 < 2; k2++) {
        ctx.beginPath();
        var yy = y + cell * (0.36 + k2 * 0.28) + Math.sin(t + i + k2) * cell * 0.03;
        ctx.moveTo(x + cell * 0.14, yy);
        ctx.quadraticCurveTo(x + cell * 0.5, yy + cell * 0.08, x + cell * 0.86, yy);
        ctx.stroke();
      }
      return;
    }
    if (terrain === 'rock') {
      ctx.fillStyle = '#39424E';
      roundRect(ctx, x + pad, y + pad, w, w, Math.max(2, cell * 0.16));
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.beginPath();
      ctx.arc(x + cell * 0.38, y + cell * 0.42, cell * 0.14, 0, Math.PI * 2);
      ctx.arc(x + cell * 0.62, y + cell * 0.58, cell * 0.10, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (terrain === 'farm') {
      ctx.fillStyle = '#2C3A26';
      roundRect(ctx, x + pad, y + pad, w, w, Math.max(2, cell * 0.16));
      ctx.fill();
      ctx.strokeStyle = 'rgba(150,190,110,.35)';
      ctx.lineWidth = 1;
      for (var k = 1; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(x + pad + 2, y + pad + (w * k / 3));
        ctx.lineTo(x + pad + w - 2, y + pad + (w * k / 3));
        ctx.stroke();
      }
      return;
    }
    if (!id) return;
    if (id === 'road') { drawRoad(x, y, i); return; }
    drawBuilding(id, x, y, i);
  }

  function drawRoad(x, y, i) {
    var n = st.n;
    ctx.save();
    ctx.fillStyle = '#222B36';
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + .5, y + .5, cell - 1, cell - 1);
    // dashed centre line along the direction of neighbouring roads
    var r = (i / n) | 0, c = i % n;
    var up = r > 0 && st.cells[i - n] === 'road';
    var down = r < n - 1 && st.cells[i + n] === 'road';
    var left = c > 0 && st.cells[i - 1] === 'road';
    var right = c < n - 1 && st.cells[i + 1] === 'road';
    ctx.strokeStyle = 'rgba(227,168,87,.42)';
    ctx.lineWidth = Math.max(1, cell * 0.045);
    ctx.setLineDash([cell * 0.16, cell * 0.14]);
    ctx.beginPath();
    if (up || down) { ctx.moveTo(x + cell / 2, y + (up ? 0 : cell / 2)); ctx.lineTo(x + cell / 2, y + (down ? cell : cell / 2)); }
    if (left || right) { ctx.moveTo(x + (left ? 0 : cell / 2), y + cell / 2); ctx.lineTo(x + (right ? cell : cell / 2), y + cell / 2); }
    ctx.stroke();
    ctx.restore();
  }

  function drawBuilding(id, x, y, i) {
    var d = DEF[id], n = st.n;
    var t0 = anim[i];
    var s = 1;
    if (t0) {
      var p = Math.min(1, (performance.now() - t0) / 240);
      s = 0.55 + 0.45 * (1 - Math.pow(1 - p, 3));
    }
    var cx = x + cell / 2, base = y + cell * 0.86;
    ctx.save();
    ctx.translate(cx, base);
    ctx.scale(s, s);
    ctx.translate(-cx, -base);

    var bw = cell * 0.74, bh = cell * 0.56;
    var col = d.color || '#8A93A0';

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath();
    ctx.ellipse(cx, base + cell * 0.02, bw * 0.52, cell * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();

    function block(w2, h2, color, top) {
      var bx = cx - w2 / 2, by = base - h2;
      var g2 = ctx.createLinearGradient(bx, by, bx, base);
      g2.addColorStop(0, color);
      g2.addColorStop(1, shade(color, -0.35));
      ctx.fillStyle = g2;
      roundRect(ctx, bx, by, w2, h2, Math.max(1.5, cell * 0.06));
      ctx.fill();
      if (top !== false) {
        ctx.fillStyle = shade(color, 0.22);
        roundRect(ctx, bx, by, w2, Math.max(2, h2 * 0.16), Math.max(1.5, cell * 0.06));
        ctx.fill();
      }
      return { bx: bx, by: by, w: w2, h: h2 };
    }
    function windows(box, cols, rows) {
      ctx.fillStyle = 'rgba(255,214,150,.85)';
      var gapx = box.w / (cols + 0.4), gapy = box.h / (rows + 0.6);
      var ww = Math.max(1, gapx * 0.42), wh = Math.max(1, gapy * 0.4);
      for (var a = 0; a < cols; a++) {
        for (var b = 0; b < rows; b++) {
          if ((a + b + i) % 3 === 0) continue;
          ctx.fillRect(box.bx + gapx * (a + 0.4), box.by + gapy * (b + 0.55), ww, wh);
        }
      }
    }

    if (d.shape === 'low') {
      var b1 = block(bw, bh, col); windows(b1, 3, 3);
    } else if (d.shape === 'tower') {
      var b2 = block(bw * 0.86, cell * 0.8, col); windows(b2, 3, 5);
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = Math.max(1, cell * 0.03);
      ctx.beginPath();
      ctx.moveTo(cx, base - cell * 0.8);
      ctx.lineTo(cx, base - cell * 0.92);
      ctx.stroke();
    } else if (d.shape === 'shop') {
      var b3 = block(bw * 1.05, bh * 0.72, col); windows(b3, 4, 1);
      ctx.fillStyle = 'rgba(227,168,87,.85)';
      ctx.fillRect(b3.bx, b3.by + b3.h * 0.55, b3.w, Math.max(1.5, cell * 0.07));
    } else if (d.shape === 'factory') {
      var b4 = block(bw * 1.05, bh * 0.66, col, false); windows(b4, 4, 1);
      ctx.fillStyle = shade(col, -0.15);
      ctx.fillRect(cx + bw * 0.18, base - cell * 0.72, cell * 0.13, cell * 0.34);
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.beginPath();
      ctx.arc(cx + bw * 0.245, base - cell * 0.78, cell * 0.06, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.shape === 'plant') {
      var b5 = block(bw, bh * 0.66, col);
      ctx.fillStyle = '#FFE9B8';
      ctx.beginPath();
      ctx.moveTo(cx + cell * 0.06, b5.by + cell * 0.06);
      ctx.lineTo(cx - cell * 0.06, b5.by + cell * 0.2);
      ctx.lineTo(cx + cell * 0.01, b5.by + cell * 0.2);
      ctx.lineTo(cx - cell * 0.05, b5.by + cell * 0.32);
      ctx.closePath();
      ctx.fill();
    } else if (d.shape === 'water') {
      var b6 = block(bw * 0.8, bh * 0.4, shade(col, -0.2), false);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx, base - cell * 0.46, bw * 0.42, cell * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(190,230,255,.7)';
      ctx.beginPath();
      ctx.ellipse(cx - bw * 0.08, base - cell * 0.5, bw * 0.14, cell * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.shape === 'clinic') {
      var b7 = block(bw, bh * 0.8, col); windows(b7, 3, 2);
      ctx.fillStyle = '#FFF2F0';
      var cw = Math.max(2, cell * 0.07), ch = Math.max(6, cell * 0.24);
      ctx.fillRect(cx - cw / 2, b7.by + cell * 0.12, cw, ch);
      ctx.fillRect(cx - ch / 2, b7.by + cell * 0.12 + ch / 2 - cw / 2, ch, cw);
    } else if (d.shape === 'school') {
      var b8 = block(bw * 1.05, bh * 0.66, col); windows(b8, 4, 2);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.fillRect(cx - bw * 0.5, base - cell * 0.2, bw, Math.max(1, cell * 0.03));
    } else if (d.shape === 'park') {
      ctx.fillStyle = shade(col, -0.25);
      roundRect(ctx, cx - bw * 0.55, base - cell * 0.16, bw * 1.1, cell * 0.16, cell * 0.05);
      ctx.fill();
      ctx.fillStyle = col;
      [[-0.18, 0.34], [0.16, 0.4], [0.02, 0.22]].forEach(function (p, idx) {
        ctx.beginPath();
        ctx.arc(cx + bw * p[0], base - cell * p[1], cell * (0.11 - idx * 0.01), 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();

    if (cs_unserved(i)) {
      ctx.fillStyle = '#D9695F';
      ctx.beginPath();
      ctx.arc(x + cell * 0.8, y + cell * 0.2, Math.max(2, cell * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  var _unserved = null, _unservedFor = null;
  function cs_unserved(i) {
    if (!st) return false;
    if (_unservedFor !== st) { _unserved = {}; SIM.compute(st).unserved.forEach(function (k) { _unserved[k] = 1; }); _unservedFor = st; }
    return !!_unserved[i];
  }
  function shade(hex, amt) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!m) return hex;
    var r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    function mix(v) { return Math.max(0, Math.min(255, Math.round(v + 255 * amt))); }
    return 'rgb(' + mix(r) + ',' + mix(g) + ',' + mix(b) + ')';
  }

  /* -------------------------------------------------------------- input */
  function cellAt(ev) {
    var r = canvas.getBoundingClientRect();
    var x = (ev.clientX - r.left) / r.width;
    var y = (ev.clientY - r.top) / r.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return -1;
    var c = Math.min(st.n - 1, Math.floor(x * st.n));
    var rr = Math.min(st.n - 1, Math.floor(y * st.n));
    return rr * st.n + c;
  }

  var painting = false, lastPaint = -1;
  canvas.addEventListener('pointerdown', function (ev) {
    if (!st || st.over) return;
    var i = cellAt(ev);
    if (i < 0) return;
    painting = true; lastPaint = i;
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    act(i);
  });
  canvas.addEventListener('pointermove', function (ev) {
    if (!painting || !st || st.over) return;
    if (tool !== 'road' && tool !== 'bulldoze') return;
    var i = cellAt(ev);
    if (i < 0 || i === lastPaint) return;
    lastPaint = i;
    act(i);
  });
  window.addEventListener('pointerup', function () { painting = false; lastPaint = -1; });

  function act(i) {
    if (tool === 'bulldoze') {
      var r = SIM.bulldoze(st, i);
      if (r.ok) { delete anim[i]; sfx('road'); sel = -1; hint(''); }
      else { sfx('no'); hint(i === st.gate ? t('gate') : '', true); }
      renderAll();
      return;
    }
    if (tool) {
      /* a building that a road cannot reach never gets built: say so and take
         nothing. The player is charged only for what actually goes up. */
      if (tool !== 'road' && !st.cells[i]) {
        var cs0 = SIM.compute(st);
        if (!cs0.reach[i]) { sfx('no'); hint(t('notReach'), true); return; }
      }
      var res = SIM.place(st, i, tool);
      if (!res.ok) {
        sfx('no');
        if (res.why === 'cash') toast(t('poor'), true);
        else if (res.why === 'terrain') hint(t('notReach'), true);
        else if (res.why === 'gate') hint(t('gate'), true);
        else if (res.why === 'taken') hint(t('taken'), true);
        else if (res.why === 'locked') hint(t('lockedB'), true);
        else hint(t('cant'), true);   /* never refuse without saying why */
        return;
      }
      anim[i] = performance.now();
      sfx(tool === 'road' ? 'road' : 'build');
      if (tool !== 'road') {
        weekBump('built', 1);
        if ((DEF[tool].houses || 0) > 0) weekBump('houses', 1);
      }
      hint('');
      /* placed fine, but out of the road's reach: say so without refusing */
      if (tool !== 'road' && !SIM.compute(st).reach[i]) hint(t('notReach'), true);
      renderAll();
      return;
    }
    // no tool: inspect
    sel = (sel === i) ? -1 : i;
    var id = st.cells[i];
    if (id && id !== 'road') {
      var d = DEF[id];
      var parts = [];
      if (d.houses) parts.push(fmt(d.houses) + ' ' + t('pop'));
      if (d.jobs) parts.push(fmt(d.jobs) + ' ' + t('jobs'));
      if (d.power) parts.push((d.power > 0 ? '−' : '+') + fmt(Math.abs(d.power)) + ' ⚡');
      if (d.water) parts.push((d.water > 0 ? '−' : '+') + fmt(Math.abs(d.water)) + ' 💧');
      parts.push(t('upkeep') + ' ' + fmt(d.upkeep));
      var csx = SIM.compute(st);
      hint(bi(d.name) + ' · ' + parts.join(' · ') + (csx.unserved.indexOf(i) >= 0 ? ' · ' + t('unserved') : ''), csx.unserved.indexOf(i) >= 0);
    } else if (id === 'road') {
      hint(i === st.gate ? t('gate') : t('onRoad'));
    } else {
      hint(bi(DATA.buildings[0].desc));
    }
    dirty = true;
    wake();
  }

  /* ------------------------------------------------------------- month */
  function nextMonth() {
    if (!st || st.over) return;
    var res = SIM.advance(st);
    if (!res) return;
    sel = -1;
    hint('');
    sfx('month');
    weekBump('months', 1);
    weekBump('pop', res.rec.pop);
    weekBump('happy', res.rec.happiness);
    weekBump('health', res.rec.health);
    weekBump('school', res.rec.school);
    weekBump('jobs', res.rec.jobs);
    if (res.rec.net !== 0) floatNumber((res.rec.net > 0 ? '+' : '') + fmt(res.rec.net), res.rec.net < 0);
    renderAll();
    if (res.events && res.events.length) {
      res.events.forEach(function (ev, i) {
        setTimeout(function () { toast(bi(ev.text), true); sfx('no'); }, 120 + i * 1100);
      });
    }
    if (st.over) setTimeout(endGame, 240);
  }

  function floatNumber(text, bad) {
    var el = document.createElement('div');
    el.className = 'fx-num' + (bad ? ' bad' : '');
    el.textContent = text;
    el.style.left = '50%';
    el.style.top = '46%';
    el.style.transform = 'translateX(-50%)';
    fxEl.appendChild(el);
    setTimeout(function () { el.remove(); }, 1000);
  }

  function endGame() {
    var cs = SIM.compute(st);
    var win = st.over === 'win';
    var stars = win ? starsFor(mission, st.wonAt) : 0;
    if (win) {
      var prev = save.stars[mission.id] || 0;
      save.stars[mission.id] = Math.max(prev, stars);
      var pb = save.best[mission.id];
      if (!pb || st.wonAt < pb) save.best[mission.id] = st.wonAt;
      weekBump('levels', 1);
      persist();
      sfx('win');
    } else {
      sfx('lose');
    }
    ovStars.innerHTML = win ? starRow(stars) : '';
    ovTitle.textContent = win ? t('winTitle') : (st.reason === 'bankrupt' ? t('loseCash') : t('loseTime'));
    ovSub.textContent = win ? t('winSub') : (st.reason === 'bankrupt' ? t('loseCashSub') : t('loseTimeSub'));
    var rows = [
      [t('pop'), fmt(st.pop)],
      [t('cash'), fmt(st.cash)],
      [t('happy'), fmt(Math.round(cs.happiness))],
      [t('months'), fmt(win ? st.wonAt : st.month) + ' / ' + fmt(mission.months)],
      [t('built'), fmt(Object.keys(st.built).reduce(function (a, k) { return a + st.built[k]; }, 0))],
      [t('spent'), fmt(st.spent)],
      [t('par'), fmt(mission.par) + ' ' + t('months')]
    ];
    ovStats.innerHTML = rows.map(function (r) {
      return '<div class="ov-stat"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    }).join('');
    ovActions.innerHTML = '';
    if (win && missionIndex < MISSIONS.length - 1) {
      var bn = document.createElement('button');
      bn.type = 'button'; bn.className = 'btn btn--primary'; bn.textContent = t('next');
      bn.addEventListener('click', function () { hideOverlay(); openMission(missionIndex + 1); });
      ovActions.appendChild(bn);
    }
    var br = document.createElement('button');
    br.type = 'button'; br.className = 'btn' + (win ? '' : ' btn--primary'); br.textContent = t('again');
    br.addEventListener('click', function () { hideOverlay(); openMission(missionIndex); });
    ovActions.appendChild(br);
    var bm = document.createElement('button');
    bm.type = 'button'; bm.className = 'btn'; bm.textContent = t('map');
    bm.addEventListener('click', function () { hideOverlay(); toMap(); });
    ovActions.appendChild(bm);
    showOverlay();
  }
  function showOverlay() { overlay.classList.add('show'); overlay.setAttribute('aria-hidden', 'false'); }
  function hideOverlay() { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); }

  /* -------------------------------------------------------------- sheet */
  function openSheet(title, html) {
    sheetTitle.textContent = title;
    sheetBody.innerHTML = html;
    sheet.classList.add('show');
    sheet.setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    sheet.classList.remove('show');
    sheet.setAttribute('aria-hidden', 'true');
  }

  function helpSheet() {
    var bl = DATA.buildings.map(function (b) {
      return '<div class="row"><span>' + bi(b.name) + '</span><b>' + fmt(b.cost) + ' · ' + t('upkeep') + ' ' + fmt(b.upkeep) + '</b></div>';
    }).join('');
    var html = ''
      + '<h3>' + t('h1') + '</h3><ul>'
      + '<li>' + (L === 'ar'
        ? 'كل شهر بتقبض <b>ضرايب السكان + وظايف المحلات</b>، وبتدفع <b>مصاريف كل مبنى</b> (حتى اللي مش موصول).'
        : 'Each month you collect <b>tax from residents and shops</b> and pay <b>every building\'s running cost</b>, connected or not.') + '</li>'
      + '<li>' + (L === 'ar'
        ? 'الكاش لو نزل تحت الصفر شهرين ورا بعض، المدينة بتفلس والمرحلة تخلص.'
        : 'If cash sits below zero for two months running, the city goes bust and the level ends.') + '</li>'
      + '</ul>'
      + '<h3>' + t('h4') + '</h3><ul>'
      + '<li>' + (L === 'ar'
        ? 'الطريق بيخدم <b>خليتين حواليه</b>. أي مبنى بره الخدمة دي مش بيشتغل — وعليه علامة حمرا.'
        : 'A road serves <b>two cells around it</b>. Anything outside that does nothing — it wears a red dot.') + '</li>'
      + '<li>' + (L === 'ar'
        ? 'الكهربا والمية <b>مشتركين على المدينة كلها</b>. لو المطلوب أكتر من المتاح، السكن بيتقسم بنسبة النقص.'
        : 'Power and water are <b>shared city-wide</b>. Demand over supply cuts the housing by the shortfall.') + '</li>'
      + '<li>' + (L === 'ar'
        ? 'العيادة والمدرسة والحديقة بتخدموا دايرة حواليها — العمارة اللي بره الدايرة مش محسوبة في التغطية.'
        : 'Clinics, schools and parks serve a radius — blocks outside it do not count towards cover.') + '</li>'
      + '</ul>'
      + '<h3>' + (L === 'ar' ? 'المباني' : 'Buildings') + '</h3>' + bl
      + '<h3>' + (L === 'ar' ? 'النجوم' : 'Stars') + '</h3><ul><li>' + (L === 'ar'
        ? 'المرحلة بتخلص لما الهدف يتحقق قبل آخر شهر. <b>٣ نجوم</b> لو خلصتها في الشهر اللي وصله البوت المسجّل أو أسرع، <b>نجمتين</b> لو متأخر شهرين، و<b>نجمة</b> لو أطول.'
        : 'A level ends when the target is met before the deadline. <b>3 stars</b> if you finish by the recorded bot month, <b>2</b> within two months of it, <b>1</b> otherwise.') + '</li></ul>'
      + '<div class="sheet-foot"><button class="btn" id="resetBtn" type="button">' + t('reset') + '</button></div>';
    openSheet(t('helpTitle'), html);
    var rb = $('resetBtn');
    if (rb) rb.addEventListener('click', function () {
      openSheet(t('reset'), '<p>' + t('resetAsk') + '</p><div class="sheet-foot">'
        + '<button class="btn btn--primary" id="resetYes" type="button">' + t('yes') + '</button>'
        + '<button class="btn" id="resetNo" type="button">' + t('no') + '</button></div>');
      $('resetYes').addEventListener('click', function () {
        save.stars = {}; save.best = {}; persist();
        closeSheet(); toast(t('resetDone'));
        if (st) toMap(); else renderMap();
      });
      $('resetNo').addEventListener('click', closeSheet);
    });
  }

  /* -------------------------------------------------------------- icons */
  function icon(shape) {
    var s = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
    switch (shape) {
      case 'road': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M6 3v18M18 3v18"/><path d="M12 5v3M12 12v3M12 19v1"/></svg>';
      case 'low': return '<svg viewBox="0 0 24 24" ' + s + '><rect x="5" y="8" width="14" height="12" rx="1.5"/><path d="M8.5 11.5h2M13.5 11.5h2M8.5 15.5h2M13.5 15.5h2"/></svg>';
      case 'tower': return '<svg viewBox="0 0 24 24" ' + s + '><rect x="7" y="3.5" width="10" height="16.5" rx="1.5"/><path d="M10 7h1.5M13 7h1.5M10 11h1.5M13 11h1.5M10 15h1.5M13 15h1.5"/></svg>';
      case 'shop': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5h16V20H4z"/><path d="M9.5 20v-5h5v5"/></svg>';
      case 'factory': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M3 20V11l5 3V11l5 3V8h8v12z"/><path d="M17 8V4"/></svg>';
      case 'plant': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M13 2 6 13h5l-1 9 8-12h-5z"/></svg>';
      case 'water': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M12 3.5s5.5 6 5.5 10a5.5 5.5 0 0 1-11 0C6.5 9.5 12 3.5 12 3.5z"/></svg>';
      case 'clinic': return '<svg viewBox="0 0 24 24" ' + s + '><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M12 9v7M8.5 12.5h7"/></svg>';
      case 'school': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M3 10 12 5l9 5-9 5z"/><path d="M7 12.5V18h10v-5.5"/></svg>';
      case 'park': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M12 3.5 7 12h10z"/><path d="M12 12v8M9 20h6"/></svg>';
      case 'lock': return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
      case 'bulldoze': return '<svg viewBox="0 0 24 24" ' + s + '><path d="M4 20h16"/><path d="M6 16l4-4 3 3 5-6"/><path d="M15 9h3v3"/></svg>';
      default: return '<svg viewBox="0 0 24 24" ' + s + '><rect x="5" y="5" width="14" height="14" rx="2"/></svg>';
    }
  }

  /* --------------------------------------------------------------- wire */
  paletteEl.addEventListener('scroll', updatePaletteFade, { passive: true });
  $('monthBtn').addEventListener('click', nextMonth);
  $('restartBtn').addEventListener('click', function () { if (missionIndex >= 0) openMission(missionIndex); });
  $('mapBtn').addEventListener('click', toMap);
  $('helpBtn').addEventListener('click', helpSheet);
  $('sheetClose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  overlay.addEventListener('click', function (e) { if (e.target === overlay) hideOverlay(); });

  $('soundBtn').addEventListener('click', function () {
    save.sound = !save.sound;
    document.body.classList.toggle('muted', !save.sound);
    this.setAttribute('aria-pressed', save.sound ? 'true' : 'false');
    persist();
    if (save.sound) sfx('tap');
  });

  $('langBtn').addEventListener('click', function () {
    L = (L === 'ar') ? 'en' : 'ar';
    save.lang = L;
    persist();
    applyLang();
  });

  function applyLang() {
    document.documentElement.lang = L;
    document.documentElement.dir = (L === 'ar') ? 'rtl' : 'ltr';
    $('langBtn').firstChild.textContent = (L === 'ar') ? 'EN' : 'ع';
    [].forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var k = el.getAttribute('data-i18n');
      el.textContent = t(k);
    });
    $('brandName').textContent = bi(BRAND.name);
    $('brandSub').textContent = bi(BRAND.sub);
    $('mapTitle').textContent = bi(BRAND.name);
    $('mapFootName').textContent = BRAND.name.en;
    document.title = (L === 'ar' ? 'محافظة — ابني محافظتك' : 'MAHAFZA — build your city');
    if (st) { buildPalette(); renderAll(); resizeBoard(); }
    renderMap();
  }

  window.addEventListener('resize', function () { if (st) { resizeBoard(); } });
  if (window.ResizeObserver && boardWrap) {
    new ResizeObserver(function () { if (st) resizeBoard(); }).observe(boardWrap);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && st) { renderAll(); resizeBoard(); }
  });

  /* ---------------------------------------------------------------- init */
  function init() {
    document.body.classList.toggle('muted', !save.sound);
    $('soundBtn').setAttribute('aria-pressed', save.sound ? 'true' : 'false');
    $('brandLogo').innerHTML = BRAND.logo;
    $('mapLogo').innerHTML = BRAND.logo;
    rollWeek();
    applyLang();
    renderMap();
    /* deep link: #m07 opens level 7 (used by the tests and for sharing a level) */
    var hm = /^#m(\d+)(\+[a-z])?$/.exec(location.hash || '');
    if (hm) {
      var idx = parseInt(hm[1], 10) - 1;
      if (idx >= 0 && idx < MISSIONS.length) {
        openMission(idx);
        /* #m07+p shows the bot's own city, for checking the drawing and for
           screenshots; it never touches the saved progress. */
        if (hm[2]) { st = SIM.botPlay(mission); renderAll(); resizeBoard(); }
      }
    }
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }
  init();
})();
