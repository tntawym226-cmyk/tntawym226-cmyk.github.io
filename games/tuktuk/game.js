/* توك توك (TUKTUK) — the screen. */
(function () {
  'use strict';
  var D = window.TUKTUK_DATA, SIM = window.TUKTUK_SIM, MISSIONS = window.TUKTUK_MISSIONS,
      B = window.TUKTUK_BRAND;

  var $ = function (id) { return document.getElementById(id); };
  var LANG = 'ar', SOUND = true, STORE = 'tuktuk.v1';
/* Digits: the map screen keeps Arabic-Indic numerals, the play screen is all
   latin, because half a screen in each looks like two screens stitched. */
var LATIN = false;
  var stars = {}, runs = {}, st = null, plan = [], busy = false;

  /* ---------- words ---------- */
  var S = {
    ar: { tagline: 'مشوار', intro: 'إنت سواق توك توك في حي شعبي. كل مشوار فيه ٣–٥ طلبات على الخريطة، وتانك بنزين وساعة. إنت اللي بتختار الترتيب: القريب الأول ولا الغالي الأول ولا اللي في نفس الاتجاه.',
      cash: 'الكاش', clock: 'الساعة', fuel: 'البنزين', orders: 'الطلبات',
      planTitle: 'ترتيب المشوار', planHint: 'دوس ▲▼ تغيّر الترتيب',
      fcCash: 'الفلوس المتوقعة', fcClock: 'الساعة', fcFuel: 'البنزين الفاضل', fcOnTime: 'في وقتها',
      drive: 'امشي', refuel: 'فوّل', how: 'طريقة اللعب', levels: 'المراحل', ok: 'تمام',
      goalCash: 'الهدف', goalOrders: 'طلبات', goalOnTime: 'في وقتها', goalAll: 'كل الطلبات',
      win: 'وصلت', lose: 'المشوار ضاع', next: 'المشوار اللي بعده', retry: 'تاني', toMap: 'المراحل',
      mins: 'د', litre: 'ل', sec: 'ث',
      noFuel: 'البنزين مش كافي للمشوار ده', noBox: 'الكرتونة أكبر من الشنطة', noRoute: 'مفيش طريق',
      atPump: 'إنت عند المحطة', notAtPump: 'المحطة مش هنا', full: 'التانك مليان', noCash: 'الفلوس مش كافية',
      jamIn: 'زحمة من د', check: 'كمين', depot: 'الموقف', here: 'إنت هنا', late: 'متأخر', of: 'من',
      tips: ['الترتيب هو اللعبة: نفس الطلبات بترتيب تاني بتجيب فلوس أقل.', 'الشارع اللي بيزحم بيدخل بعد دقايق — لو هتعدي منه، عدّي بدري.', 'الكمين بياخد ٣ دقايق و٢٥ جنيه في كل مرة تعدي.', 'الأجرة بتنقص كل دقيقة تأخير، وبينقص منها ١٢٪ في الدقيقة.', 'البنزين بيتحسب على كل بلوك — الطلب البعيد في اتجاه تاني بياكل مكسب اللي جنبه.'] },
    en: { tagline: 'The trip', intro: 'You drive a tuk-tuk in a Cairo neighbourhood. Every trip has 3 to 5 orders on the map, a tank of fuel and a clock. You pick the order: the near one, the rich one, or the one on the way.',
      cash: 'Cash', clock: 'Clock', fuel: 'Fuel', orders: 'Orders',
      planTitle: 'The plan', planHint: 'Tap ▲▼ to reorder',
      fcCash: 'Projected cash', fcClock: 'Clock', fcFuel: 'Fuel left', fcOnTime: 'On time',
      drive: 'Drive', refuel: 'Refuel', how: 'How to play', levels: 'Levels', ok: 'Got it',
      goalCash: 'Target', goalOrders: 'orders', goalOnTime: 'on time', goalAll: 'every order',
      win: 'Delivered', lose: 'Trip lost', next: 'Next trip', retry: 'Again', toMap: 'Levels',
      mins: 'min', litre: 'L', sec: 's',
      noFuel: 'Not enough fuel for that trip', noBox: 'That crate does not fit', noRoute: 'No route',
      atPump: 'You are at the pump', notAtPump: 'No pump here', full: 'The tank is full', noCash: 'Not enough money',
      jamIn: 'jam from min ', check: 'Checkpoint', depot: 'Depot', here: 'You are here', late: 'late', of: 'of',
      tips: ['The order is the game: the same orders in another order pay less.', 'A street that jams starts late in the trip — go through it early.', 'A checkpoint costs 3 minutes and 25 pounds every time you cross it.', 'The fare drops 12% for every minute late.', 'Fuel is per block: a far order the other way eats the profit of the near one.'] }
  };
  function T(k) { return (S[LANG] && S[LANG][k]) || S.ar[k] || k; }
  function bi(o) { return o ? (o[LANG] || o.ar || '') : ''; }
  var AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function fmt(n) {
    var s = String(n);
    if (LANG !== 'ar' || LATIN) return s;
    return s.replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }
  function one(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  /* The HUD is an instrument panel: latin digits and a real colon, because a
     lone zero at 14px in Arabic-Indic reads as a full stop and "٢.٠" reads as
     "٢٠". Everything the driver reads at a glance is unambiguous here. */
  function clockTxt(mins) {
    var t = Math.max(0, Math.round((mins || 0) * 60));
    var m = Math.floor(t / 60), sec = t % 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  /* ---------- sound ---------- */
  var actx = null;
  function beep(freq, ms, type, vol) {
    if (!SOUND) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.value = vol == null ? 0.05 : vol;
      o.connect(g); g.connect(actx.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
      o.stop(actx.currentTime + ms / 1000 + 0.02);
    } catch (e) {}
  }

  /* ---------- storage ---------- */
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(STORE) || '{}');
      stars = d.stars || {};
      runs = d.runs || {};
    } catch (e) { stars = {}; runs = {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ stars: stars, runs: runs })); } catch (e) {}
  }

  /* ---------- the map ---------- */
  var STEP = 100, PAD = 76;
  function mapBox(m) { return { w: (m.cols - 1) * STEP + PAD * 2, h: (m.rows - 1) * STEP + PAD * 2 }; }
  function nodeXY(m, id) {
    var n = m.nodes[id];
    return { x: PAD + n.c * STEP, y: PAD + n.r * STEP };
  }

  function drawMap() {
    var m = st.map, box = mapBox(m), out = [];
    $('mapSvg').setAttribute('viewBox', '0 0 ' + box.w + ' ' + box.h);
    /* streets first, alleys over them, so an alley reads as the small way through */
    m.edges.forEach(function (e) {
      if (e.dead) return;
      var a = nodeXY(m, e.a), b = nodeXY(m, e.b);
      var cls = e.kind === 'alley' ? 'road road--alley' : 'road';
      if (e.jam) cls += ' road--jam' + (st.clock >= e.jam.from ? ' on' : '');
      if (e.check) cls += ' road--check';
      out.push('<line class="' + cls + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>');
      if (e.kind !== 'alley') out.push('<line class="road-line" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>');
    });
    /* the jam and the checkpoint are on the map before the trip starts */
    m.edges.forEach(function (e) {
      if (e.dead) return;
      var a = nodeXY(m, e.a), b = nodeXY(m, e.b), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (e.jam) {
        var label = T('jamIn') + fmt(e.jam.from);
        out.push('<g class="badge badge--jam"><rect x="' + (mx - 27) + '" y="' + (my - 20) + '" width="54" height="16" rx="8"/>' +
                 '<text x="' + mx + '" y="' + (my - 8.5) + '" text-anchor="middle">' + label + '</text></g>');
      }
      if (e.check) {
        out.push('<g class="badge badge--check"><rect x="' + (mx - 21) + '" y="' + (my + 4) + '" width="42" height="15" rx="7"/>' +
                 '<text x="' + mx + '" y="' + (my + 15) + '" text-anchor="middle">' + T('check') + '</text></g>');
      }
    });
    /* nodes */
    m.nodes.forEach(function (n) {
      var p = nodeXY(m, n.id);
      out.push('<circle class="node' + (n.id === st.pos ? ' node--depot' : '') + '" cx="' + p.x + '" cy="' + p.y + '" r="3.4"/>');
    });
    /* the orders */
    st.orders.forEach(function (o) {
      var p = nodeXY(m, o.node), done = o.state === 'done';
      var cls = 'pin' + (done ? ' pin--done' : '') + (!done && plan[0] === o.id ? ' pin--next' : '');
      out.push('<g class="' + cls + '"><circle cx="' + p.x + '" cy="' + p.y + '" r="15"/>' +
               '<text x="' + p.x + '" y="' + (p.y + 4) + '" text-anchor="middle">' + (done ? '✓' : fmt(o.fare)) + '</text></g>');
      var nm = m.nodes[o.node].name;
      if (nm) out.push('<text class="node-name" x="' + p.x + '" y="' + (p.y + 28) + '" text-anchor="middle">' + bi(nm) + '</text>');
    });
    /* the tuk-tuk */
    var tp = nodeXY(m, st.pos);
    out.push('<g class="tuk" id="tukMark" transform="translate(' + tp.x + ',' + tp.y + ')">' +
             '<circle class="tuk-halo" r="21"/><circle class="tuk-body" r="13"/>' +
             '<path class="tuk-canopy" d="M-8-3h16l-2-6h-12z"/><path class="tuk-cab" d="M-8-2h16v6h-16z"/>' +
             '<circle class="tuk-wheel" cx="-5" cy="5.4" r="2.1"/><circle class="tuk-wheel" cx="5" cy="5.4" r="2.1"/>' +
             '<text class="tuk-label" y="30" text-anchor="middle">' + T('here') + '</text></g>');
    $('mapSvg').innerHTML = out.join('');
  }

  /* ---------- the plan ---------- */
  function legs() {
    /* each leg's time and fuel, from where the tuk-tuk would be at that point */
    var probe = SIM.clone(st), out = [];
    plan.forEach(function (id) {
      var o = null;
      probe.orders.forEach(function (x) { if (x.id === id) o = x; });
      if (!o) { out.push({ id: id, time: 0, fuel: 0, bad: true }); return; }
      var r = SIM.route(probe, o.node);
      out.push({ id: id, time: r ? r.time : 0, fuel: r ? r.fuel : 0,
                 bad: !r || r.fuel > probe.fuel + 1e-9, order: o });
      if (r) { probe.pos = o.node; probe.fuel = Math.max(0, probe.fuel - r.fuel); probe.clock += r.time; }
    });
    return out;
  }

  function drawPlan() {
    var L = legs(), pv = SIM.preview(st, plan), html = [];
    if (!plan.length) html.push('<div class="plan-empty">' + (LANG === 'ar' ? 'خلصت الطلبات' : 'No orders left') + '</div>');
    plan.forEach(function (id, i) {
      var leg = L[i], o = leg.order, paid = null;
      pv.paid.forEach(function (p) { if (p.id === id) paid = p; });
      var late = paid && paid.late > 0;
      html.push('<div class="prow' + (i === 0 ? ' prow--next' : '') + (leg.bad ? ' prow--bad' : '') + '">' +
        '<span class="prow-n">' + fmt(i + 1) + '</span>' +
        '<span class="prow-body"><span class="prow-name">' + (o && st.map.nodes[o.node].name ? bi(st.map.nodes[o.node].name) : '—') + '</span>' +
        '<span class="prow-meta">' + fmt(one(leg.time)) + ' ' + T('mins') + ' · ' + fmt(one(leg.fuel)) + ' ' + T('litre') +
        (leg.bad ? ' · ' + T('noFuel') : '') + (late ? ' · ' + T('late') + ' ' + fmt(one(paid.late)) + ' ' + T('mins') : '') + '</span></span>' +
        '<span class="prow-fare' + (late ? ' late' : '') + '">' + fmt(o ? o.fare : 0) + '</span>' +
        '<span class="prow-move"><button type="button" data-up="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="فوق">▲</button>' +
        '<button type="button" data-down="' + i + '"' + (i === plan.length - 1 ? ' disabled' : '') + ' aria-label="تحت">▼</button></span>' +
        '</div>');
    });
    $('planRows').innerHTML = html.join('');
    Array.prototype.forEach.call($('planRows').querySelectorAll('[data-up]'), function (b) {
      b.onclick = function () { move(+b.dataset.up, -1); };
    });
    Array.prototype.forEach.call($('planRows').querySelectorAll('[data-down]'), function (b) {
      b.onclick = function () { move(+b.dataset.down, +1); };
    });

    /* the forecast: what the plan pays before the driver moves */
    $('fcCash').textContent = fmt(pv.cash);
    $('fcCash').className = 'fc-v ' + (pv.win ? 'pos' : '');
    $('fcClock').textContent = fmt(one(pv.clock)) + ' ' + T('of') + ' ' + fmt(st.minutes);
    $('fcClock').className = 'fc-v ' + (pv.clock > st.minutes ? 'neg' : '');
    $('fcFuel').textContent = one(pv.fuel) + ' ' + T('litre');
    $('fcFuel').className = 'fc-v ' + (pv.fuel < 0.5 ? 'warn' : '');
    $('fcOnTime').textContent = fmt(pv.ontime) + ' ' + T('of') + ' ' + fmt(st.orders.length);
    $('fcOnTime').className = 'fc-v ' + (pv.late ? 'warn' : 'pos');
    var blocked = !pv.ok;
    $('goBtn').disabled = blocked || busy;
    $('goBtn').title = blocked ? T(pv.why === 'fuel' ? 'noFuel' : pv.why === 'box' ? 'noBox' : 'noRoute') : '';
    return pv;
  }

  function move(i, d) {
    var j = i + d;
    if (j < 0 || j >= plan.length) return;
    var t = plan[i]; plan[i] = plan[j]; plan[j] = t;
    beep(420, 40, 'triangle', 0.03);
    drawMap(); drawPlan();
  }

  /* ---------- the trip ---------- */
  function drawHud() {
    var m = st.mission, g = m.goal || {};
    $('hudCash').textContent = String(st.cash);
    $('hudGoal').textContent = g.cash != null ? T('goalCash') + ' ' + g.cash
      : g.orders != null ? T('goalOrders') + ' ' + g.orders
      : g.ontime != null ? T('goalOnTime') + ' ' + g.ontime : T('goalAll');
    $('hudClock').textContent = clockTxt(st.clock);
    $('hudClockSub').textContent = T('of') + ' ' + st.minutes + ' ' + (LANG === 'ar' ? 'دقيقة' : 'min');
    $('hudFuel').textContent = (Math.round(st.fuel * 10) / 10).toString();
    $('hudFuelSub').textContent = T('of') + ' ' + (Math.round(st.rules.tank * 10) / 10) + ' ' + T('litre');
    $('hudOrders').textContent = String(st.done);
    $('hudOrdersSub').textContent = T('of') + ' ' + st.orders.length + ' · ' + T('fcOnTime') + ' ' + st.ontime;
    drawHistory();
    var canFuel = SIM.canRefuel(st);
    $('fuelBtn').disabled = !canFuel;
    $('fuelBtn').textContent = canFuel ? T('refuel') + ' · ' + fmt(Math.round((st.rules.tank - st.fuel) * st.rules.fuelPrice)) : T('refuel');
  }

  /* the obvious plan a driver starts with: nearest order first */
  function nearestPlan(s) {
    var probe = SIM.clone(s), remaining = SIM.openOrders(s).map(function (o) { return o.id; }), out = [];
    while (remaining.length) {
      var best = null, bestT = Infinity;
      remaining.forEach(function (id) {
        var o = probe.orders.filter(function (x) { return x.id === id; })[0];
        var r = SIM.route(probe, o.node);
        if (r && r.fuel <= probe.fuel + 1e-9 && r.time < bestT) { bestT = r.time; best = id; }
      });
      if (!best) { out = out.concat(remaining); break; }
      var o2 = probe.orders.filter(function (x) { return x.id === best; })[0];
      var rr = SIM.route(probe, o2.node);
      probe.pos = o2.node;
      probe.fuel = Math.max(0, probe.fuel - rr.fuel);
      probe.clock += rr.time;
      out.push(best);
      remaining = remaining.filter(function (x) { return x !== best; });
    }
    return out;
  }

  /* last trip against the best this trip ever paid — the reason to go again */
  function drawHistory() {
    var box = $('history');
    if (!box) return;
    var r = st && runs[st.mission.id];
    if (!r || !r.last) { box.hidden = true; box.innerHTML = ''; return; }
    var rows = [];
    rows.push('<div class="hist-row"><span class="hist-k">' + (LANG === 'ar' ? 'آخر مشوار' : 'Last trip') + '</span>' +
      '<span class="hist-v last">' + fmt(r.last.cash) + '</span>' +
      '<span class="hist-note">' + T('fcOnTime') + ' ' + fmt(r.last.ontime) + ' ' + T('of') + ' ' + fmt(st.orders.length) +
      ' · ' + fmt(one(r.last.clock)) + ' ' + T('mins') + '</span></div>');
    rows.push('<div class="hist-row"><span class="hist-k">' + (LANG === 'ar' ? 'أحسن مشوار' : 'Best trip') + '</span>' +
      '<span class="hist-v best">' + fmt(r.best.cash) + '</span>' +
      '<span class="hist-note">' + T('fcOnTime') + ' ' + fmt(r.best.ontime) + ' ' + T('of') + ' ' + fmt(st.orders.length) +
      ' · ' + fmt(one(r.best.clock)) + ' ' + T('mins') + '</span></div>');
    if (r.best.cash > r.last.cash) {
      rows.push('<div class="hist-row"><span class="hist-k">' + (LANG === 'ar' ? 'فرق' : 'Gap') + '</span>' +
        '<span class="hist-v">' + fmt(r.best.cash - r.last.cash) + '</span>' +
        '<span class="hist-note">' + (LANG === 'ar' ? 'جرّب ترتيب تاني' : 'try another order') + '</span></div>');
    }
    box.innerHTML = rows.join('');
    box.hidden = false;
  }

  function render() { drawHud(); drawMap(); drawPlan(); }

  function startMission(m) {
    LATIN = true;
    st = SIM.newState(m);
    plan = nearestPlan(st);
    busy = false;
    $('mapScreen').hidden = true;
    $('gameScreen').hidden = false;
    $('ov').hidden = true;
    render();
  }

  function toast(msg, kind) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.hidden = false;
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.hidden = true; }, 1800);
  }

  function drive() {
    if (busy || !st || st.over) return;
    var pv = SIM.preview(st, plan);
    if (!pv.ok) { toast(T(pv.why === 'fuel' ? 'noFuel' : pv.why === 'box' ? 'noBox' : 'noRoute'), 'bad'); return; }
    busy = true;
    $('goBtn').disabled = true;
    var seq = plan.slice();
    var i = 0;
    function step() {
      if (i >= seq.length || st.over) { finishTrip(); return; }
      var id = seq[i++];
      var r = SIM.go(st, id);
      if (!r.ok) { busy = false; render(); toast(T('noFuel'), 'bad'); return; }
      var p = nodeXY(st.map, st.orders.filter(function (o) { return o.id === id; })[0].node);
      var mark = $('tukMark');
      if (mark) mark.setAttribute('transform', 'translate(' + p.x + ',' + p.y + ')');
      beep(520 + i * 40, 70, 'triangle', 0.04);
      setTimeout(function () {
        drawHud(); drawMap(); drawPlan();
        if (r.late > 0) toast(T('late') + ' ' + one(r.late) + ' ' + T('mins'), 'bad');
        setTimeout(step, 380);
      }, 420);
    }
    step();
  }

  function finishTrip() {
    busy = false;
    SIM.endTrip(st);
    var win = st.over === 'win', m = st.mission;
    var s = 0;
    if (win) { s = st.cash >= m.par ? 3 : st.cash >= m.par * 0.85 ? 2 : 1; }
    if (win && (!stars[m.id] || stars[m.id] < s)) { stars[m.id] = s; }
    /* what this trip paid, and the best it ever paid: the reason to run it again */
    var r = runs[m.id] || {};
    r.last = { cash: st.cash, ontime: st.ontime, clock: Math.round(st.clock * 10) / 10 };
    if (!r.best || st.cash > r.best.cash || (st.cash === r.best.cash && st.ontime > r.best.ontime)) {
      r.best = { cash: st.cash, ontime: st.ontime, clock: Math.round(st.clock * 10) / 10 };
    }
    runs[m.id] = r;
    save();
    beep(win ? 660 : 200, win ? 220 : 320, win ? 'sine' : 'sawtooth', 0.05);
    $('ovTitle').textContent = win ? T('win') : T('lose');
    $('ovSub').textContent = win
      ? (LANG === 'ar' ? 'الهدف اتحقق: ' + goalText(m) : 'Target met: ' + goalText(m))
      : (LANG === 'ar' ? 'الهدف كان: ' + goalText(m) : 'The target was: ' + goalText(m));
    $('ovStats').innerHTML = [
      [T('fcCash'), fmt(st.cash)], [T('clock'), fmt(one(st.clock)) + ' ' + T('of') + ' ' + fmt(st.minutes)],
      [T('fcOnTime'), fmt(st.ontime) + ' ' + T('of') + ' ' + fmt(st.orders.length)], [T('fcFuel'), fmt(one(st.fuel)) + ' ' + T('litre')]
    ].map(function (r) { return '<div class="ov-stat"><b>' + r[1] + '</b><span>' + r[0] + '</span></div>'; }).join('') +
      '<div class="ov-stat" style="grid-column:1/-1"><b>' + '★★★'.slice(0, s) + '☆☆☆'.slice(0, 3 - s) + '</b><span>' + (LANG === 'ar' ? 'النجوم' : 'Stars') + '</span></div>';
    var idx = MISSIONS.indexOf(m);
    $('ovNext').textContent = T('next');
    $('ovNext').hidden = !win || idx >= MISSIONS.length - 1;
    $('ovRetry').textContent = T('retry');
    $('ovMap').textContent = T('toMap');
    $('ov').hidden = false;
    drawHud(); drawMap(); drawPlan();
    drawChapters();
  }

  function goalText(m) {
    var g = m.goal || {};
    if (g.cash != null) return T('goalCash') + ' ' + fmt(g.cash);
    if (g.orders != null) return fmt(g.orders) + ' ' + T('goalOrders');
    if (g.ontime != null) return fmt(g.ontime) + ' ' + T('goalOnTime');
    return T('goalAll');
  }

  /* ---------- the levels screen ---------- */
  function unlocked(i) {
    if (i === 0) return true;
    return !!stars[MISSIONS[i - 1].id];
  }

  function drawChapters() {
    LATIN = false;
    var wrap = $('chapters'), html = [], total = 0, got = 0;
    var byCh = {};
    MISSIONS.forEach(function (m, i) { (byCh[m.ch] = byCh[m.ch] || []).push({ m: m, i: i }); });
    Object.keys(byCh).forEach(function (ch) {
      var list = byCh[ch], spec = D.chapters[ch - 1], up = list[0].m.upgrades || {};
      var upNames = Object.keys(up).map(function (k) {
        var u = D.upgrades.filter(function (x) { return x.id === k; })[0];
        return u ? bi(u.name) : k;
      });
      html.push('<div class="chapter"><div class="chapter-head"><span class="chapter-n">' + fmt(ch) + '</span>' +
        '<span class="chapter-title">' + bi(spec.title) + '</span><span class="chapter-sub">' + bi(spec.sub) + '</span></div>');
      if (upNames.length) html.push('<div class="chapter-up">⚙ ' + (LANG === 'ar' ? 'معاك: ' : 'You have: ') + upNames.join(' · ') + '</div>');
      html.push('<div class="levels">');
      list.forEach(function (x) {
        var s = stars[x.m.id] || 0;
        total += 3; got += s;
        html.push('<button class="lvl' + (s ? ' lvl--done' : '') + (unlocked(x.i) ? '' : ' lvl--locked') + '" type="button" data-i="' + x.i + '">' +
          '<span class="lvl-n">' + fmt(x.m.k) + '</span>' +
          '<span class="lvl-name">' + bi(x.m.name) + '</span>' +
          '<span class="lvl-stars">' + (s ? '★'.repeat(s) : '') + '</span></button>');
      });
      html.push('</div></div>');
    });
    wrap.innerHTML = html.join('');
    Array.prototype.forEach.call(wrap.querySelectorAll('.lvl'), function (b) {
      b.onclick = function () {
        var m = MISSIONS[+b.dataset.i];
        if (!unlocked(+b.dataset.i)) return;
        location.hash = '#' + m.id;
        startMission(m);
      };
    });
    $('mapProgress').textContent = got + ' / ' + total;
    $('mapBar').style.width = (total ? got / total * 100 : 0) + '%';
  }

  /* ---------- sheet, buttons, boot ---------- */
  function drawTips() {
    var t = S[LANG].tips;
    Array.prototype.forEach.call(document.querySelectorAll('[data-tips]'), function (el) {
      el.innerHTML = t.map(function (x) { return '<div class="tip">' + x + '</div>'; }).join('');
    });
    var list = $('sheetList');
    list.innerHTML = t.concat([
      LANG === 'ar' ? 'البنزين بيتصرف على كل بلوك، والزحمة والكمين بياخدوا وقت — كل ده بيتحسب في «الفلوس المتوقعة» قبل ما تمشي.' : 'Fuel is per block, jams and checkpoints cost minutes — all of it shows in the projection before you drive.',
      LANG === 'ar' ? 'لو الترتيب وحش، الفلوس المتوقعة بتنزل — غيّر الترتيب وشف الفرق قبل ما تمشي.' : 'A bad order shows up in the projection — reorder and watch the number before you drive.'
    ]).map(function (x) { return '<li>' + x + '</li>'; }).join('');
  }

  function applyLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    $('langBtn').firstChild.textContent = LANG === 'ar' ? 'EN' : 'ع';
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var k = el.getAttribute('data-i18n');
      if (S[LANG][k] && typeof S[LANG][k] === 'string') el.textContent = S[LANG][k];
    });
    $('brandName').textContent = bi(B.name);
    $('brandSub').textContent = bi(B.sub);
    $('mapTitle').textContent = bi(B.name);
    $('mapFootName').textContent = LANG === 'ar' ? 'توك توك' : 'TUKTUK';
    $('ovNext').textContent = T('next');
    $('ovRetry').textContent = T('retry');
    $('ovMap').textContent = T('toMap');
    $('sheetClose').textContent = T('ok');
    drawTips();
    drawChapters();
    if (st && !$('gameScreen').hidden) render();
  }

  function boot() {
    SIM.configure(D);
    load();
    $('brandLogo').innerHTML = B.logo;
    $('mapLogo').innerHTML = B.logo;
    drawTips();
    applyLang();
    drawChapters();

    $('langBtn').onclick = function () { LANG = LANG === 'ar' ? 'en' : 'ar'; applyLang(); };
    $('soundBtn').onclick = function () {
      SOUND = !SOUND;
      this.classList.toggle('off', !SOUND);
      this.setAttribute('aria-pressed', String(SOUND));
      if (SOUND) beep(600, 60, 'sine', 0.04);
    };
    $('goBtn').onclick = drive;
    $('fuelBtn').onclick = function () {
      var r = SIM.refuel(st);
      if (!r.ok) { toast(T(r.why === 'cash' ? 'noCash' : r.why === 'full' ? 'full' : 'notAtPump'), 'bad'); return; }
      beep(320, 90, 'sine', 0.05); toast('-' + fmt(r.cost) + ' · ' + T('refuel'), 'good'); render();
    };
    $('howBtn').onclick = function () { $('sheet').hidden = false; };
    $('sheetClose').onclick = function () { $('sheet').hidden = true; };
    $('sheet').onclick = function (e) { if (e.target === this) this.hidden = true; };
    $('mapBtn').onclick = function () { $('gameScreen').hidden = true; $('mapScreen').hidden = false; drawChapters(); };
    $('ovMap').onclick = function () { $('ov').hidden = true; $('gameScreen').hidden = true; $('mapScreen').hidden = false; drawChapters(); };
    $('ovRetry').onclick = function () { $('ov').hidden = true; startMission(st.mission); };
    $('ovNext').onclick = function () {
      var idx = MISSIONS.indexOf(st.mission);
      var next = MISSIONS[idx + 1];
      $('ov').hidden = true;
      if (next) startMission(next);
    };

    if ((location.hash || '').indexOf('dbg') > -1) {
      setTimeout(function () {
        function r(sel) {
          var e = document.querySelector(sel); if (!e) return sel + ':none';
          var b = e.getBoundingClientRect();
          return sel + ':' + Math.round(b.x) + ',' + Math.round(b.y) + ',' + Math.round(b.width) + ',' + Math.round(b.height);
        }
        document.title = 'DBG ' + ['#gameScreen', '.hud', '.map-wrap', '.plan', '.forecast', '.toolbar'].map(r).join(' | ');
      }, 400);
    }

    /* a level from the hash, for testing and for a shared link */
    var h = (location.hash || '').replace('#', '');
    if (h) {
      var id = h.split('+')[0];
      var m = MISSIONS.filter(function (x) { return x.id === id; })[0];
      if (m) {
        startMission(m);
        if (h.indexOf('p') > -1) { /* the planner plays it: a development hook */
          plan = SIM.bestPlan(st) ? SIM.bestPlan(st).seq.filter(function (a) { return a !== '__toPump'; }) : plan;
          render();
        }
        if (h.indexOf('walk') > -1) {
          /* a real-click walkthrough: reorder, then drive, then report in the title */
          var log = [];
          var first = plan[plan.length - 1];
          plan[plan.length - 1] = plan[0]; plan[0] = first;
          drawPlan();
          log.push('reorder:ok');
          var tries = 0;
          (function pump() {
            if (st.over || tries++ > 12) {
              document.title = 'WALK ' + log.join(' ') + ' | ' + JSON.stringify(SIM.summary(st));
              /* leave the screen on a fresh run of the same trip, so the last/best panel shows */
              setTimeout(function () { $('ov').hidden = true; startMission(st.mission); }, 200);
              return;
            }
            drive();
            setTimeout(pump, 2600);
          })();
        }
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
