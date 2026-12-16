/* توك توك (TUKTUK) — the engine. No DOM, no timers: the tests play it directly.

   One trip: a neighbourhood of streets, three to five orders on it, a tank of
   fuel and a clock. The driver picks which order to take next; the engine walks
   the shortest way there, burns fuel, adds the minutes (congestion and a
   checkpoint included) and pays the fare minus whatever the delay cost.

   The decisions are the order of the orders and the fuel: a far order can eat
   the profit of the one beside it, and a jam that starts at minute six turns
   the obvious street into the slow one. */
(function (root) {
  'use strict';

  var D = null;

  function configure(data) { D = data; return API; }

  /* ---------- a seeded random, so a mission is the same trip every time ------ */
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- the map ------------------------------------------------------- */
  function buildMap(m) {
    var r = rng(m.seed), rows = m.rows, cols = m.cols, i, j;
    var nodes = [], pool = (D.landmarks || []).slice();
    for (i = 0; i < rows; i++) for (j = 0; j < cols; j++) {
      var name = pool.length ? pool.splice(Math.floor(r() * pool.length), 1)[0] : null;
      nodes.push({ id: i * cols + j, r: i, c: j, name: name });
    }
    var edges = [], adj = {};
    function id(rr, cc) { return rr * cols + cc; }
    function add(a, b, kind) {
      var pool = kind === 'alley' ? D.alleys : D.streets;
      var name = pool[Math.floor(r() * pool.length)];
      var e = { i: edges.length, a: a, b: b, w: 1, kind: kind, name: name };
      edges.push(e);
      (adj[a] = adj[a] || []).push(e);
      (adj[b] = adj[b] || []).push(e);
    }
    for (i = 0; i < rows; i++) for (j = 0; j < cols; j++) {
      if (j + 1 < cols) add(id(i, j), id(i, j + 1), r() < 0.35 ? 'alley' : 'street');
      if (i + 1 < rows) add(id(i, j), id(i + 1, j), r() < 0.35 ? 'alley' : 'street');
    }
    /* holes: a street that is not there, so the map is not a plain grid */
    for (var h = 0; h < (m.holes || 0) && edges.length > 4; h++) {
      var k = Math.floor(r() * edges.length);
      var e = edges[k];
      if (!e || e.dead) continue;
      e.dead = true;
      adj[e.a] = adj[e.a].filter(function (x) { return x !== e; });
      adj[e.b] = adj[e.b].filter(function (x) { return x !== e; });
    }
    return { rows: rows, cols: cols, nodes: nodes, edges: edges, adj: adj, cols_ : cols };
  }

  function nodeOf(map, id) { return map.nodes[id]; }

  /* the extra minutes a street costs at this minute of the trip */
  function jamFactor(edge, clock) {
    if (!edge.jam) return 1;
    return clock >= edge.jam.from ? edge.jam.factor : 1;
  }

  function edgeTime(st, edge) {
    return (edge.w / st.speed) * jamFactor(edge, st.clock);
  }

  function edgeFuel(st, edge) { return edge.w * st.rules.fuelPerBlock; }

  /* Dijkstra by time, from where the tuk-tuk is to a node. Time is judged at
     the minute the trip starts out, which is what the driver can see. */
  function route(st, to) {
    var map = st.map, dist = {}, prev = {}, done = {}, open = [st.pos];
    dist[st.pos] = 0;
    while (open.length) {
      open.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = open.shift();
      if (done[u]) continue;
      done[u] = true;
      if (u === to) break;
      var list = map.adj[u] || [];
      for (var i = 0; i < list.length; i++) {
        var e = list[i], v = e.a === u ? e.b : e.a;
        if (done[v]) continue;
        var nd = dist[u] + edgeTime(st, e);
        if (dist[v] == null || nd < dist[v]) { dist[v] = nd; prev[v] = { u: u, e: e }; open.push(v); }
      }
    }
    if (dist[to] == null) return null;
    var path = [], cur = to;
    while (cur !== st.pos) { var p = prev[cur]; path.unshift(p.e); cur = p.u; }
    var time = 0, fuel = 0, checks = 0, blocks = 0;
    for (var k = 0; k < path.length; k++) {
      time += edgeTime(st, path[k]); fuel += edgeFuel(st, path[k]); blocks += path[k].w;
      if (path[k].check && st.clock + time >= path[k].check.from) checks++;
    }
    return { edges: path, time: time, fuel: fuel, blocks: blocks, checks: checks };
  }

  /* ---------- the trip ------------------------------------------------------ */
  function newState(m) {
    var rules = {}, k;
    for (k in D.rules) rules[k] = D.rules[k];
    for (k in (m.rules || {})) rules[k] = m.rules[k];
    var map = buildMap(m);
    var st = {
      mission: m, map: map, rules: rules,
      pos: m.depot || 0, fuel: m.tank == null ? rules.tank : m.tank,
      box: m.box == null ? rules.box : m.box,
      speed: rules.speed + (m.engine || 0),
      clock: 0, cash: m.cash || 0, earned: 0, spent: 0, fines: 0, lost: 0,
      minutes: m.minutes == null ? rules.minutes : m.minutes,
      stations: m.stations || [],
      orders: (m.orders || []).map(function (o, i) {
        return { id: o.id || ('o' + (i + 1)), node: o.node, size: o.size || 1,
                 fare: o.fare, due: o.due, state: 'open', paid: 0, at: null };
      }),
      done: 0, ontime: 0, late: 0, over: null, why: '', log: []
    };
    /* jams and checkpoints are placed by the generator on real streets */
    (m.jams || []).forEach(function (j) {
      var e = map.edges[j.edge];
      if (e && !e.dead) e.jam = { from: j.from, factor: j.factor };
    });
    (m.checks || []).forEach(function (c) {
      var e = map.edges[c.edge];
      if (e && !e.dead) e.check = { from: c.from };
    });
    return st;
  }

  function clone(st) {
    var c = {};
    for (var k in st) c[k] = st[k];
    c.orders = st.orders.map(function (o) { var x = {}; for (var kk in o) x[kk] = o[kk]; return x; });
    c.log = st.log.slice();
    return c;
  }

  function goalMet(st) {
    var g = st.mission.goal || { all: true };
    if (g.cash != null) return st.cash >= g.cash;
    if (g.orders != null) return st.done >= g.orders;
    if (g.ontime != null) return st.ontime >= g.ontime;
    return st.done === st.orders.length && st.cash > 0;
  }

  function finish(st) {
    if (st.over) return st;
    st.over = goalMet(st) ? 'win' : 'lose';
    st.why = st.over === 'win' ? 'goal' : (st.clock > st.minutes ? 'time' : 'goal');
    return st;
  }

  function openOrders(st) {
    return st.orders.filter(function (o) { return o.state === 'open'; });
  }

  /* Take one order: drive there, pay for the petrol, pay for the delays, collect. */
  function go(st, orderId) {
    if (st.over) return { ok: false, why: 'over' };
    var o = null;
    for (var i = 0; i < st.orders.length; i++) if (st.orders[i].id === orderId) o = st.orders[i];
    if (!o || o.state !== 'open') return { ok: false, why: 'order' };
    if (o.size > st.box) return { ok: false, why: 'box' };
    var r = route(st, o.node);
    if (!r) return { ok: false, why: 'route' };
    if (r.fuel > st.fuel + 1e-9) return { ok: false, why: 'fuel' };
    st.clock += r.time;
    st.fuel = Math.max(0, st.fuel - r.fuel);
    st.pos = o.node;
    if (r.checks) {
      st.clock += st.rules.checkPenalty * r.checks;
      st.fines += st.rules.checkFine * r.checks;
      st.cash -= st.rules.checkFine * r.checks;
    }
    var lateBy = Math.max(0, st.clock - o.due);
    var share = Math.max(st.rules.lateFloor, 1 - st.rules.latePenalty * lateBy);
    var paid = Math.round(o.fare * share);
    o.paid = paid; o.at = Math.round(st.clock * 10) / 10; o.state = 'done'; o.lateBy = Math.round(lateBy * 10) / 10;
    st.cash += paid; st.earned += paid; st.done++;
    if (lateBy <= 0) st.ontime++; else { st.late++; st.lost += Math.round(o.fare - paid); }
    st.log.push({ act: 'go', order: o.id, at: Math.round(st.clock * 10) / 10, paid: paid, late: Math.round(lateBy * 10) / 10 });
    if (openOrders(st).length === 0) finish(st);
    else if (st.clock > st.minutes) finish(st);
    return { ok: true, paid: paid, late: lateBy, clock: st.clock, cash: st.cash };
  }

  /* Drive somewhere without delivering: the pump, and the tests. */
  function drive(st, node) {
    if (st.over) return { ok: false, why: 'over' };
    var r = route(st, node);
    if (!r) return { ok: false, why: 'route' };
    if (r.fuel > st.fuel + 1e-9) return { ok: false, why: 'fuel' };
    st.clock += r.time;
    st.fuel = Math.max(0, st.fuel - r.fuel);
    st.pos = node;
    if (r.checks) {
      st.clock += st.rules.checkPenalty * r.checks;
      st.fines += st.rules.checkFine * r.checks;
      st.cash -= st.rules.checkFine * r.checks;
    }
    st.log.push({ act: 'drive', to: node, at: Math.round(st.clock * 10) / 10 });
    return { ok: true, time: r.time, fuel: r.fuel };
  }

  function canRefuel(st) {
    return st.stations.indexOf(st.pos) >= 0 && st.fuel < st.rules.tank - 1e-9;
  }

  function refuel(st) {
    if (st.over) return { ok: false, why: 'over' };
    if (st.stations.indexOf(st.pos) < 0) return { ok: false, why: 'station' };
    var need = st.rules.tank - st.fuel;
    if (need <= 1e-9) return { ok: false, why: 'full' };
    var cost = Math.round(need * st.rules.fuelPrice);
    if (cost > st.cash) return { ok: false, why: 'cash' };
    st.cash -= cost; st.spent += cost; st.fuel = st.rules.tank;
    st.log.push({ act: 'refuel', at: Math.round(st.clock * 10) / 10, cost: cost });
    return { ok: true, cost: cost };
  }

  function endTrip(st) { return finish(st); }

  /* ---------- the foreman's cousin: a planner the tests and the generator use */
  function simulate(st, seq) {
    var s = clone(st);
    for (var i = 0; i < seq.length; i++) {
      var a = seq[i];
      if (a === 'refuel') { if (!refuel(s).ok) return { ok: false, st: s }; continue; }
      var res = go(s, a);
      if (!res.ok) return { ok: false, st: s, why: res.why };
    }
    finish(s);
    return { ok: true, st: s };
  }

  /* Every order sequence, with a refuel slipped in when the tank cannot make
     the next leg and a pump is reachable. Small trips, so all of them fit. */
  function bestPlan(st) {
    var ids = openOrders(st).map(function (o) { return o.id; });
    var best = null;
    permute(ids, function (seq) {
      var probe = clone(st), out = [];
      for (var i = 0; i < seq.length; i++) {
        var need = route(probe, orderNode(probe, seq[i]));
        if (!need) return;
        if (need.fuel > probe.fuel + 1e-9) {
          var pump = nearestStation(probe);
          if (pump == null) return;
          var toPump = route(probe, pump);
          if (!toPump || toPump.fuel > probe.fuel + 1e-9) return;
          if (!drive(probe, pump).ok || !refuel(probe).ok) return;
          out.push('__toPump');
        }
        if (!go(probe, seq[i]).ok) return;
        out.push(seq[i]);
      }
      var final = clone(probe);
      finish(final);
      if (!best || final.cash > best.score) best = { score: final.cash, seq: out, st: final };
    });
    return best;
  }

  /* What a plan would pay, without touching the trip: the screen shows this
     before the driver sets off. */
  function preview(st, seq) {
    var probe = clone(st), paid = [], why = '';
    for (var i = 0; i < seq.length; i++) {
      var r = go(probe, seq[i]);
      if (!r.ok) { why = r.why; break; }
      paid.push({ id: seq[i], paid: r.paid, at: Math.round(probe.clock * 10) / 10, late: Math.round(r.late * 10) / 10 });
    }
    var done = probe.clone === undefined ? probe : probe;
    var all = done.orders.every(function (o) { return o.state === 'done'; });
    var goal = false;
    if (all || probe.clock > probe.minutes) { finish(probe); goal = probe.over === 'win'; }
    return { ok: !why, why: why, cash: probe.cash, clock: Math.round(probe.clock * 10) / 10,
             fuel: Math.round(probe.fuel * 100) / 100, ontime: probe.ontime, late: probe.late,
             done: probe.done, paid: paid, win: goal };
  }

  /* Every sequence, scored: the generator and the tests use the spread between
     the best order and the worst to prove the order of the orders matters. */
  function allPlans(st) {
    var ids = openOrders(st).map(function (o) { return o.id; });
    var out = [];
    permute(ids, function (seq) {
      var probe = clone(st), plan = [];
      for (var i = 0; i < seq.length; i++) {
        var need = route(probe, orderNode(probe, seq[i]));
        if (!need) return;
        if (need.fuel > probe.fuel + 1e-9) {
          var pump = nearestStation(probe);
          if (pump == null) return;
          var toPump = route(probe, pump);
          if (!toPump || toPump.fuel > probe.fuel + 1e-9) return;
          if (!drive(probe, pump).ok || !refuel(probe).ok) return;
          plan.push('__toPump');
        }
        if (!go(probe, seq[i]).ok) return;
        plan.push(seq[i]);
      }
      var final = clone(probe); finish(final);
      out.push({ seq: plan, cash: final.cash, clock: Math.round(final.clock * 10) / 10,
                 ontime: final.ontime, done: final.done });
    });
    return out;
  }

  /* The order a driver takes when he does not think: whatever is nearest now. */
  function nearestFirst(m) {
    var st = newState(m), guard = 0;
    while (openOrders(st).length && guard++ < 20) {
      var here = st.pos, best = null, bestT = Infinity;
      openOrders(st).forEach(function (o) {
        var r = route(st, o.node);
        if (r && r.fuel <= st.fuel + 1e-9 && r.time < bestT) { bestT = r.time; best = o.id; }
      });
      if (!best) break;
      if (!go(st, best).ok) break;
    }
    return endTrip(st);
  }

  function orderNode(st, id) {
    for (var i = 0; i < st.orders.length; i++) if (st.orders[i].id === id) return st.orders[i].node;
    return null;
  }

  function nearestStation(st) {
    var best = null, bestD = Infinity;
    (st.stations || []).forEach(function (n) {
      var r = route(st, n);
      if (r && r.time < bestD) { bestD = r.time; best = n; }
    });
    return best;
  }

  function permute(arr, fn) {
    var a = arr.slice();
    (function walk(k) {
      if (k === a.length) return fn(a.slice());
      for (var i = k; i < a.length; i++) {
        var t = a[k]; a[k] = a[i]; a[i] = t;
        walk(k + 1);
        t = a[k]; a[k] = a[i]; a[i] = t;
      }
    })(0);
  }

  function botPlay(m) {
    var st = newState(m);
    var plan = bestPlan(st);
    if (!plan) { endTrip(st); return st; }
    var s = st;
    for (var i = 0; i < plan.seq.length; i++) {
      var a = plan.seq[i];
      if (a === '__toPump') { var pump = nearestStation(s); if (pump != null) { drive(s, pump); refuel(s); } continue; }
      go(s, a);
    }
    return endTrip(s);
  }

  function idlePlay(m) { var st = newState(m); return endTrip(st); }

  function summary(st) {
    return { over: st.over, why: st.why, clock: Math.round(st.clock * 10) / 10, cash: st.cash,
             earned: st.earned, done: st.done, ontime: st.ontime, late: st.late,
             fuel: Math.round(st.fuel * 100) / 100, orders: st.orders.length };
  }

  var API = { configure: configure, newState: newState, clone: clone, route: route, go: go, drive: drive,
              refuel: refuel, canRefuel: canRefuel, endTrip: endTrip, goalMet: goalMet,
              openOrders: openOrders, bestPlan: bestPlan, allPlans: allPlans, nearestFirst: nearestFirst, preview: preview, botPlay: botPlay, idlePlay: idlePlay,
              summary: summary, buildMap: buildMap, nodeOf: nodeOf, jamFactor: jamFactor };
  if (typeof module === 'object' && module.exports) module.exports = API;
  else root.TUKTUK_SIM = API;
})(typeof self !== 'undefined' ? self : this);
