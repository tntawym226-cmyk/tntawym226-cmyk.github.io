/* كشك (KOSHK) — the simulation. No DOM, no timers, no globals beyond KOSHK_SIM.
   Every rule that touches money lives here, so the harness in dev/ can run
   thousands of careers and check the arithmetic without a browser. */
(function (root) {
  "use strict";

  var D = root.KOSHK_DATA;
  if (!D && typeof require === "function") { require("./data.js"); D = root.KOSHK_DATA; }

  var P = D.P, SKUS = D.SKUS, TIERS = D.TIERS, UPGRADES = D.UPGRADES, HOODS = D.HOODS, EVENTS = D.EVENTS, PEOPLE = D.PEOPLE, CUSTOMERS = D.CUSTOMERS, REP_TIERS = D.REP_TIERS;
  var SAVE_VERSION = 1;

  /* ------------------------------------------------------------------ rng */
  function rngNext(st) {
    var a = st.rng | 0;
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    st.rng = a >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function hash2(a, b) {
    var h = (a * 374761393 + b * 668265263) | 0;
    h = (h ^ (h >>> 13)) | 0;
    h = Math.imul(h, 1274126177) | 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  /* ----------------------------------------------------------------- money */
  function spend(st, amount, kind) {
    amount = Math.round(amount);
    if (amount <= 0) return 0;
    st.cash -= amount;
    st.ledger.push({ d: st.day, k: kind, a: -amount });
    return amount;
  }
  function earn(st, amount, kind) {
    amount = Math.round(amount);
    if (amount <= 0) return 0;
    st.cash += amount;
    st.ledger.push({ d: st.day, k: kind, a: amount });
    return amount;
  }

  /* ------------------------------------------------------------- the state */
  function newCareer(opts) {
    opts = opts || {};
    var seed = (opts.seed == null ? (Date.now() ^ 0x9e3779b9) : opts.seed) >>> 0;
    var hood = HOODS[0], i;
    for (i = 0; i < HOODS.length; i++) if (HOODS[i].id === opts.hood) hood = HOODS[i];
    var tierIdx = Math.max(0, Math.min(TIERS.length - 1, (opts.tier || 1) - 1));
    var st = {
      v: SAVE_VERSION,
      seed: seed,
      rng: seed,
      day: 0,                 // 0-based day index inside the run
      tier: TIERS[tierIdx].id,
      hood: hood.id,
      name: opts.name || D.NAMES[hash2(seed, 7) % D.NAMES.length],
      cash: opts.cash || TIERS[tierIdx].open,
      rep: 55,
      prices: {}, stock: {}, batches: {}, carried: [],
      upgrades: {},
      flags: {},
      debt: 0,
      ledger: [],
      days: [],
      log: [],
      event: null,            // pending weekly event: {id, taken:false}
      bankrupt: false,
      done: false
    };
    for (i = 0; i < SKUS.length; i++) {
      st.prices[SKUS[i].id] = SKUS[i].comp;
      st.stock[SKUS[i].id] = 0;
      st.batches[SKUS[i].id] = [];
    }
    st.ledger.push({ d: 0, k: "open", a: st.cash });
    return st;
  }

  function skuById(id) {
    for (var i = 0; i < SKUS.length; i++) if (SKUS[i].id === id) return SKUS[i];
    return null;
  }
  function hoodOf(st) {
    for (var i = 0; i < HOODS.length; i++) if (HOODS[i].id === st.hood) return HOODS[i];
    return HOODS[0];
  }
  function tierOf(st) { return TIERS[st.tier - 1]; }

  function caps(st) {
    var tier = tierOf(st), out = { slots: tier.slots, cold: tier.cold, cap: tier.cap, hold: tier.hold, footMul: 1, wage: 0 };
    for (var k in st.upgrades) {
      if (!st.upgrades[k] || !UPGRADES[k]) continue;
      var u = UPGRADES[k];
      out.slots += u.slots || 0;
      out.hold += u.hold || 0;
      out.cold += u.cold || 0;
      out.capPct = (out.capPct || 0) + (u.capPct || 0);
      out.footMul += u.footPct || 0;
      out.wage += u.wage || 0;
    }
    out.cap = Math.round(tier.cap * (1 + (out.capPct || 0)));
    return out;
  }

  /* money is counted in piasters but every price is a whole pound: a kiosk
     selling bread does not do halves, and a label must not lie about a price */
  function pound(x) { return Math.round(x / 100) * 100; }

  /* ---------------------------------------------------------- the wholesale */
  /* Every day the market puts out a sheet: the same list for everyone running
     the same career, and a new one tomorrow. One item is hot (the wholesaler
     wants 1.5× for it today), one is going cheap (0.75×), the rest drift a few
     percent. Nothing here touches the customers' side of the game. */
  var HOT_MULT = 1.35, CHEAP_MULT = 0.75, DRIFT = 0.02;
  function waveOf(sku, week) {
    return Math.sin(week * 1.7 + sku.cost * 0.0011) * 0.10 + Math.cos(week * 0.9 + sku.pop * 0.13) * 0.06;
  }
  /* the wholesaler never goes past the price next door, so the multiplier has to
     be measured after that ceiling: an item whose price cannot move today is not
     put on the sheet, or the tag would promise a change that never arrives */
  function capped(sku, raw) { return Math.max(100, Math.min(pound(raw), sku.comp - 100)); }
  function picks(day, mult) {
    var week = Math.floor(day / 7), out = [], i, sku;
    for (i = 0; i < SKUS.length; i++) {
      sku = SKUS[i];
      var base = capped(sku, sku.cost * (1 + waveOf(sku, week)));
      var moved = capped(sku, sku.cost * (1 + waveOf(sku, week)) * mult);
      /* the tag has to mean something: a pound up is not a hot item */
      if (mult > 1 ? moved >= base * 1.08 : moved <= base * 0.92) out.push(sku.id);
    }
    return out;
  }
  /* one item per day, never the same as yesterday's, so the sheet always has
     news on it; the pick is a pure function of the career's seed and the date */
  function pickFrom(st, d, salt, mult, avoid) {
    var list = picks(d, mult), ids = [], i;
    for (i = 0; i < list.length; i++) if (list[i] !== avoid) ids.push(list[i]);
    if (!ids.length) ids = list.length ? list.slice() : SKUS.map(function (x) { return x.id; });
    var wasList = picks(d - 1, mult);
    var was = wasList.length ? wasList[hash2(st.seed ^ salt, (d - 1) * 131 + 17) % wasList.length] : null;
    var idx = hash2(st.seed ^ salt, d * 131 + 17) % ids.length;
    if (was && ids[idx] === was && ids.length > 1) idx = (idx + 1) % ids.length;
    return ids[idx];
  }
  function sheetFor(st, day) {
    var d = day == null ? st.day : day;
    if (d < 0) d = 0;
    var hot = pickFrom(st, d, 0x5bf03635, HOT_MULT, null);
    var cheap = pickFrom(st, d, 0x2545f491, CHEAP_MULT, hot);
    return { day: d, hot: hot, cheap: cheap };
  }
  /* what one unit costs on a given day, before the bulk discount */
  function wholesaleOn(st, sku, day) {
    if (day == null) day = st.day;
    var w = waveOf(sku, Math.floor(day / 7));
    var sheet = sheetFor(st, day), mult;
    if (sku.id === sheet.hot) mult = HOT_MULT;
    else if (sku.id === sheet.cheap) mult = CHEAP_MULT;
    else mult = 1 + ((hash2(st.seed ^ 0x68e31da4, day * 53 + sku.pop * 7) / 4294967296) - 0.5) * DRIFT;
    var p = pound(sku.cost * (1 + w) * mult);
    /* the wholesaler can squeeze you, but never past the price next door:
       an item that cannot make a pound is a trap, not a lesson */
    return Math.max(100, Math.min(p, sku.comp - 100));
  }
  function wholesalePrice(st, sku) { return wholesaleOn(st, sku, st.day); }

  /* what one unit of this item costs today, including the bulk discount */
  function unitCost(st, sku, qty) {
    var u = wholesalePrice(st, sku);
    if (qty >= 50) u = pound(u * 0.92);
    return Math.max(100, u);
  }

  function orderTotal(st, items) {
    var total = 0, id, q;
    for (id in items) {
      if (!items[id] || items[id] <= 0) continue;
      total += unitCost(st, skuById(id), items[id]) * items[id];
    }
    return total;
  }

  function coldCarried(st) {
    var n = 0, i;
    for (i = 0; i < st.carried.length; i++) if (skuById(st.carried[i]).cold) n++;
    return n;
  }

  /* Buy stock. New items only fit if there is a free shelf slot (and a cold
     one if the item needs the fridge). Returns what was refused and why. */
  function order(st, items) {
    var C = caps(st), slots = st.carried.length, cold = coldCarried(st);
    var ok = {}, refused = [], id, sku, qty;
    for (id in items) {
      qty = items[id] | 0;
      if (qty <= 0) continue;
      sku = skuById(id);
      if (!sku) continue;
      if (st.stock[id] + qty > C.hold) {
        qty = Math.max(0, C.hold - st.stock[id]);
        refused.push({ id: id, why: "hold" });
        if (!qty) continue;
      }
      if (st.carried.indexOf(id) < 0) {
        if (slots >= C.slots) { refused.push({ id: id, why: "slots" }); continue; }
        if (sku.cold && cold >= C.cold) { refused.push({ id: id, why: "cold" }); continue; }
        slots++; if (sku.cold) cold++;
      }
      ok[id] = qty;
    }
    var total = orderTotal(st, ok);
    if (total > st.cash) return { ok: false, why: "cash", total: total, refused: refused };
    if (!Object.keys(ok).length) return { ok: false, why: "empty", total: 0, refused: refused };
    spend(st, total, "stock");
    for (id in ok) {
      sku = skuById(id);
      st.stock[id] += ok[id];
      st.batches[id].push({ q: ok[id], e: st.day + sku.life, c: unitCost(st, sku, ok[id]) });
      if (st.carried.indexOf(id) < 0) st.carried.push(id);
    }
    return { ok: true, total: total, refused: refused };
  }

  /* take an item off the shelf: only when nothing of it is left */
  function dropFromShelf(st, id) {
    if (st.stock[id] > 0) return false;
    var i = st.carried.indexOf(id);
    if (i < 0) return false;
    st.carried.splice(i, 1);
    st.prices[id] = skuById(id).comp;
    return true;
  }

  function setPrice(st, id, piasters) {
    piasters = pound(piasters);
    if (!isFinite(piasters)) return false;
    if (piasters < 100) piasters = 100;
    if (piasters > 30000) piasters = 30000;
    st.prices[id] = piasters;
    return true;
  }

  function canBorrow(st) {
    var empty = true;
    for (var i = 0; i < SKUS.length; i++) if (st.stock[SKUS[i].id] > 0) empty = false;
    return empty && st.cash < 400 * P && !st.flags.borrowed && !st.bankrupt;
  }
  function borrow(st) {
    if (!canBorrow(st)) return { ok: false };
    earn(st, 1500 * P, "borrow");
    st.debt += 1800 * P;
    st.flags.borrowed = true;
    st.log.push({ d: st.day, k: "borrow", v: 1500 * P });
    return { ok: true };
  }

  function buyUpgrade(st, key) {
    var u = UPGRADES[key];
    if (!u) return { ok: false, why: "none" };
    if (st.upgrades[key]) return { ok: false, why: "have" };
    if (st.cash < u.cost) return { ok: false, why: "cash" };
    spend(st, u.cost, "upgrade:" + key);
    st.upgrades[key] = true;
    st.log.push({ d: st.day, k: "upgrade", v: key });
    return { ok: true };
  }

  /* -------------------------------------------------------------- the event */
  function eventFor(st) {
    if ((st.day + 1) % 7 !== 0) return null;
    return EVENTS[hash2(st.seed, Math.floor(st.day / 7) + 11) % EVENTS.length];
  }

  function applyEvent(st, ev, choice) {
    if (!ev) return null;
    var out = { id: ev.id, yes: choice === "yes", text: "" };
    if (ev.kind === "order") {
      if (choice !== "yes") { out.text = "اعتذرت"; return out; }
      var sku = skuById(ev.sku), unit = Math.max(100, pound(sku.comp * (1 - ev.off)));
      var qty = Math.min(ev.qty, st.stock[ev.sku]);
      if (qty <= 0) { out.text = "مفيش بضاعة"; st.rep = Math.max(0, st.rep - 2); return out; }
      earn(st, unit * qty, "order");
      st.stock[ev.sku] -= qty;
      consume(st, ev.sku, qty);
      st.rep = Math.min(100, st.rep + 2);
      out.text = "اتباع " + qty + " بـ " + (unit * qty / P).toFixed(0) + " جنيه";
      out.qty = qty; out.value = unit * qty;
      return out;
    }
    if (ev.kind === "power") {
      if (choice === "yes") { spend(st, ev.cost, "event:power"); out.text = "الكهربا رجعت والبضاعة سليمة"; return out; }
      var lost = 0, i, id;
      for (i = 0; i < SKUS.length; i++) {
        id = SKUS[i].id;
        if (!SKUS[i].cold || st.stock[id] <= 0) continue;
        var take = Math.floor(st.stock[id] * ev.loss);
        st.stock[id] -= take; consume(st, id, take); lost += take;
      }
      out.text = "ضاع " + lost + " حاجة باردة";
      out.lost = lost;
      return out;
    }
    if (ev.kind === "theft") {
      if (choice === "yes") { spend(st, ev.cost, "event:theft"); st.flags.camera = true; out.text = "ركّبت كاميرا"; return out; }
      var take2 = pound(st.cash * ev.loss);
      spend(st, take2, "event:theft");
      out.text = "اتسرق " + Math.round(take2 / P) + " جنيه";
      return out;
    }
    if (ev.kind === "road") {
      st.flags.roadUntil = st.day + ev.days;
      out.text = "الشارع مقفول " + ev.days + " أيام";
      return out;
    }
    if (ev.kind === "pricewar") {
      if (choice === "yes") {
        st.flags.warSku = ev.sku; st.flags.warUntil = st.day + ev.days; st.flags.warDrop = ev.drop;
        out.text = "نزّلت السعر " + ev.days + " أيام";
      } else {
        st.flags.warSku = ev.sku; st.flags.warUntil = st.day + ev.days; st.flags.warDrop = ev.drop * 0.5;
        out.text = "سعرك زي ما هو";
      }
      return out;
    }
    if (ev.kind === "heat") {
      st.flags.heatUntil = st.day + ev.days;
      out.text = "الجو مولّع " + ev.days + " أيام";
      return out;
    }
    if (ev.kind === "rush") {
      st.flags.rushUntil = st.day + (ev.days || 1);
      st.flags.rushBoost = ev.boost || 0.4;
      out.text = "الشارع هيزحم النهاردة";
      return out;
    }
    if (ev.kind === "dead") {
      st.flags.deadUntil = st.day + (ev.days || 3);
      st.flags.deadDrop = ev.drop || 0.35;
      out.text = "أسبوع ميّت " + (ev.days || 3) + " أيام";
      return out;
    }
    if (ev.kind === "inspect") {
      if (choice === "yes") { spend(st, ev.cost, "event:inspect"); out.text = "دفعت " + Math.round(ev.cost / P) + " جنيه وخلصت"; return out; }
      var gone = 0, k, sid;
      for (k = 0; k < SKUS.length; k++) {
        sid = SKUS[k].id;
        if (st.stock[sid] <= 0) continue;
        var t2 = Math.floor(st.stock[sid] * ev.loss);
        if (t2 <= 0) continue;
        st.stock[sid] -= t2; consume(st, sid, t2); gone += t2;
      }
      st.rep = Math.max(0, st.rep - 3);
      out.text = "رموا " + gone + " حاجة";
      return out;
    }
    return out;
  }

  /* remove n units of an item, oldest batch first; returns what they cost */
  function consume(st, id, n) {
    var left = n, cost = 0, base = skuById(id).cost;
    while (left > 0 && st.batches[id].length) {
      var b = st.batches[id][0];
      var take = Math.min(b.q, left);
      cost += take * (b.c == null ? base : b.c);
      b.q -= take; left -= take;
      if (b.q <= 0) st.batches[id].shift();
    }
    return cost;
  }

  /* ------------------------------------------------------------- one day */
  var PHASE_W = {
    morning: { morning: 1.6, midday: 0.75, evening: 0.5, all: 1 },
    midday:  { morning: 0.7, midday: 1.5, evening: 0.85, all: 1 },
    evening: { morning: 0.5, midday: 0.85, evening: 1.6, all: 1 }
  };
  function phaseAt(t) { return t < 0.35 ? "morning" : (t < 0.7 ? "midday" : "evening"); }
  function tolerance(st) { return 1 + 0.004 * (st.rep - 50); }

  /* which of the five names the shop wears today */
  function repTier(st) {
    var t = REP_TIERS[0];
    for (var i = 0; i < REP_TIERS.length; i++) if (st.rep >= REP_TIERS[i].min) t = REP_TIERS[i];
    return t;
  }
  function partnerCarried(st, id) {
    var pairs = D.PAIRS || [];
    for (var i = 0; i < pairs.length; i++) {
      var a = pairs[i][0], b = pairs[i][1];
      if (a === id && st.carried.indexOf(b) >= 0) return true;
      if (b === id && st.carried.indexOf(a) >= 0) return true;
    }
    return false;
  }

  function seasonFactor(sku, month) {
    if (!sku.season) return 1;
    var summer = month >= 5 && month <= 8, winter = month === 11 || month === 0 || month === 1;
    if (sku.season === "summer") return summer ? 1.45 : (winter ? 0.55 : 1);
    return winter ? 1.35 : (summer ? 0.7 : 1);
  }

  /* the chance a customer still buys at this price, given how well the
     street knows the item's price */
  function buyChance(ratio, elast) {
    if (ratio <= 0.95) return 1;
    var k = 1.176 * elast / 1.5;
    var need = Math.min(1, (ratio - 0.95) / 0.75);
    return 1 - Math.pow(need, 1 / k);
  }

  function competitorPrice(st, sku) {
    var price = sku.comp;
    var hood = hoodOf(st);
    if (st.flags.warSku === sku.id && st.day < (st.flags.warUntil || 0)) {
      price = price * (1 - (st.flags.warDrop || 0));
    }
    /* the shop next door has its own memory: undercut it and it comes back,
       sit above it and it keeps shaving until you are level again */
    var rival = (st.rival && st.rival[sku.id]) || 1;
    return Math.max(100, pound(price * hood.priceTol * rival));
  }

  function playDay(st, opts) {
    opts = opts || {};
    if (st.done || st.bankrupt) return null;   // the year is over; nothing moves
    var tier = tierOf(st), C = caps(st), hood = hoodOf(st);
    var month = Math.floor(st.day / 30) % 12;

    var ev = st.event || eventFor(st);
    var evOut = null;
    if (ev) { evOut = applyEvent(st, ev, opts.eventChoice || "no"); st.event = null; }

    var hot = rngNext(st) < 0.45;

    var roadDrop = (st.day < (st.flags.roadUntil || 0)) ? 0.3 : 0;
    if (st.day < (st.flags.deadUntil || 0)) roadDrop = Math.max(roadDrop, st.flags.deadDrop || 0.35);
    var rush = (st.day < (st.flags.rushUntil || 0)) ? (st.flags.rushBoost || 0.4) : 0;

    /* The reputation never moves the crowd. It is the shop's record, what the
       street says about it, and the things it unlocks - never a multiplier on
       how many people walk past, so the levels can climb to «أسطورة الشارع»
       without inflating the economy. */
    var repF = 0.886;
    var wd = [0.9, 0.95, 1.0, 1.0, 1.05, 1.15, 1.1][st.day % 7];
    var footfall = Math.round(tier.footfall * hood.footMul * C.footMul * repF * wd * (hot ? 1.08 : 0.94) * (1 - roadDrop) * (1 + rush));
    var cap = C.cap;
    var served = Math.min(footfall, cap);
    var queuedOut = footfall - served;

    var want = [], impulse = [], i, id, s;
    for (i = 0; i < SKUS.length; i++) {
      s = SKUS[i];
      var w = s.pop * seasonFactor(s, month) * (hot && s.cold ? 1.3 : 1) * (s.staple ? 1 + hood.stapleShift : 1 - hood.stapleShift);
      if (partnerCarried(st, s.id)) w *= 1.10;
      want.push({ s: s, w: w, pw: w });
      if (st.carried.indexOf(s.id) >= 0) impulse.push({ s: s, w: w, pw: w });
    }

    var revenue = 0, cogs = 0, unitsSold = 0, walkouts = 0, stapleWalk = 0, impulseWalk = 0, missed = 0, notCarried = 0;
    var sold = {}, missedBy = {}, askedBy = {}, events = [], soldOut = {}, soldOutAt = [];
    var byType = {}, byTypeWalk = {}, byTypeMiss = {};

    function pickType() {
      var sum = 0, j;
      for (j = 0; j < CUSTOMERS.length; j++) sum += CUSTOMERS[j].pop;
      var x = rngNext(st) * sum;
      for (j = 0; j < CUSTOMERS.length; j++) { x -= CUSTOMERS[j].pop; if (x <= 0) return CUSTOMERS[j]; }
      return CUSTOMERS[CUSTOMERS.length - 1];
    }

    function pick(list, phase, type) {
      if (!list.length) return null;
      var sum = 0, j;
      for (j = 0; j < list.length; j++) {
        var boost = (type && type.fav.indexOf(list[j].s.id) >= 0) ? 1.45 : 1;
        list[j].pw = list[j].w * PHASE_W[phase][list[j].s.peak] * boost; sum += list[j].pw;
      }
      if (sum <= 0) return null;
      var x = rngNext(st) * sum;
      for (j = 0; j < list.length; j++) { x -= list[j].pw; if (x <= 0) return list[j].s; }
      return list[list.length - 1].s;
    }

    for (var c = 0; c < served; c++) {
      var t = served > 1 ? c / (served - 1) : 0;
      var phase = phaseAt(t);
      var type = pickType();
      byType[type.id] = (byType[type.id] || 0) + 1;
      var first = pick(want, phase, type);
      var who = PEOPLE[Math.floor(rngNext(st) * PEOPLE.length)];
      var missOnce = false, walkOnce = false;
      var basket = [first];
      if (rngNext(st) < type.basket) basket.push(pick(impulse, phase, type));
      if (rngNext(st) < type.basket * 0.4) basket.push(pick(impulse, phase, type));
      if (first && st.carried.indexOf(first.id) < 0) {
        notCarried++; askedBy[first.id] = (askedBy[first.id] || 0) + 1;
        byTypeMiss[type.id] = (byTypeMiss[type.id] || 0) + 1;
        events.push({ t: t, k: "ask", sku: first.id, who: who, ty: type.id });
        continue;
      }
      for (var b = 0; b < basket.length; b++) {
        var it = basket[b];
        if (!it) continue;
        if (st.carried.indexOf(it.id) < 0) { notCarried++; if (b === 0) events.push({ t: t, k: "ask", sku: it.id, who: who }); continue; }
        if (st.stock[it.id] <= 0) {
          missedBy[it.id] = (missedBy[it.id] || 0) + 1;
          if (!missOnce) { missed++; missOnce = true; byTypeMiss[type.id] = (byTypeMiss[type.id] || 0) + 1; }   /* people, not basket lines */
          if (b === 0) events.push({ t: t, k: "miss", sku: it.id, who: who, ty: type.id });
          continue;
        }
        var comp = competitorPrice(st, it);
        var ratio = st.prices[it.id] / (comp * tolerance(st) * type.tol);
        if (rngNext(st) > buyChance(ratio, it.elast)) {
          if (!walkOnce) { walkouts++; walkOnce = true; byTypeWalk[type.id] = (byTypeWalk[type.id] || 0) + 1; }
          if (it.staple) stapleWalk++; else impulseWalk++;
          if (b === 0) events.push({ t: t, k: "walk", sku: it.id, who: who, ty: type.id });
          continue;
        }
        st.stock[it.id]--;
        cogs += consume(st, it.id, 1);
        if (st.stock[it.id] === 0 && !soldOut[it.id]) { soldOut[it.id] = true; soldOutAt.push({ id: it.id, t: t }); }
        unitsSold++; sold[it.id] = (sold[it.id] || 0) + 1;
        revenue += st.prices[it.id];
        events.push({ t: t, k: "sale", sku: it.id, p: st.prices[it.id], who: who, ty: type.id });
      }
    }
    earn(st, revenue, "sales");

    /* what the shop next door does about your prices */
    var rivalMoves = [];
    if (!st.rival) st.rival = {};
    for (var rc = 0; rc < st.carried.length; rc++) {
      var rsid = st.carried[rc];
      var rsku = skuById(rsid);
      var rbase = competitorPrice(st, rsku);
      var rmine = st.prices[rsid] || 0;
      var rmult = st.rival[rsid] || 1;
      if (rmine > rbase * 1.10 && rmult > 0.94) {
        st.rival[rsid] = Math.round((rmult - 0.01) * 1000) / 1000;
        rivalMoves.push({ id: rsid, dir: "down", price: competitorPrice(st, rsku) });
      } else if (rmine <= rbase * 1.02 && rmult < 1) {
        var next = Math.min(1, Math.round((rmult + 0.015) * 1000) / 1000);
        if (next >= 1) { delete st.rival[rsid]; rivalMoves.push({ id: rsid, dir: "up", price: competitorPrice(st, rsku) }); }
        else st.rival[rsid] = next;
      }
    }

    var spoiled = 0, spoilValue = 0;
    for (i = 0; i < SKUS.length; i++) {
      id = SKUS[i].id;
      var keep = [];
      for (var bi = 0; bi < st.batches[id].length; bi++) {
        var batch = st.batches[id][bi];
        if (batch.e <= st.day) {
          spoiled += batch.q;
          spoilValue += batch.q * (batch.c == null ? SKUS[i].cost : batch.c);
          st.stock[id] -= batch.q;
        } else keep.push(batch);
      }
      st.batches[id] = keep;
    }

    var target = Math.max(0, Math.min(100, 100 * unitsSold / Math.max(1, unitsSold + 4 * stapleWalk + 1.5 * impulseWalk + 3 * missed + 4 * queuedOut)));
    st.rep = Math.max(0, Math.min(100, st.rep + (target - st.rep) * 0.07));
    spend(st, tier.elec, "elec");

    var row = {
      day: st.day, footfall: footfall, served: served, revenue: revenue, cogs: cogs,
      walkouts: walkouts, stapleWalk: stapleWalk, missed: missed, missedBy: missedBy,
      notCarried: notCarried, askedBy: askedBy, spoiled: spoiled, spoilValue: spoilValue, rep: st.rep, soldOut: soldOutAt,
      cash: st.cash, hot: hot, queuedOut: queuedOut, unitsSold: unitsSold, sold: sold,
      event: evOut, rivalMoves: rivalMoves, byType: byType, byTypeWalk: byTypeWalk, byTypeMiss: byTypeMiss,
      remarks: events.filter(function (e) { return e.who && e.k !== "sale"; }).slice(0, 8)
    };
    st.days.push(row);
    st.day++;

    var bills = null;
    if (st.day % 30 === 0) bills = endMonth(st);

    var out = { row: row, events: events, bills: bills, event: evOut };
    if (st.bankrupt) { out.bankrupt = true; st.done = true; }
    return out;
  }

  function endMonth(st) {
    var tier = tierOf(st), C = caps(st);
    var bills = { rent: tier.rent, elec: 0, wages: C.wage, loan: 0, total: 0 };
    spend(st, tier.rent, "rent");
    if (C.wage) spend(st, C.wage, "wages");
    if (st.debt) { spend(st, st.debt, "loan"); bills.loan = st.debt; st.debt = 0; }
    bills.total = bills.rent + bills.wages + bills.loan;
    bills.cashAfter = st.cash;
    if (st.cash < 0) {
      if (!st.flags.loaned && st.rep > 25) {
        var loan = 4000 * P;
        earn(st, loan, "loan-in");
        st.debt = Math.round(loan * 1.1);
        st.flags.loaned = true;
        bills.tookLoan = loan;
        bills.cashAfter = st.cash;
        st.log.push({ d: st.day, k: "loan", v: loan });
      } else {
        st.bankrupt = true;
      }
    }
    st.log.push({ d: st.day, k: "bills", v: bills.total });
    return bills;
  }

  /* --------------------------------------------------------------- grading */
  /* a bigger shop has a bigger bar: the grade is measured against what that
     shop could reasonably make, not against the kiosk's numbers */
  var GRADE = { 1: { a: 35000, b: 22000, c: 10000 }, 2: { a: 85000, b: 55000, c: 25000 }, 3: { a: 150000, b: 100000, c: 50000 } };
  function grade(st) {
    var cash = st.cash / P, rep = st.rep, tier = st.tier;
    var score = st.bankrupt ? 0 : Math.max(0, cash + rep * 100);
    var t = GRADE[tier] || GRADE[1];
    var letter = "د";
    if (st.bankrupt) letter = "ف";
    else if (score >= t.a) letter = "أ";
    else if (score >= t.b) letter = "ب";
    else if (score >= t.c) letter = "ج";
    return { letter: letter, score: Math.round(score), cash: Math.round(cash), rep: Math.round(rep), tier: tier };
  }

  /* --------------------------------------------------------------- the tab */
  function monthProfit(st, monthIndex) {
    var days = st.days.slice(monthIndex * 30, monthIndex * 30 + 30), i;
    if (!days.length) return 0;
    var net = 0;
    for (i = 0; i < days.length; i++) net += days[i].revenue - days[i].cogs;
    return net;
  }

  /* ---------------------------------------------------------- save / load */
  function save(st) {
    var copy = {};
    for (var k in st) copy[k] = st[k];
    copy.days = st.days.slice(-90);
    copy.ledger = st.ledger.slice(-400);
    return JSON.stringify(copy);
  }
  function load(text) {
    var st = JSON.parse(text);
    if (!st || st.v !== SAVE_VERSION) return null;
    return st;
  }

  /* ----------------------------------------------------------- invariants */
  function invariants(st) {
    var errs = [], sum = 0, i, id, s;
    for (i = 0; i < st.ledger.length; i++) sum += st.ledger[i].a;
    if (sum !== st.cash) errs.push("ledger " + sum + " != cash " + st.cash);
    for (i = 0; i < SKUS.length; i++) {
      s = SKUS[i]; id = s.id;
      if (!Number.isInteger(st.stock[id]) || st.stock[id] < 0) errs.push("stock " + id + "=" + st.stock[id]);
      var bs = 0;
      for (var j = 0; j < st.batches[id].length; j++) {
        bs += st.batches[id][j].q;
        if (st.batches[id][j].q <= 0) errs.push("empty batch " + id);
      }
      if (bs !== st.stock[id]) errs.push("batches " + id + " " + bs + " != " + st.stock[id]);
      if (!Number.isInteger(st.prices[id]) || st.prices[id] < 0) errs.push("price " + id + "=" + st.prices[id]);
    }
    if (!Number.isFinite(st.cash)) errs.push("cash not finite");
    if (st.rep < 0 || st.rep > 100) errs.push("rep " + st.rep);
    if (st.carried.length > caps(st).slots) errs.push("carried over slots");
    if (coldCarried(st) > caps(st).cold) errs.push("cold over fridge");
    return errs;
  }

  root.KOSHK_SIM = {
    P: P, SKUS: SKUS, TIERS: TIERS, UPGRADES: UPGRADES, HOODS: HOODS, EVENTS: EVENTS, GRADE: GRADE, PEOPLE: PEOPLE,
    newCareer: newCareer, caps: caps, order: order, orderTotal: orderTotal, unitCost: unitCost,
    wholesalePrice: wholesalePrice, setPrice: setPrice, buyUpgrade: buyUpgrade, dropFromShelf: dropFromShelf,
    playDay: playDay, eventFor: eventFor, competitorPrice: competitorPrice, buyChance: buyChance,
    sheetFor: sheetFor, wholesaleOn: wholesaleOn,
    grade: grade, save: save, load: load, invariants: invariants, monthProfit: monthProfit,
    tolerance: tolerance, canBorrow: canBorrow, borrow: borrow, customers: CUSTOMERS, repTier: repTier,
    skuById: skuById, hoodOf: hoodOf, tierOf: tierOf, coldCarried: coldCarried, seasonFactor: seasonFactor
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
