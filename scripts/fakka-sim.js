/* فَكّة (FAKKA) — the drawer engine, headless, as a generator tool.
 *
 * This is the model the shift generator measures against. It lives here and
 * not in games/fakka/ because the page does not load it: the game has its own
 * renderer and its own step loop, and shipping a second engine nobody calls
 * invites the two to drift apart. If the game's rules change, change them
 * here too and regenerate - the generator refuses a ladder that stops holding.
 *
 *   var SIM = require('./sim.js');
 *   var r = SIM.play(SIM.shift({venue:0, goal:5, clock:200, ...}, 7), 1234);
 *
 * The cashier in here is perfect: it always hands over the fewest pieces the
 * drawer can make, breaks a note when the drawer is short, and never miscounts.
 * What it is not is fast - counting takes time, and the drawer runs out.
 */
(function (root) {
  'use strict';

  var DEN = [25, 50, 100, 500, 1000, 2000, 5000, 10000, 20000];
  var NEXT = {
    50: [25, 25],
    100: [50, 50],
    500: [100, 100, 100, 100, 50, 50],
    1000: [500, 500],
    2000: [1000, 1000],
    5000: [1000, 1000, 1000, 1000, 1000],
    10000: [5000, 5000],
    20000: [10000, 10000]
  };
  var SMALL = [25, 50, 100, 500];

  /* how long a pair of hands takes */
  var SERVE_BASE = 1.5;      /* picking the customer's change out of the drawer */
  var PER_PIECE = 0.35;      /* and counting each piece over */
  var ROUNDUP_BASE = 2.2;    /* fishing for the next size up instead of exact */
  var REFUSE_TIME = 3.5;     /* "معلش، مش معايا فكة" - then they walk */
  var BREAK_BASE = 0.85;
  var BREAK_PER_PIECE = 0.13;

  function drawer(a, b, c, d, e, f, g, h, i) {
    return { 25: a, 50: b, 100: c, 500: d, 1000: e, 2000: f, 5000: g, 10000: h, 20000: i };
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var VENUES = [
    { id: 'kiosk', items: [
      ['عيش', 500], ['لبن', 1800], ['مياه', 750], ['شاي', 2500], ['سكر', 3200],
      ['بسكوت', 1250], ['شيبسي', 1000], ['بيض', 4500], ['جبنة', 6750], ['مشروب', 2000],
      ['بطارية', 1500], ['مناديل', 750], ['حمص', 1250], ['شوكولاتة', 1750], ['قهوة', 4000],
      ['مكرونة', 1500], ['تونة', 3750], ['ملح', 300], ['عصير', 950], ['سكر صغير', 1050]
    ] },
    { id: 'foul', items: [
      ['فول', 1500], ['طعمية', 750], ['بيض', 1250], ['عيش', 500], ['شاي', 500],
      ['بطاطس', 1000], ['جبنة', 1750], ['مخلل', 500], ['سلطة', 1000], ['مياه', 750],
      ['ساندوتش فول', 2000], ['ساندوتش طعمية', 1500], ['بيض مسلوق', 750], ['حلاوة', 1000],
      ['شكشوكة', 2500], ['كوب شاي', 750]
    ] },
    { id: 'pharmacy', items: [
      ['كمامات', 2500], ['بنادول', 3500], ['فيتامين', 12000], ['شراب كحة', 4500], ['مرهم', 6500],
      ['ترمومتر', 18000], ['لاصق جروح', 1500], ['مطهر', 3000], ['قطرة عين', 5500], ['حفاضات', 22000],
      ['لبن أطفال', 25000], ['شاش', 2000], ['سرنجة', 500], ['كحول', 4000], ['ماسك', 1200], ['مقوي شعر', 9000]
    ] },
    { id: 'microbus', items: [
      ['تذكرة', 1000], ['مشوار', 1500], ['شنطة', 500], ['تذكرة طالب', 750], ['مشوار طويل', 2500],
      ['توصيلة', 3000], ['شنطة كبيرة', 1000], ['تذكرة طفل', 500], ['مشوارين', 3000], ['وقفة', 1500]
    ] },
    { id: 'market', items: [
      ['أرز', 3500], ['زيت', 8000], ['سكر', 3200], ['مكرونة', 1500], ['شاي', 2500],
      ['جبنة', 6750], ['لبن', 1800], ['بيض', 4500], ['دقيق', 4000], ['صابون', 3000],
      ['مياه', 750], ['عصير', 950], ['بسكويت', 550], ['تونة', 3750], ['صلصة', 1250], ['مسحوق', 12000]
    ] }
  ];

  /* ---------------- change ---------------- */
  /* Bounded coin change: the fewest pieces that make `amount` out of what the
     drawer holds. A depth-first search over nine denominations blows up on a
     full drawer, so this is a table: best[amount] = fewest pieces, rebuilt for
     each drawer state and cached while that state lasts. */
  var UNITS = DEN.map(function (d) { return d / 25; });
  var cache = new Map();

  function solve(counts, top) {
    var key = '';
    for (var i = 0; i < DEN.length; i++) key += (counts[DEN[i]] || 0) + ',';
    var hit = cache.get(key);
    if (hit && hit.top >= top) return hit;
    var INF = 1e9;
    var best = new Int32Array(top + 1).fill(INF);
    var pick = new Int32Array(top + 1).fill(-1);
    best[0] = 0;
    for (var di = 0; di < DEN.length; di++) {
      var u = UNITS[di], have = counts[DEN[di]] || 0;
      if (!have || u > top) continue;
      for (var copy = 0; copy < have; copy++) {
        for (var a = top; a >= u; a--) {
          if (best[a - u] + 1 < best[a]) { best[a] = best[a - u] + 1; pick[a] = u; }
        }
      }
    }
    var res = { top: top, best: best, pick: pick };
    cache.set(key, res);
    return res;
  }

  function combo(counts, amount) {
    if (amount === 0) return [];
    var units = Math.round(amount / 25);
    if (units < 0) return null;
    var t = solve(counts, units);
    if (t.best[units] >= 1e9) return null;
    var out = [], cur = units;
    while (cur > 0) { var u = t.pick[cur]; if (u <= 0) return null; out.push(u * 25); cur -= u; }
    return out;
  }

  function decompose(amount) {
    var out = [], rem = Math.round(amount);
    for (var i = DEN.length - 1; i >= 0; i--) {
      while (rem >= DEN[i]) { out.push(DEN[i]); rem -= DEN[i]; }
    }
    return out;
  }

  function choosePay(total, sh, r) {
    var cands = DEN.filter(function (d) { return d >= total; });
    if (!cands.length) return total;
    if (cands.indexOf(total) >= 0 && r() < 0.12) return total;
    cands = cands.slice(0, sh.pay === 'big' ? 3 : 2);
    var weights = cands.map(function (d, i) {
      if (sh.pay === 'big') return 0.6 + i * 1.1;
      if (sh.pay === 'small') return Math.max(0.5, 3 - i * 0.8);
      return 0.8 + (i % 3) * 0.5;
    });
    var order = cands.map(function (d, i) { return { d: d, k: r() / weights[i] }; })
      .sort(function (a, b) { return a.k - b.k; }).map(function (o) { return o.d; });
    for (var k = 0; k < order.length; k++) {
      if ((order[k] - total) % 25 === 0) return order[k];
    }
    return total;
  }

  /* ---------------- the shift ---------------- */
  function makeShift(venueIdx, sh, seed) {
    cache.clear();
    var v = VENUES[venueIdx] || VENUES[0];
    var d = {};
    for (var k in sh.drawer) d[k] = sh.drawer[k];
    return {
      venue: venueIdx, items: v.items, sh: sh, rnd: mulberry32(seed == null ? 99 : seed),
      drawer: d, startValue: value(d),
      clock: sh.clock, left: sh.clock, served: 0, mistakes: 0, leftCount: 0,
      givenTotal: 0, dueTotal: 0, giftTotal: 0, payTotal: 0,
      queue: [], spawnIn: 0.7, busy: null, over: false, broke: 0
    };
  }

  function value(d) {
    var t = 0;
    for (var k in d) t += (+k) * (d[k] || 0);
    return t;
  }
  function smallCount(d) {
    var n = 0;
    SMALL.forEach(function (x) { n += d[x] || 0; });
    return n;
  }

  function makeCustomer(S) {
    var sh = S.sh, r = S.rnd;
    var n = 1 + Math.floor(r() * sh.maxItems);
    var items = [], total = 0;
    for (var i = 0; i < n; i++) {
      var it = S.items[Math.floor(r() * S.items.length)];
      items.push(it);
      total += it[1];
    }
    var exact = r() < 0.25;
    var pieces = exact ? decompose(total) : [choosePay(total, sh, r)];
    var pay = pieces.reduce(function (a, b) { return a + b; }, 0);
    var due = pay - total;
    var tip = !exact && !!sh.tip && r() < sh.tip && due > 0;
    return {
      items: items, total: total, pay: pay, pieces: pieces, due: due,
      change: (tip || due === 0) ? 0 : due, tip: tip,
      patience: sh.patience, max: sh.patience
    };
  }

  function spawn(S) {
    var c = makeCustomer(S);
    c.pieces.forEach(function (d) { S.drawer[d] = (S.drawer[d] || 0) + 1; });
    S.payTotal += c.pay;
    S.queue.push(c);
    S.spawnIn = 0.9 + S.rnd() * 0.7;
    /* the game serves a tip or an exact payer by itself after a beat */
    if (c.tip || c.change === 0) c.auto = 0.9;
  }

  function drawerAfterPay(S, c) {
    var d = {};
    for (var k in S.drawer) d[k] = S.drawer[k];
    return d;
  }

  /* the cashier's plan for one customer: exact change in the fewest pieces,
     a note broken first if that is what it takes, rounding up as a last resort */
  function planFor(S, c) {
    var d = drawerAfterPay(S, c);
    if (c.change <= 0) return { kind: 'exact', pieces: [], cost: 0.4 };
    var cmb = combo(d, c.change);
    if (cmb) return { kind: 'exact', pieces: cmb, cost: SERVE_BASE + PER_PIECE * cmb.length };
    /* break something: the cheapest break that unlocks the change */
    var options = [];
    for (var i = DEN.length - 1; i >= 0; i--) {
      var den = DEN[i];
      if (!(d[den] > 0) || !NEXT[den]) continue;
      var d2 = {};
      for (var k in d) d2[k] = d[k];
      d2[den]--;
      NEXT[den].forEach(function (p) { d2[p] = (d2[p] || 0) + 1; });
      var c2 = combo(d2, c.change);
      if (c2) options.push({ den: den, pieces: c2, cost: BREAK_BASE + BREAK_PER_PIECE * NEXT[den].length + SERVE_BASE + PER_PIECE * c2.length });
    }
    if (options.length) {
      options.sort(function (a, b) { return a.cost - b.cost; });
      var o = options[0];
      return { kind: 'break', den: o.den, pieces: o.pieces, cost: o.cost };
    }
    /* round up: hand over a bigger amount than the change */
    for (var t = c.change + 25; t <= c.change + 200; t += 25) {
      var cu = combo(d, t);
      if (cu) return { kind: 'roundup', pieces: cu, gift: t - c.change, cost: ROUNDUP_BASE + PER_PIECE * cu.length };
    }
    return null;
  }

  function finishService(S, c, plan) {
    if (plan.kind === 'break') {
      S.drawer[plan.den]--;
      NEXT[plan.den].forEach(function (p) { S.drawer[p] = (S.drawer[p] || 0) + 1; });
      S.broke++;
    }
    plan.pieces.forEach(function (d) { S.drawer[d] = (S.drawer[d] || 0) - 1; });
    if (plan.kind === 'roundup') { S.giftTotal += plan.gift; S.givenTotal += c.change + plan.gift; }
    else S.givenTotal += c.change;
    S.dueTotal += c.due;
    S.served++;
    S.queue.shift();
  }

  function leave(S, i) {
    var c = S.queue[i];
    if (!c) return;
    (c.pieces || [c.pay]).forEach(function (d) { S.drawer[d] = Math.max(0, (S.drawer[d] || 0) - 1); });
    S.payTotal -= c.pay;
    S.queue.splice(i, 1);
    S.leftCount++;
  }

  /* 'exact' is the cashier in planFor. 'greedy' grabs the biggest piece it can
     and never breaks a note, which is what a careless player does. 'none' is
     nobody behind the counter. */
  /* a player who never breaks a note: exact change when the drawer can make
     it, a rounded-up handover when it cannot. The drawer drains, the gifts pile
     up, and by the later shifts the queue stops moving. */
  function planNoBreak(S, c) {
    var d = drawerAfterPay(S, c);
    if (c.change <= 0) return { kind: 'exact', pieces: [], cost: 0.4 };
    var cmb = combo(d, c.change);
    if (cmb) return { kind: 'exact', pieces: cmb, cost: SERVE_BASE + PER_PIECE * cmb.length };
    for (var t = c.change + 25; t <= c.change + 400; t += 25) {
      var cu = combo(d, t);
      if (cu) return { kind: 'roundup', pieces: cu, gift: t - c.change, cost: ROUNDUP_BASE + PER_PIECE * cu.length };
    }
    return null;
  }

  /* The slow hand: the change is right, but it is counted out in the smallest
     pieces the drawer has instead of the fewest. Every piece costs 0.35s of
     counting, so the drawer decides how fast the queue moves - which is the
     skill the game is actually about. */
  function planSlow(S, c) {
    var d = drawerAfterPay(S, c);
    if (c.change <= 0) return { kind: 'exact', pieces: [], cost: 0.4 };
    var pieces = [], rem = c.change;
    for (var i = 0; i < DEN.length; i++) {
      while (rem >= DEN[i] && (d[DEN[i]] || 0) > 0) { pieces.push(DEN[i]); d[DEN[i]] = (d[DEN[i]] || 0) - 1; rem -= DEN[i]; }
    }
    if (rem !== 0) return { kind: 'wrong', pieces: [], cost: 1.2 };
    return { kind: 'exact', pieces: pieces, cost: SERVE_BASE + PER_PIECE * pieces.length };
  }

  function step(S, dt) {
    if (S.over) return;
    S.left -= dt;
    if (S.left <= 0) { S.left = 0; S.over = true; return; }
    var rate = S.busy && S.busy.plan.kind === 'break' ? 1.6 : 1;
    for (var i = S.queue.length - 1; i >= 0; i--) {
      var c = S.queue[i];
      c.patience -= dt * (i === 0 ? rate : 0.55);
      if (c.patience <= 0) leave(S, i);
    }
    if (S.busy) {
      S.busy.t += dt;
      if (S.busy.t >= S.busy.plan.cost) {
        var b = S.busy;
        S.busy = null;
        if (S.queue[0] === b.c) {
          if (b.plan.kind === 'refuse') {
            S.refused = (S.refused || 0) + 1;
            var idx = S.queue.indexOf(b.c);
            if (idx >= 0) leave(S, idx);
          } else if (b.plan.kind === 'wrong') {
            S.mistakes++;
            b.c.patience = Math.max(0.8, b.c.patience - b.c.max * 0.22);
          } else finishService(S, b.c, b.plan);
        }
      }
    }
    if (S.spawnIn > 0) S.spawnIn -= dt;
    if (S.spawnIn <= 0 && S.queue.length < 2 && !S.over) spawn(S);
    if (S.strategy === 'none') return;
    if (!S.busy && S.queue.length) {
      var head = S.queue[0];
      if (head.auto > 0) {
        head.auto -= dt;
        if (head.auto <= 0) { head.auto = 0; S.busy = { c: head, t: 0, plan: { kind: 'exact', pieces: [], cost: 0.35 } }; }
      } else {
        var plan = (S.strategy === 'nobreak' ? planNoBreak : S.strategy === 'slow' ? planSlow : planFor)(S, head);
        /* nothing the drawer can do: the customer is told so and walks in a
           fixed beat, instead of standing there eating the whole shift */
        if (!plan) plan = { kind: 'refuse', pieces: [], cost: REFUSE_TIME };
        S.busy = { c: head, t: 0, plan: plan };
      }
    }
  }

  function play(sh, seed, strategy) {
    var S = makeShift(sh.venue || 0, sh, seed);
    S.strategy = strategy || 'exact';
    var guard = 0;
    while (!S.over && guard++ < 60000) step(S, 1 / 30);
    S.expected = S.startValue + S.payTotal - S.dueTotal;
    S.actual = value(S.drawer);
    S.diff = S.actual - S.expected;
    S.small = smallCount(S.drawer);
    S.stars = S.served >= Math.ceil(sh.goal * 0.5) ? 1 : 0;
    if (S.served >= sh.goal) S.stars = 2;
    if (S.served >= sh.goal && S.mistakes <= 1 && S.diff >= -100 && S.small >= 6) S.stars = 3;
    return S;
  }

  function lazy(sh, seed) { return play(sh, seed, 'slow'); }

  function idle(sh, seed) { return play(sh, seed, 'none'); }

  var SIM = {
    DEN: DEN, NEXT: NEXT, SMALL: SMALL, VENUES: VENUES, drawer: drawer,
    combo: combo, decompose: decompose, makeShift: makeShift, makeCustomer: makeCustomer,
    planFor: planFor, planSlow: planSlow, step: step, play: play, lazy: lazy, idle: idle, value: value,
    SERVE_BASE: SERVE_BASE, PER_PIECE: PER_PIECE, REFUSE_TIME: REFUSE_TIME
  };
  if (typeof module === 'object' && module.exports) module.exports = SIM;
  else root.FAKKA_SIM = SIM;
})(typeof self !== 'undefined' ? self : this);
