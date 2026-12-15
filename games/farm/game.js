/* مزرعة (MAZRAA) — the farm itself: state, time, money, animals, orders.
   All times are timestamps in ms, so a closed tab still grows. */
window.Farm = (function () {
  var D = window.FARM_DATA;
  var MIN = D.MIN;
  var TUNE = D.TUNE;
  var STORE = "mazraa.farm.v1";
  var STORE_BAK = "mazraa.farm.v1.bak";
  var DAY = 86400000;

  var clockOffset = 0;
  function now() { return Date.now() + clockOffset; }

  var lang = "ar";
  var S = null;
  var listeners = [];

  function t(key) {
    var d = D.STR[lang] || D.STR.ar;
    return d[key] || D.STR.ar[key] || key;
  }
  function setLang(l) { lang = (l === "en") ? "en" : "ar"; if (S) { S.lang = lang; save(); } }
  function num(n) {
    var s = String(n);
    if (lang !== "ar") return s;
    return s.replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function fmt(ms) {
    ms = Math.max(0, ms);
    var m = Math.floor(ms / 60000), h = Math.floor(m / 60);
    if (h >= 24) return num(Math.floor(h / 24)) + " " + (lang === "ar" ? "يوم" : "d") + " " + num(h % 24) + t("hours");
    if (h >= 1) return num(h) + t("hours") + (m % 60 ? " " + num(m % 60) + t("minutes") : "");
    var s = Math.floor(ms / 1000);
    if (m >= 1) return num(m) + t("minutes");
    return num(s) + t("seconds");
  }

  /* ---------------- state ---------------- */
  function blankPlot(i) {
    return {
      u: i < D.START_PLOTS,
      crop: null, plantedAt: 0, growth: 0, water: 0,
      drySince: 0, dried: 0, dead: false, lastAt: 0, born: 0
    };
  }
  function blankState() {
    var plots = [];
    for (var i = 0; i < D.PLOTS; i++) plots.push(blankPlot(i));
    return {
      v: 1,
      lang: "ar",
      epoch: now(),
      coins: 150,
      xp: 0,
      level: 1,
      plots: plots,
      animals: [],
      barn: { wheat: 0, berseem: 0 },
      barnIdx: 0,
      orders: [],
      orderSeq: 1,
      stats: { harvests: 0, earned: 0, sold: 0 },
      seen: {},
      muted: false,
      createdAt: now(),
      updatedAt: now()
    };
  }

  function normalize(s) {
    var b = blankState();
    if (!s || typeof s !== "object") return b;
    if (!Array.isArray(s.plots) || s.plots.length !== D.PLOTS) s.plots = b.plots;
    s.plots.forEach(function (p, i) {
      if (!p || typeof p !== "object") { s.plots[i] = blankPlot(i); return; }
      p.u = !!p.u;
      p.growth = +p.growth || 0;
      p.water = +p.water || 0;
      p.dried = +p.dried || 0;
      p.dead = !!p.dead;
      p.drySince = +p.drySince || 0;
      p.lastAt = +p.lastAt || 0;
      p.plantedAt = +p.plantedAt || 0;
      if (p.crop && !D.crop(p.crop)) p.crop = null;
    });
    if (!Array.isArray(s.animals)) s.animals = [];
    s.animals = s.animals.filter(function (a) { return a && D.animal(a.type); });
    s.animals.forEach(function (a) {
      a.hunger = Math.max(0, +a.hunger || 0);
      a.work = Math.max(0, +a.work || 0);
      a.product = Math.max(0, Math.min(2, +a.product || 0));
      a.lastAt = +a.lastAt || now();
    });
    if (!s.barn || typeof s.barn !== "object") s.barn = {};
    Object.keys(s.barn).forEach(function (k) {
      if (!D.itemBase(k) || !(+s.barn[k] > 0)) delete s.barn[k];
      else s.barn[k] = Math.floor(+s.barn[k]);
    });
    s.coins = Math.max(0, Math.floor(+s.coins || 0));
    s.xp = Math.max(0, Math.floor(+s.xp || 0));
    s.barnIdx = Math.max(0, Math.min(D.BARN.length - 1, +s.barnIdx || 0));
    if (!Array.isArray(s.orders)) s.orders = [];
    s.orderSeq = Math.max(1, +s.orderSeq || 1);
    if (!s.stats || typeof s.stats !== "object") s.stats = { harvests: 0, earned: 0, sold: 0 };
    if (!s.seen || typeof s.seen !== "object") s.seen = {};
    s.level = D.levelFor(s.xp);
    return s;
  }

  function load() {
    var raw = null, bak = null;
    try { raw = localStorage.getItem(STORE); } catch (e) {}
    try { bak = localStorage.getItem(STORE_BAK); } catch (e) {}
    var parsed = null;
    if (raw) {
      try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
    }
    if (!parsed && bak) {
      try { parsed = JSON.parse(bak); } catch (e) { parsed = null; }
    }
    S = normalize(parsed);
    lang = S.lang === "en" ? "en" : "ar";
    return S;
  }

  var saveTimer = null, dirty = false, readOnly = false;
  function save() {
    if (!S || readOnly) return;
    S.updatedAt = now();
    S.lang = lang;
    dirty = false;
    try {
      var raw = JSON.stringify(S);
      var old = null;
      try { old = localStorage.getItem(STORE); } catch (e) {}
      if (old) { try { localStorage.setItem(STORE_BAK, old); } catch (e) {} }
      localStorage.setItem(STORE, raw);
    } catch (e) { /* private mode, quota — the game keeps running in memory */ }
  }
  function saveSoon() {
    dirty = true;
    if (saveTimer) return;
    saveTimer = setTimeout(function () { saveTimer = null; if (dirty) save(); }, 900);
  }
  function reset() {
    try { localStorage.removeItem(STORE); localStorage.removeItem(STORE_BAK); } catch (e) {}
    S = blankState();
    lang = S.lang;
    makeOrders(true);
    advanceAll();
    save();
    emit("reset");
  }

  /* ---------------- derived ---------------- */
  function cropOf(p) { return p && p.crop ? D.crop(p.crop) : null; }
  function need(p) { var c = cropOf(p); return c ? c.grow * MIN : 0; }
  function waterCap(p) { return Math.max(TUNE.minWater, need(p) * TUNE.waterShare); }
  function witherMs(p) { return Math.max(TUNE.minWither, need(p) * TUNE.witherFactor); }
  function isRipe(p) { return !!p.crop && !p.dead && p.growth >= need(p); }
  function isDry(p) { return !!p.crop && !p.dead && !isRipe(p) && p.water <= 0.5; }
  function progress(p) { var n = need(p); return n ? Math.max(0, Math.min(1, p.growth / n)) : 0; }
  function timeLeft(p) {
    if (!p.crop || p.dead || isRipe(p)) return 0;
    var left = need(p) - p.growth;
    if (p.water > 0.5) return left;
    return left + 1; /* paused: shown as "waiting for water" by the caller */
  }
  function barnCap() { return D.BARN[S.barnIdx].cap; }
  function barnUsed() { var n = 0; for (var k in S.barn) n += S.barn[k] || 0; return n; }
  function barnFree() { return Math.max(0, barnCap() - barnUsed()); }
  function addItem(id, n) {
    var room = Math.min(n, barnFree());
    if (room <= 0) return 0;
    S.barn[id] = (S.barn[id] || 0) + room;
    return room;
  }
  function takeItem(id, n) {
    var have = S.barn[id] || 0;
    if (have < n) return false;
    S.barn[id] = have - n;
    if (S.barn[id] <= 0) delete S.barn[id];
    return true;
  }
  function priceOf(id) { return D.priceOn(id, marketDay()); }
  function marketDay() { return Math.floor(now() / DAY); }
  function marketTrend(id) {
    var today = D.priceOn(id, marketDay());
    var y = D.priceOn(id, marketDay() - 1);
    if (today > y) return "up";
    if (today < y) return "down";
    return "flat";
  }
  function addXp(n) {
    if (!n) return;
    var before = D.levelFor(S.xp);
    S.xp += n;
    var after = D.levelFor(S.xp);
    S.level = after;
    if (after > before) emit("level", { from: before, to: after });
  }
  function unlockedCrops() {
    return D.CROPS.filter(function (c) { return c.lvl <= S.level; });
  }
  function unlockedAnimals() {
    return D.ANIMALS.filter(function (a) { return a.lvl <= S.level; });
  }
  function canUnlockPlot(i) { return D.LAND_LVL[i] <= S.level; }

  /* ---------------- time ---------------- */
  function advancePlot(p, at) {
    if (!p.crop || p.dead) { p.lastAt = at; return; }
    var n = need(p);
    if (p.growth >= n) { p.drySince = 0; p.lastAt = at; return; }
    var from = p.lastAt || p.plantedAt || at;
    if (from > at) from = at;
    var elapsed = at - from;
    if (elapsed <= 0) { p.lastAt = at; return; }
    var canGrow = Math.min(elapsed, Math.max(0, p.water), n - p.growth);
    p.growth += canGrow;
    p.water = Math.max(0, p.water - canGrow);
    var dryStart = from + canGrow;
    if (p.growth >= n) {
      p.growth = n; p.drySince = 0; p.lastAt = at; return;
    }
    if (p.water <= 0.5) {
      if (!p.drySince) { p.drySince = dryStart; p.dried++; }
      if (at - p.drySince >= witherMs(p)) p.dead = true;
    } else {
      p.drySince = 0;
    }
    p.lastAt = at;
  }

  function advanceAnimal(a, at) {
    var type = D.animal(a.type);
    if (!type) return;
    var from = a.lastAt || at;
    if (from > at) from = at;
    var elapsed = at - from;
    if (elapsed <= 0) { a.lastAt = at; return; }
    if (a.product >= 2) { a.lastAt = at; return; }
    var active = Math.min(elapsed, a.hunger);
    a.work += active;
    a.hunger -= active;
    var cycle = type.cycle * MIN;
    while (a.work >= cycle && a.product < 2) { a.work -= cycle; a.product++; }
    if (a.product >= 2) a.work = Math.min(a.work, cycle - 1);
    if (a.hunger < 0) a.hunger = 0;
    a.lastAt = at;
  }

  /* what changed while away — used by the welcome-back card */
  function advanceAll(silent) {
    var at = now();
    var report = { ripened: 0, dried: 0, died: 0, products: 0, firstRun: !S.seen.play };
    S.plots.forEach(function (p) {
      var wasRipe = isRipe(p), wasDead = p.dead, wasDry = isDry(p);
      advancePlot(p, at);
      if (!wasRipe && isRipe(p)) report.ripened++;
      if (!wasDead && p.dead) report.died++;
      if (!wasDry && isDry(p)) report.dried++;
    });
    S.animals.forEach(function (a) {
      var before = a.product;
      advanceAnimal(a, at);
      if (a.product > before) report.products += (a.product - before);
    });
    if (!S.orders.length) makeOrders(true);
    return report;
  }

  /* ---------------- orders ---------------- */
  function makeOrders(fill) {
    var want = TUNE.orderCount - S.orders.length;
    for (var i = 0; i < want; i++) {
      var seed = "o" + (S.orderSeq++) + "-" + S.level;
      S.orders.push(D.makeOrder(seed, marketDay(), S.level));
    }
    if (fill && !S.orders.length) S.orders.push(D.makeOrder("o0", marketDay(), S.level));
  }

  /* ---------------- actions ---------------- */
  function emit(name, detail) {
    listeners.forEach(function (fn) { try { fn(name, detail); } catch (e) {} });
  }
  function on(fn) { listeners.push(fn); }

  function plant(i, cropId) {
    var p = S.plots[i], c = D.crop(cropId);
    if (!p || !p.u || p.crop || !c) return { ok: false, why: "bad" };
    if (c.lvl > S.level) return { ok: false, why: "level" };
    if (S.coins < c.seed) return { ok: false, why: "coins" };
    S.coins -= c.seed;
    p.crop = c.id;
    p.plantedAt = now();
    p.lastAt = p.plantedAt;
    p.growth = 0;
    p.water = waterCap(p);
    p.drySince = 0;
    p.dried = 0;
    p.dead = false;
    p.born = p.plantedAt;
    saveSoon();
    emit("plant", { plot: i, crop: c.id });
    return { ok: true, crop: c };
  }

  function water(i) {
    var p = S.plots[i];
    if (!p || !p.crop || p.dead || isRipe(p)) return { ok: false };
    advancePlot(p, now());
    p.water = waterCap(p);
    p.drySince = 0;
    saveSoon();
    emit("water", { plot: i });
    return { ok: true };
  }

  function waterAll() {
    var n = 0;
    S.plots.forEach(function (p, i) {
      if (p.crop && !p.dead && !isRipe(p) && isDry(p)) { water(i); n++; }
    });
    return n;
  }

  function harvest(i) {
    var p = S.plots[i];
    if (!p || !p.crop) return { ok: false };
    advancePlot(p, now());
    if (!isRipe(p)) return { ok: false, why: p.dead ? "dead" : "growing" };
    var c = D.crop(p.crop);
    var perfect = p.dried === 0;
    var qty = c.yield + (perfect ? 1 : 0);
    var put = addItem(c.id, qty);
    if (put <= 0) return { ok: false, why: "barn" };
    addXp(c.xp);
    S.stats.harvests++;
    var coinsBonus = perfect ? Math.round(c.seed * 0.2) : 0;
    S.coins += coinsBonus;
    p.crop = null; p.growth = 0; p.water = 0; p.dried = 0; p.dead = false; p.drySince = 0; p.plantedAt = 0;
    saveSoon();
    emit("harvest", { plot: i, item: c.id, qty: put, perfect: perfect, xp: c.xp });
    return { ok: true, item: c.id, qty: put, perfect: perfect, xp: c.xp };
  }

  function harvestAll() {
    var out = [];
    S.plots.forEach(function (p, i) { if (isRipe(p)) { var r = harvest(i); if (r.ok) out.push(r); } });
    return out;
  }

  function pull(i) {
    var p = S.plots[i];
    if (!p || !p.crop) return { ok: false };
    var c = D.crop(p.crop);
    var back = Math.round(c.seed * TUNE.seedSell);
    S.coins += back;
    p.crop = null; p.growth = 0; p.water = 0; p.dried = 0; p.dead = false; p.drySince = 0; p.plantedAt = 0;
    saveSoon();
    emit("pull", { plot: i, back: back });
    return { ok: true, back: back };
  }

  function buyPlot(i) {
    var p = S.plots[i];
    if (!p || p.u) return { ok: false };
    if (!canUnlockPlot(i)) return { ok: false, why: "level", need: D.LAND_LVL[i] };
    var cost = D.LAND_COST[i];
    if (S.coins < cost) return { ok: false, why: "coins" };
    S.coins -= cost;
    p.u = true;
    addXp(10);
    save();
    emit("land", { plot: i });
    return { ok: true };
  }

  function buyBarn() {
    if (S.barnIdx >= D.BARN.length - 1) return { ok: false, why: "max" };
    var next = D.BARN[S.barnIdx + 1];
    if (S.coins < next.cost) return { ok: false, why: "coins" };
    S.coins -= next.cost;
    S.barnIdx++;
    addXp(8);
    save();
    emit("barnUp", {});
    return { ok: true, cap: barnCap() };
  }

  function buyAnimal(typeId) {
    var type = D.animal(typeId);
    if (!type) return { ok: false };
    if (type.lvl > S.level) return { ok: false, why: "level", need: type.lvl };
    if (S.animals.length >= TUNE.maxAnimals) return { ok: false, why: "max" };
    if (S.coins < type.cost) return { ok: false, why: "coins" };
    S.coins -= type.cost;
    S.animals.push({
      id: "a" + now() + Math.floor(Math.random() * 999),
      type: type.id, hunger: 0, work: 0, product: 0, lastAt: now()
    });
    addXp(6);
    save();
    emit("animal", { type: type.id });
    return { ok: true };
  }

  function feed(animalId) {
    var a = S.animals.filter(function (x) { return x.id === animalId; })[0];
    if (!a) return { ok: false };
    var type = D.animal(a.type);
    advanceAnimal(a, now());
    if (!takeItem(type.fodder, type.qty)) return { ok: false, why: "fodder", need: type.fodder, qty: type.qty };
    a.hunger = type.hunger * MIN;
    a.lastAt = now();
    saveSoon();
    emit("feed", { id: animalId });
    return { ok: true };
  }

  function collect(animalId) {
    var a = S.animals.filter(function (x) { return x.id === animalId; })[0];
    if (!a) return { ok: false };
    var type = D.animal(a.type);
    advanceAnimal(a, now());
    if (a.product <= 0) return { ok: false, why: "empty" };
    var n = a.product;
    var put = addItem(type.item, n);
    if (put <= 0) return { ok: false, why: "barn" };
    a.product -= put;
    addXp(type.xp * put);
    saveSoon();
    emit("collect", { id: animalId, item: type.item, qty: put, xp: type.xp * put });
    return { ok: true, item: type.item, qty: put, xp: type.xp * put };
  }

  function sell(itemId, qty) {
    var have = S.barn[itemId] || 0;
    qty = Math.min(Math.max(1, Math.floor(qty || 1)), have);
    if (!have) return { ok: false };
    var unit = priceOf(itemId);
    var total = unit * qty;
    S.barn[itemId] = have - qty;
    if (S.barn[itemId] <= 0) delete S.barn[itemId];
    S.coins += total;
    S.stats.earned += total;
    S.stats.sold += qty;
    addXp(Math.max(1, Math.round(qty * 1.5)));
    save();
    emit("sell", { item: itemId, qty: qty, total: total });
    return { ok: true, total: total, unit: unit };
  }

  function sellAll(itemId) {
    return sell(itemId, S.barn[itemId] || 0);
  }

  function orderReady(o) {
    return o.wants.every(function (w) { return (S.barn[w.item] || 0) >= w.n; });
  }
  function deliver(orderId) {
    var idx = -1;
    S.orders.forEach(function (o, i) { if (o.id === orderId) idx = i; });
    if (idx < 0) return { ok: false };
    var o = S.orders[idx];
    if (!orderReady(o)) return { ok: false, why: "short" };
    o.wants.forEach(function (w) { takeItem(w.item, w.n); });
    S.coins += o.coins;
    S.stats.earned += o.coins;
    addXp(o.xp);
    S.orders.splice(idx, 1);
    makeOrders(false);
    save();
    emit("order", { coins: o.coins, xp: o.xp });
    return { ok: true, coins: o.coins, xp: o.xp };
  }

  /* ---------------- boot ---------------- */
  function start() {
    load();
    makeOrders(false);
    var report = advanceAll();
    save();
    emit("boot", { report: report });
    return report;
  }

  return {
    MIN: MIN, DAY: DAY, TUNE: TUNE, D: D,
    start: start, save: save, saveSoon: saveSoon, reset: reset, load: load, normalize: normalize,
    state: function () { return S; },
    now: now,
    setReadOnly: function (v) { readOnly = !!v; },
    testClock: function (ms) { clockOffset = ms || 0; },
    lang: function () { return lang; }, setLang: setLang, t: t, num: num, fmt: fmt,
    on: on, emit: emit,
    cropOf: cropOf, need: need, waterCap: waterCap, witherMs: witherMs,
    isRipe: isRipe, isDry: isDry, progress: progress, timeLeft: timeLeft,
    barnCap: barnCap, barnUsed: barnUsed, barnFree: barnFree,
    priceOf: priceOf, marketDay: marketDay, marketTrend: marketTrend,
    addXp: addXp, addItem: addItem, takeItem: takeItem,
    unlockedCrops: unlockedCrops, unlockedAnimals: unlockedAnimals, canUnlockPlot: canUnlockPlot,
    advanceAll: advanceAll, advancePlot: advancePlot, advanceAnimal: advanceAnimal,
    plant: plant, water: water, waterAll: waterAll, harvest: harvest, harvestAll: harvestAll, pull: pull,
    buyPlot: buyPlot, buyBarn: buyBarn, buyAnimal: buyAnimal, feed: feed, collect: collect,
    sell: sell, sellAll: sellAll, orderReady: orderReady, deliver: deliver,
    makeOrders: makeOrders
  };
})();
