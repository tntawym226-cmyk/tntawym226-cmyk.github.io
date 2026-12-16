/* محافظة (MAHAFZA) — city engine.
   Pure simulation: no DOM, no timers, no globals beyond the export. The same
   file plays the game in the browser and runs the mission tests in node, so a
   level that the tests call winnable is winnable in the game itself. */
(function (root) {
  'use strict';

  var DEF = {}, ORDER = [];

  function configure(buildings) {
    DEF = {}; ORDER = [];
    for (var i = 0; i < buildings.length; i++) {
      DEF[buildings[i].id] = buildings[i];
      ORDER.push(buildings[i].id);
    }
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function clone(st) {
    var s = {}, k;
    for (k in st) s[k] = st[k];
    s.cells = st.cells.slice();
    s.terrain = st.terrain.slice();
    s.built = {};
    for (k in st.built) s.built[k] = st.built[k];
    s.effects = st.effects.map(function (e) {
      return { until: e.until, kind: e.kind, factor: e.factor, add: e.add };
    });
    s.history = st.history.slice();
    return s;
  }

  /* ---------------------------------------------------------------- state */

  /* The state runs the grid in: a road stub off the gate with one power plant
     and one water station on it. Without that the first month is a hole no
     budget climbs out of, and every mission would open the same way. */
  function startLayout(n, gate) {
    var row = (gate / n) | 0, col = gate % n;
    var roads = [gate], starters = [];
    if (col > 0) roads.push(gate - 1);
    if (col < n - 1) roads.push(gate + 1);
    if (row > 0) {
      starters.push({ i: (row - 1) * n + Math.max(0, col - 1), id: 'power' });
      starters.push({ i: (row - 1) * n + Math.min(n - 1, col + 1), id: 'water' });
    }
    return { roads: roads, starters: starters };
  }

  function newState(m) {
    var n = m.n, N = n * n, i;
    var cells = new Array(N), terrain = new Array(N);
    for (i = 0; i < N; i++) { cells[i] = null; terrain[i] = null; }
    (m.terrain || []).forEach(function (t) { terrain[t.i] = t.k; });
    (m.roads || []).forEach(function (i) { cells[i] = 'road'; });
    cells[m.gate] = 'road';
    (m.starters || []).forEach(function (b) { if (!cells[b.i]) cells[b.i] = b.id; });
    return {
      mission: m, n: n, cells: cells, terrain: terrain, gate: m.gate,
      cash: m.cash, month: 1, pop: 0, happiness: 55,
      built: {}, spent: 0, hold: 0, deficit: 0,
      over: null, reason: '', wonAt: 0,
      effects: [], history: [], lastMonth: null, notes: []
    };
  }

  function isUnlocked(st, id) {
    var u = st.mission.unlocked;
    if (!u || u === 'all') return true;
    return u.indexOf(id) >= 0;
  }

  /* -------------------------------------------------------------- derived */

  function compute(st) {
    var n = st.n, N = n * n, cells = st.cells, i, d;
    var connRoad = new Uint8Array(N);
    var q = [st.gate], head = 0;
    connRoad[st.gate] = 1;
    while (head < q.length) {
      var c = q[head++], r = (c / n) | 0, cc = c % n;
      if (r > 0 && cells[c - n] === 'road' && !connRoad[c - n]) { connRoad[c - n] = 1; q.push(c - n); }
      if (r < n - 1 && cells[c + n] === 'road' && !connRoad[c + n]) { connRoad[c + n] = 1; q.push(c + n); }
      if (cc > 0 && cells[c - 1] === 'road' && !connRoad[c - 1]) { connRoad[c - 1] = 1; q.push(c - 1); }
      if (cc < n - 1 && cells[c + 1] === 'road' && !connRoad[c + 1]) { connRoad[c + 1] = 1; q.push(c + 1); }
    }

    /* A road serves its own block: everything within two cells of it. One road
       per block, not one road per building, so a full board never walls the
       city in and the player always has somewhere to grow. */
    var reach = new Uint8Array(N);
    for (i = 0; i < N; i++) {
      if (!connRoad[i]) continue;
      var rr0 = (i / n) | 0, cc0 = i % n;
      for (var y = Math.max(0, rr0 - 2); y <= Math.min(n - 1, rr0 + 2); y++) {
        for (var x = Math.max(0, cc0 - 2); x <= Math.min(n - 1, cc0 + 2); x++) reach[y * n + x] = 1;
      }
    }
    var served = new Uint8Array(N);
    var healthMask = new Uint8Array(N), schoolMask = new Uint8Array(N), parkMask = new Uint8Array(N);
    var res = [], clinics = [], schools = [], parks = [];
    var out = {
      connRoad: connRoad, reach: reach, served: served, healthMask: healthMask,
      schoolMask: schoolMask, parkMask: parkMask,
      housing: 0, jobs: 0, powerDem: 0, powerProd: 0, waterDem: 0, waterProd: 0,
      pollution: 0, upkeep: 0, unserved: [], pop: st.pop
    };

    for (i = 0; i < N; i++) {
      var id = cells[i];
      if (!id) continue;
      d = DEF[id];
      if (!d) continue;
      out.upkeep += d.upkeep || 0;
      if (id === 'road') { served[i] = connRoad[i]; continue; }
      if (!reach[i]) { out.unserved.push(i); continue; }
      served[i] = 1;
      out.powerProd += Math.max(0, -(d.power || 0));
      out.powerDem += Math.max(0, d.power || 0);
      out.waterProd += Math.max(0, -(d.water || 0));
      out.waterDem += Math.max(0, d.water || 0);
      out.housing += d.houses || 0;
      out.jobs += d.jobs || 0;
      out.pollution += d.pollution || 0;
      if (d.houses) res.push(i);
      if (d.healthR) clinics.push([i, d.healthR]);
      if (d.schoolR) schools.push([i, d.schoolR]);
      if (d.parkR) parks.push([i, d.parkR]);
    }

    var pm = 1, wm = 1, hm = 0;
    for (i = 0; i < st.effects.length; i++) {
      var e = st.effects[i];
      if (e.kind === 'power') pm *= e.factor;
      else if (e.kind === 'water') wm *= e.factor;
      else if (e.kind === 'happy') hm += e.add;
    }
    out.powerProd = out.powerProd * pm;
    out.waterProd = out.waterProd * wm;
    out.powerRatio = out.powerDem > 0 ? Math.min(1, out.powerProd / out.powerDem) : 1;
    out.waterRatio = out.waterDem > 0 ? Math.min(1, out.waterProd / out.waterDem) : 1;
    var supply = Math.min(out.powerRatio, out.waterRatio);
    out.effHousing = Math.round(out.housing * supply);
    out.supply = supply;

    function mark(mask, list) {
      for (var a = 0; a < list.length; a++) {
        var idx = list[a][0], rad = list[a][1];
        var rr = (idx / n) | 0, ccx = idx % n;
        for (var y = Math.max(0, rr - rad); y <= Math.min(n - 1, rr + rad); y++) {
          for (var x = Math.max(0, ccx - rad); x <= Math.min(n - 1, ccx + rad); x++) mask[y * n + x] = 1;
        }
      }
    }
    mark(healthMask, clinics);
    mark(schoolMask, schools);
    mark(parkMask, parks);

    var hc = 0, sc = 0, pc = 0;
    for (i = 0; i < res.length; i++) {
      var h = DEF[cells[res[i]]].houses;
      if (healthMask[res[i]]) hc += h;
      if (schoolMask[res[i]]) sc += h;
      if (parkMask[res[i]]) pc += h;
    }
    /* No homes means nothing is covered yet, not everything: an empty plot
       starts near the middle of the happiness scale instead of at 100. */
    out.healthCov = out.housing ? hc / out.housing : 0;
    out.schoolCov = out.housing ? sc / out.housing : 0;
    out.parkCov = out.housing ? pc / out.housing : 0;
    out.employment = out.jobs / Math.max(1, st.pop * 0.4);

    var hap = 25 + out.healthCov * 15 + out.schoolCov * 15 + out.parkCov * 6 +
              out.powerRatio * 14 + out.waterRatio * 14 +
              Math.min(1, out.employment) * 11 -
              Math.min(20, out.pollution * 2.5) + hm;
    out.happiness = clamp(hap, 0, 100);

    var m = st.mission;
    out.income = Math.round(st.pop * (m.tax || 4.5) + out.jobs * 4);
    out.expenses = out.upkeep;
    out.net = out.income - out.expenses;
    return out;
  }

  /* --------------------------------------------------------------- goals */

  var GOAL_KEYS = {
    pop: { ar: 'سكان', en: 'Population' },
    minPop: { ar: 'سكان', en: 'Population' },
    happy: { ar: 'رضا', en: 'Happiness' },
    health: { ar: 'تغطية صحية', en: 'Health cover' },
    school: { ar: 'تغطية تعليمية', en: 'School cover' },
    jobs: { ar: 'وظايف', en: 'Jobs' },
    pollutionMax: { ar: 'تلوث', en: 'Pollution' }
  };

  function goalState(st, cs) {
    var g = st.mission.goal, items = [], ok = true, pct = 1;
    function add(k, v, t, max) {
      var good = max ? v <= t : v >= t;
      var p = max ? (v <= 0 ? 1 : clamp(t / v, 0, 1)) : (t <= 0 ? 1 : clamp(v / t, 0, 1));
      items.push({ k: k, v: v, t: t, max: !!max, ok: good });
      if (!good) ok = false;
      if (p < pct) pct = p;
    }
    if (g.pop) add('pop', st.pop, g.pop);
    if (g.minPop) add('minPop', st.pop, g.minPop);
    if (g.happy) add('happy', Math.round(cs.happiness), g.happy);
    if (g.health) add('health', Math.round(cs.healthCov * 100), g.health);
    if (g.school) add('school', Math.round(cs.schoolCov * 100), g.school);
    if (g.jobs) add('jobs', cs.jobs, g.jobs);
    if (g.pollutionMax != null) add('pollutionMax', cs.pollution, g.pollutionMax, true);
    return { ok: ok, items: items, pct: ok ? 1 : pct };
  }

  /* --------------------------------------------------------- placement */

  /* A road may be laid over anything but the gate: the street cuts through a
     block that is in its way, and the building is gone. Without that, a city
     that fills every cell next to its roads can never grow again. */
  function canPlace(st, idx, id) {
    var N = st.n * st.n;
    if (idx < 0 || idx >= N) return { ok: false, why: 'cell' };
    if (st.terrain[idx]) return { ok: false, why: 'terrain' };
    if (idx === st.gate) return { ok: false, why: 'gate' };
    if (st.cells[idx] && id !== 'road') return { ok: false, why: 'taken' };
    var d = DEF[id];
    if (!d) return { ok: false, why: 'building' };
    if (!isUnlocked(st, id)) return { ok: false, why: 'locked' };
    if (st.cash < d.cost) return { ok: false, why: 'cash' };
    return { ok: true };
  }

  function place(st, idx, id) {
    var c = canPlace(st, idx, id);
    if (!c.ok) return c;
    var was = st.cells[idx];
    if (was) st.built[was] = Math.max(0, (st.built[was] || 0) - 1);
    st.cells[idx] = id;
    st.cash -= DEF[id].cost;
    st.spent += DEF[id].cost;
    st.built[id] = (st.built[id] || 0) + 1;
    return { ok: true, cost: DEF[id].cost };
  }

  function bulldoze(st, idx) {
    if (!st.cells[idx]) return { ok: false, why: 'empty' };
    var id = st.cells[idx];
    if (idx === st.gate) return { ok: false, why: 'gate' };
    st.cells[idx] = null;
    st.built[id] = Math.max(0, (st.built[id] || 0) - 1);
    return { ok: true, id: id };
  }

  /* ------------------------------------------------------------ advance */

  function advance(st) {
    if (st.over) return null;
    var m = st.mission, cs = compute(st), i;
    var fired = [];
    (m.events || []).forEach(function (ev) {
      if (ev.m !== st.month) return;
      fired.push(ev);
      if (ev.kind === 'pop') st.pop = Math.max(0, st.pop - Math.round(st.pop * (ev.amount || 0)));
      else if (ev.kind === 'cash') st.cash -= (ev.amount || 0);
      else if (ev.kind === 'happy') st.effects.push({ until: st.month + (ev.months || 1), kind: 'happy', add: ev.amount || -8, factor: 1 });
      else if (ev.kind === 'power') st.effects.push({ until: st.month + (ev.months || 1), kind: 'power', factor: ev.factor || 0.6, add: 0 });
      else if (ev.kind === 'water') st.effects.push({ until: st.month + (ev.months || 1), kind: 'water', factor: ev.factor || 0.6, add: 0 });
    });
    if (fired.length) cs = compute(st);

    var income = Math.round(st.pop * (m.tax || 4.5) + cs.jobs * 4);
    var net = income - cs.upkeep;
    st.cash += net;

    var target = cs.effHousing;
    if (st.pop < target) {
      var rate = 0.10 + 0.25 * (cs.happiness / 100);
      st.pop = Math.min(target, st.pop + Math.max(1, Math.round((target - st.pop) * rate)));
    } else if (st.pop > target) {
      st.pop = Math.max(target, st.pop - Math.max(1, Math.round((st.pop - target) * 0.3)));
    }
    if (cs.happiness < 30 && st.pop > 0) st.pop = Math.max(0, st.pop - Math.max(1, Math.round(st.pop * 0.03)));
    st.happiness = Math.round(cs.happiness);
    st.deficit = st.cash < 0 ? st.deficit + 1 : 0;

    var rec = {
      month: st.month, pop: st.pop, cash: Math.round(st.cash), happiness: st.happiness,
      income: income, upkeep: cs.upkeep, net: net,
      housing: cs.effHousing, jobs: cs.jobs,
      health: Math.round(cs.healthCov * 100), school: Math.round(cs.schoolCov * 100),
      pollution: cs.pollution, events: fired.map(function (e) { return e.id; })
    };
    st.history.push(rec);
    st.lastMonth = rec;

    var after = compute(st);
    var gs = goalState(st, after);
    st.hold = gs.ok ? st.hold + 1 : 0;
    if (gs.ok && st.hold >= ((m.goal.hold) || 1)) {
      st.over = 'win'; st.reason = 'goal'; st.wonAt = st.month;
    } else if (st.deficit >= 2) {
      st.over = 'lose'; st.reason = 'bankrupt';
    }
    if (!st.over) {
      st.month++;
      st.effects = st.effects.filter(function (e) { return e.until > st.month; });
      if (st.month > m.months) { st.over = 'lose'; st.reason = 'time'; }
    }
    return { rec: rec, events: fired, cs: after, goal: gs };
  }

  /* ---------------------------------------------------------------- bot */
  /* A mayor that plays the same rules the player does: it spends the budget on
     the building that moves the mission goal most per pound, keeps power and
     water ahead of demand, and extends the road when the frontier runs out.
     The mission tests run this bot, so "winnable" is measured, not claimed. */

  function utility(st, cs, goal) {
    var parts = [];
    /* The bot scores a smoother housing number than the rules use: a block with
       no power yet still counts a little, so the bot buys the plant instead of
       freezing at zero. The rules themselves stay hard-edged. */
    var eff = cs.housing * (0.2 + 0.8 * cs.supply);
    if (goal.pop) parts.push([1.0, Math.min(1, eff / goal.pop)]);
    if (goal.minPop) parts.push([1.0, Math.min(1, eff / goal.minPop)]);
    if (goal.happy) parts.push([1.0, Math.min(1, cs.happiness / goal.happy)]);
    if (goal.health) parts.push([1.0, Math.min(1, cs.healthCov * 100 / goal.health)]);
    if (goal.school) parts.push([1.0, Math.min(1, cs.schoolCov * 100 / goal.school)]);
    if (goal.jobs) parts.push([1.0, Math.min(1, cs.jobs / goal.jobs)]);
    if (goal.pollutionMax != null) parts.push([1.0, 1 - Math.min(1, cs.pollution / (goal.pollutionMax + 1))]);
    var econ = Math.max(12, (goal.pop || goal.minPop || goal.jobs || 20) * 1.4);
    parts.push([0.30, Math.min(1, eff / econ)]);
    /* Capacity is scored against demand plus a small reserve, so the bot buys
       the next plant while the lights are still on instead of after they fail. */
    parts.push([0.10, Math.min(1, cs.powerProd / Math.max(1, cs.powerDem + 6))]);
    parts.push([0.10, Math.min(1, cs.waterProd / Math.max(1, cs.waterDem + 5))]);
    var s = 0, w = 0;
    for (var i = 0; i < parts.length; i++) { s += parts[i][0] * parts[i][1]; w += parts[i][0]; }
    return s / w;
  }

  function frontier(st, cs) {
    var n = st.n, N = n * n, out = [];
    for (var i = 0; i < N; i++) {
      if (st.cells[i] || st.terrain[i]) continue;
      if (cs.reach[i]) out.push(i);
    }
    return out;
  }

  /* Lay a road where it opens the most empty cells that are not served yet. */
  function botRoad(st, cs, allowCut) {
    var d = DEF.road;
    if (st.cash < d.cost) return false;
    var n = st.n, N = n * n, best = -1, bestScore = 0;
    for (var i = 0; i < N; i++) {
      if (i === st.gate || st.terrain[i]) continue;
      var r = (i / n) | 0, c = i % n;
      var linked = (r > 0 && cs.connRoad[i - n]) || (r < n - 1 && cs.connRoad[i + n]) ||
                   (c > 0 && cs.connRoad[i - 1]) || (c < n - 1 && cs.connRoad[i + 1]);
      if (!linked) continue;
      var opens = 0;
      for (var y = Math.max(0, r - 2); y <= Math.min(n - 1, r + 2); y++) {
        for (var x = Math.max(0, c - 2); x <= Math.min(n - 1, c + 2); x++) {
          var k = y * n + x;
          if (!st.cells[k] && !st.terrain[k] && !cs.reach[k]) opens++;
        }
      }
      /* Cutting through a block costs, and cutting a plant costs far more. */
      if (st.cells[i]) {
        if (!allowCut) continue;
        opens -= 2 * (DEF[st.cells[i]].cost / 300);
        /* With money in the bank, clearing a block to open the map is worth it:
           a cell is worth more than the building sitting on it. */
        if (st.cash > 6000) opens += 5;
      }
      if (opens > bestScore) { bestScore = opens; best = i; }
    }
    if (best < 0 || bestScore < 2) return false;
    return place(st, best, 'road').ok;
  }

  function botBuild(st) {
    var guard = 0, m = st.mission;
    while (guard++ < 80) {
      var cs = compute(st);
      if (goalState(st, cs).ok) return;
      var u0 = utility(st, cs, m.goal);
      var cells = frontier(st, cs);
      /* Hold back two months of running costs: the bot should not spend itself
         into a bankrupt month while the city is still filling up. */
      var reserve = Math.max(0, (cs.upkeep - cs.income) * 2) + 40;
      var best = null;
      for (var i = 0; i < ORDER.length; i++) {
        var id = ORDER[i];
        if (id === 'road') continue;
        if (!isUnlocked(st, id)) continue;
        var d = DEF[id];
        for (var j = 0; j < cells.length; j++) {
          if (st.cash - d.cost < reserve) continue;
          var st2 = clone(st);
          if (!place(st2, cells[j], id).ok) continue;
          var cs2 = compute(st2);
          var gain = utility(st2, cs2, m.goal) - u0;
          if (!(gain > 0)) continue;
          var sc = gain / d.cost;
          if (!best || sc > best.sc) best = { idx: cells[j], id: id, sc: sc };
        }
      }
      if (best) { if (!place(st, best.idx, best.id).ok) return; continue; }
      if (!botRoad(st, cs, cells.length <= 2)) return;
    }
  }

  function botPlay(mission) {
    var st = newState(mission), guard = 0;
    while (!st.over && guard++ < 300) {
      botBuild(st);
      advance(st);
    }
    return st;
  }

  function idlePlay(mission) {
    var st = newState(mission), guard = 0;
    while (!st.over && guard++ < 300) advance(st);
    return st;
  }

  function summary(st) {
    var cs = compute(st);
    return {
      over: st.over, reason: st.reason, month: st.month, wonAt: st.wonAt,
      pop: st.pop, cash: Math.round(st.cash), happiness: st.happiness,
      housing: cs.housing, effHousing: cs.effHousing, jobs: cs.jobs,
      health: Math.round(cs.healthCov * 100), school: Math.round(cs.schoolCov * 100),
      pollution: cs.pollution, built: st.built, spent: st.spent,
      goal: goalState(st, cs)
    };
  }

  var API = {
    configure: configure, newState: newState, compute: compute, goalState: goalState,
    canPlace: canPlace, place: place, bulldoze: bulldoze, advance: advance,
    utility: utility, frontier: frontier, botPlay: botPlay, idlePlay: idlePlay,
    startLayout: startLayout,
    summary: summary, clone: clone, defs: function () { return DEF; }, order: function () { return ORDER; }
  };

  root.MAHAFZA_SIM = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
