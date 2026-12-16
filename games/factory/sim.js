/* مصنع (MASNA3) — production line engine.
   Pure: no DOM. The page and the mission tests run this same file.

   The line is a row of slots. A product has a recipe: an ordered list of
   machine types. A slot can only work on the step whose type matches its
   machine, so the line has to be built in recipe order — and the slowest
   machine on it sets the pace. That is the whole game: balance the line,
   keep it fed, and pay for it. */
(function (root) {
  'use strict';

  var MACH = {}, PROD = {}, ORDER = [];

  function configure(machines, products) {
    MACH = {}; PROD = {}; ORDER = [];
    machines.forEach(function (m) { MACH[m.id] = m; ORDER.push(m.id); });
    products.forEach(function (p) { PROD[p.id] = p; });
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function newState(mission) {
    var slots = [];
    for (var i = 0; i < mission.slots; i++) slots.push(null);
    /* the saw you already own: every workshop starts with its first machine */
    if (mission.starter) slots[0] = { type: mission.starter, level: 1, staff: 0 };
    return {
      mission: mission, slots: slots, cash: mission.cash, day: 1,
      workers: mission.workers == null ? 3 : mission.workers,   /* a workshop opens with a crew */
      out: 0, shipped: 0, earned: 0, spent: 0, bins: [], runDays: 0,
      setup: 0,                  // days left before the line is ready
      product: null,             // the recipe the line is set to
      queue: 0,                  // units waiting at the front of the line
      made: 0,                   // units of the current order made
      orders: (mission.orders || []).slice(),
      taken: null,               // the order being produced
      done: 0,                   // orders finished
      over: null, reason: '', history: [], notes: []
    };
  }

  /* ------------------------------------------------------------ derived */
  function compute(st) {
    var m = st.mission, i, d;
    var power = m.power || 0, powerUse = 0, upkeep = 0, cap = [];
    var filled = 0;
    for (i = 0; i < st.slots.length; i++) {
      var s = st.slots[i];
      if (!s) { cap.push(0); continue; }
      d = MACH[s.type];
      filled++;
      powerUse += d.power || 0;
      upkeep += d.upkeep + (d.upkeepUp || 0) * (s.level - 1);
      var c = d.cap + (d.capUp || 0) * (s.level - 1);
      var staffed = Math.min(1, (s.staff || 0) / (d.crew || 1));
      cap.push(c * staffed);
    }
    var powerRatio = powerUse > 0 ? Math.min(1, power / powerUse) : 1;
    var rate = 0, recipe = st.product ? PROD[st.product].recipe : null, aligned = true;
    if (recipe) {
      rate = Infinity;
      for (i = 0; i < recipe.length; i++) {
        var s2 = st.slots[i];
        if (!s2 || s2.type !== recipe[i]) { aligned = false; break; }
        rate = Math.min(rate, cap[i]);
      }
      if (!aligned) rate = 0;
      if (rate === Infinity) rate = 0;
      rate = rate * powerRatio;
    }
    var wages = st.workers * (m.wage || 6);
    return {
      slots: st.slots, cap: cap, filled: filled, powerUse: powerUse, powerRatio: powerRatio,
      upkeep: upkeep, wages: wages, costs: upkeep + wages,
      rate: Math.floor(rate * 100) / 100, aligned: aligned, recipe: recipe
    };
  }

  function canPlace(st, i, type) {
    if (i < 0 || i >= st.slots.length) return { ok: false, why: 'slot' };
    var d = MACH[type];
    if (!d) return { ok: false, why: 'machine' };
    if (st.mission.unlocked !== 'all' && st.mission.unlocked.indexOf(type) < 0) return { ok: false, why: 'locked' };
    if (st.cash < d.cost) return { ok: false, why: 'cash' };
    return { ok: true };
  }

  function place(st, i, type) {
    var c = canPlace(st, i, type);
    if (!c.ok) return c;
    var d = MACH[type];
    var old = st.slots[i];
    if (old) st.spent += 0;                    // old machine is scrap
    st.slots[i] = { type: type, level: 1, staff: 0 };
    st.cash -= d.cost;
    st.spent += d.cost;
    st.setup = Math.max(st.setup, d.setup || 0);
    return { ok: true, cost: d.cost };
  }

  function clear(st, i) {
    if (!st.slots[i]) return { ok: false, why: 'empty' };
    st.slots[i] = null;
    st.setup = Math.max(st.setup, 1);
    return { ok: true };
  }

  /* Moving a machine to another slot costs a little and stops the line for a
     day — much cheaper than buying a second one, and it is how a real
     workshop changes what it makes. */
  function move(st, from, to) {
    if (from === to) return { ok: false, why: 'same' };
    if (!st.slots[from]) return { ok: false, why: 'empty' };
    if (to < 0 || to >= st.slots.length) return { ok: false, why: 'slot' };
    var fee = st.mission.moveFee == null ? 60 : st.mission.moveFee;
    if (st.cash < fee) return { ok: false, why: 'cash' };
    var a = st.slots[from], b = st.slots[to] || null;
    st.slots[to] = a; st.slots[from] = b;
    st.cash -= fee; st.spent += fee;
    st.setup = Math.max(st.setup, 1);
    return { ok: true, cost: fee };
  }

  function upgrade(st, i) {
    var s = st.slots[i];
    if (!s) return { ok: false, why: 'empty' };
    var d = MACH[s.type];
    if (s.level >= 4) return { ok: false, why: 'max' };
    var cost = Math.round(d.cost * 0.8 * s.level);
    if (st.cash < cost) return { ok: false, why: 'cash' };
    st.cash -= cost; st.spent += cost; s.level++;
    return { ok: true, cost: cost };
  }

  function hire(st, n) {
    var cost = n * (st.mission.hire || 120);
    if (st.cash < cost) return { ok: false, why: 'cash' };
    st.cash -= cost; st.spent += cost; st.workers += n;
    return { ok: true, cost: cost };
  }

  /* Put the crew on the machines: every machine wants its crew, in order. */
  function staff(st) {
    var left = st.workers;
    st.slots.forEach(function (s) {
      if (!s) return;
      var d = MACH[s.type];
      var need = d.crew || 1;
      s.staff = Math.min(need, left);
      left -= s.staff;
    });
    return left;
  }

  function takeOrder(st, id) {
    var o = null;
    for (var i = 0; i < st.orders.length; i++) if (st.orders[i].id === id) o = st.orders[i];
    if (!o) return { ok: false, why: 'order' };
    /* an advance on the order: taking it is what puts money in the till, so a
       tight workshop can afford to build the line the order needs */
    var dep = Math.round(o.price * (st.mission.dep == null ? 0.25 : st.mission.dep));
    st.cash += dep; st.earned += dep; st.deposit = dep;
    st.taken = o; st.product = o.product; st.made = 0; st.queue = 0; st.bins = []; st.runDays = 0;
    var d = PROD[o.product];
    st.setup = Math.max(st.setup, d.setup || 0);
    st.orders = st.orders.filter(function (x) { return x.id !== id; });
    return { ok: true };
  }

  /* One day: pay the bills, run the line, ship what is finished. */
  function advance(st) {
    if (st.over) return null;
    var m = st.mission, cs = compute(st), events = [];
    st.cash -= cs.costs;
    if (st.setup > 0) { st.setup--; }

    if (st.taken && st.setup === 0 && cs.rate > 0) {
      /* what piles up in front of each machine: the previous step is faster,
         so its output waits here. Capped because it is a drawing, not stock. */
      st.runDays++;
      for (var b = 1; b < cs.recipe.length; b++) {
        var pile = Math.max(0, cs.cap[b - 1] - cs.cap[b]);
        st.bins[b] = Math.min(40, (st.bins[b] || 0) + pile);
      }
      var o = st.taken;
      var room = o.qty - st.made;
      var units = Math.min(Math.floor(cs.rate), room);
      st.made += units;
      st.shipped += units;
      if (st.made >= o.qty) {
        var pay = o.price - (st.deposit || 0);
        st.cash += pay; st.earned += pay; st.done++;
        st.taken = null; st.product = null;
        events.push({ kind: 'shipped', product: o.product, qty: o.qty, pay: pay + (st.deposit || 0) });
        st.deposit = 0;
      }
    }

    var rec = {
      day: st.day, cash: Math.round(st.cash), made: st.made, shipped: st.shipped, earned: st.earned,
      rate: cs.rate, costs: cs.costs, done: st.done, product: st.product
    };
    st.history.push(rec);

    if (st.cash < 0) { st.over = 'lose'; st.reason = 'bankrupt'; }
    else if (m.goal && goalState(st, compute(st)).ok) { st.over = 'win'; st.reason = 'goal'; st.wonAt = st.day; }
    if (!st.over) {
      st.day++;
      if (st.day > m.days) { st.over = 'lose'; st.reason = 'time'; }
    }
    return { rec: rec, events: events, cs: compute(st) };
  }

  function goalState(st, cs) {
    var g = st.mission.goal || {}, items = [], ok = true, pct = 1;
    function add(k, v, t) {
      items.push({ k: k, v: v, t: t, ok: v >= t });
      if (v < t) { ok = false; pct = Math.min(pct, t > 0 ? v / t : 1); }
    }
    if (g.shipped) add('shipped', st.shipped, g.shipped);
    if (g.earned) add('earned', st.earned, g.earned);
    if (g.orders) add('orders', st.done, g.orders);
    if (g.cash) add('cash', Math.round(st.cash), g.cash);
    return { ok: ok, items: items, pct: ok ? 1 : pct };
  }

  /* ---------------------------------------------------------------- bot */
  /* A foreman: take the order worth the most per day, build the recipe from
     the back (so the bottleneck is at the end and nothing piles up), raise
     whichever machine is slowest, hire the crew, and run. */
  function valueOf(o) { return o.price / (o.qty || 1); }

  function costToAlign(st, recipe) {
    var cost = 0;
    for (var i = 0; i < recipe.length; i++) {
      var s = st.slots[i];
      if (!s || s.type !== recipe[i]) cost += MACH[recipe[i]].cost;
    }
    return cost;
  }

  /* Machines past the end of the recipe do nothing but cost money. */
  function clearStale(st) {
    var recipe = st.product ? PROD[st.product].recipe : [];
    for (var i = recipe.length; i < st.slots.length; i++) {
      if (st.slots[i]) st.slots[i] = null;
    }
  }

  function botBuild(st) {
    var cs = compute(st);
    /* 1. the machine the recipe needs next that is missing or slowest */
    if (!st.product) {
      /* Only take an order the workshop can actually build right now: the
         cost of the machines it is missing, plus two days of bills. Taking
         one it cannot build leaves a half line that eats money and makes
         nothing. */
      var best = null, cheapest = null;
      st.orders.forEach(function (o) {
        var recipe = PROD[o.product].recipe;
        if (recipe.length > st.slots.length) return;      /* no room on the floor */
        var cost = costToAlign(st, recipe);
        var spot = { o: o, v: valueOf(o), cost: cost };
        if (!cheapest || cost < cheapest.cost) cheapest = spot;
        if (st.cash < cost + cs.costs * 2) return;
        if (!best || spot.v > best.v) best = spot;
      });
      if (!best) {
        /* nothing affordable today: clear what is in the way, then wait */
        if (cheapest && cheapest.cost === 0) best = cheapest;
        else { clearStale(st); return; }
      }
      takeOrder(st, best.o.id);
      cs = compute(st);
    }
    var recipe = cs.recipe;
    if (!recipe) return;
    for (var i = 0; i < recipe.length; i++) {
      var s = st.slots[i];
      if (!s || s.type !== recipe[i]) {
        if (st.cash >= MACH[recipe[i]].cost) place(st, i, recipe[i]);
        else return;
        cs = compute(st);
      }
    }
    clearStale(st);
    /* 1b. fill the recipe by moving machines it already owns before buying */
    for (var i2 = 0; i2 < recipe.length; i2++) {
      var cur = st.slots[i2];
      if (cur && cur.type === recipe[i2]) continue;
      var from = -1;
      for (var j = i2 + 1; j < st.slots.length; j++) {
        if (st.slots[j] && st.slots[j].type === recipe[i2]) { from = j; break; }
      }
      if (from >= 0) move(st, from, i2);
    }
    /* 2. raise the slowest step */
    var guard = 0;
    while (guard++ < 12) {
      cs = compute(st);
      var low = -1, lowCap = Infinity;
      for (var j = 0; j < recipe.length; j++) {
        if (cs.cap[j] < lowCap) { lowCap = cs.cap[j]; low = j; }
      }
      if (low < 0 || !st.slots[low]) return;
      var d = MACH[st.slots[low].type];
      var up = Math.round(d.cost * 0.8 * st.slots[low].level);
      var needed = 0;
      st.slots.forEach(function (sl) { if (sl) needed += MACH[sl.type].crew || 1; });
      if (st.workers < needed && st.cash >= (st.mission.hire || 120)) { hire(st, needed - st.workers); }
      if (st.cash >= up + cs.costs * 3) upgrade(st, low);
      else return;
    }
  }

  function botPlay(mission) {
    var st = newState(mission), guard = 0;
    while (!st.over && guard++ < 400) {
      staff(st);
      botBuild(st);
      staff(st);
      advance(st);
    }
    return st;
  }

  function idlePlay(mission) {
    var st = newState(mission), guard = 0;
    while (!st.over && guard++ < 400) { staff(st); advance(st); }
    return st;
  }

  function summary(st) {
    var cs = compute(st);
    return {
      over: st.over, reason: st.reason, day: st.day, wonAt: st.wonAt || 0,
      cash: Math.round(st.cash), shipped: st.shipped, earned: st.earned,
      orders: st.done, rate: cs.rate, costs: cs.costs,
      slots: st.slots.map(function (s) { return s ? s.type + s.level : null; }),
      goal: goalState(st, cs)
    };
  }

  var API = {
    configure: configure, newState: newState, compute: compute, goalState: goalState,
    canPlace: canPlace, place: place, clear: clear, move: move, upgrade: upgrade, hire: hire,
    staff: staff, takeOrder: takeOrder, advance: advance,
    botPlay: botPlay, idlePlay: idlePlay, summary: summary,
    machines: function () { return MACH; }, products: function () { return PROD; }
  };
  root.MASNA3_SIM = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
