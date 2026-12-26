/* محطة (MAHATTA) — the shift engine, headless.
 *
 * The page renders this engine; it does not own it. Every number the shift
 * generator measures comes from here, so a target is a number the planner
 * actually reached on the same rules the player plays.
 *
 *   var SIM = require('./sim.js');
 *   var S = SIM.makeShift(12, seed); SIM.addLine(S, [0,3,4]); SIM.run(S);
 *
 * Nothing in here touches the DOM.
 */
(function (root) {
  'use strict';

  var TYPES = [
    { id: 'souk' }, { id: 'gamaa' }, { id: 'madrasa' },
    { id: 'mostashfa' }, { id: 'ahwa' }, { id: 'tahweel' }
  ];
  var LINES = [
    { id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }
  ];
  var UNLOCK = [0, 0, 0, 12, 30];
  var PER_LINE = 10;
  var TOTAL_SHIFTS = LINES.length * PER_LINE;
  var MAX_STATIONS_PER_LINE = 9;
  var CAP = 6;          /* train capacity */
  var CROWD = 8;        /* waiting passengers that count as crowding */
  var DWELL = 0.5;      /* seconds at a station */
  var TRAVERSE = 6.5;   /* seconds for a train to cross its line */
  var ASPECT = 430 / 368;   /* the board's height over its width, for distances */

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------------- the shift definition ---------------- */
  function lineOf(n) { return Math.floor((n - 1) / PER_LINE); }
  function shiftOfLine(line) { return line * PER_LINE + 1; }

  /* Geometry, target, limit and spawn rate for shift n. The generated table in
     shifts.js can override target/limit/spawn; this is the fallback the game
     ships with so a missing file still boots. */
  function shiftConfig(n) {
    var rnd = mulberry32(90210 + n * 7919);
    /* fifty shifts: the map keeps growing until shift 45 instead of 29, so
       the last chapter is not twelve copies of the same board */
    var count = Math.min(10, 6 + Math.floor((n - 1) / 11));
    var typeCount = Math.min(6, 5 + Math.floor((n - 1) / 17));
    var types = TYPES.slice(0, typeCount);
    var stTypes = [];
    for (var i = 0; i < count; i++) stTypes.push(types[i % typeCount].id);
    var cols = count <= 6 ? 2 : 3;
    var rows = Math.ceil(count / cols);
    var perRow = [], left = count;
    for (var r0 = 0; r0 < rows; r0++) {
      var take = Math.ceil(left / (rows - r0));
      perRow.push(take); left -= take;
    }
    var pos = [];
    for (var r = 0; r < rows; r++) {
      var cnt = perRow[r];
      for (var c = 0; c < cnt; c++) {
        var cx = cnt === 1 ? 0.5 : (0.5 + (c - (cnt - 1) / 2) * (0.66 / (cnt - 1)));
        var x = cx + (r % 2 ? 0.03 : -0.02) + (rnd() - 0.5) * 0.06;
        var y = rows === 1 ? 0.5 : 0.14 + r * (0.72 / (rows - 1)) + (rnd() - 0.5) * 0.05;
        pos.push([clamp(x, 0.13, 0.87), clamp(y, 0.1, 0.9)]);
      }
    }
    return {
      n: n,
      line: lineOf(n),
      stations: stTypes.map(function (t, i) { return { type: t, x: pos[i][0], y: pos[i][1] }; }),
      target: Math.round(10 + n * 1.4),
      limit: 76 + Math.round(n * 0.8),
      spawn: Math.max(0.62, 1.25 - n * 0.011),
      openLines: 3
    };
  }

  /* ---------------- state ---------------- */
  function makeShift(n, seed, cfgOverride) {
    var cfg = cfgOverride || shiftConfig(n);
    return {
      n: n, cfg: cfg,
      rnd: mulberry32(seed == null ? (4242 + n * 977) : seed),
      stations: cfg.stations.map(function (s, i) {
        return { i: i, type: s.type, nx: s.x, ny: s.y, queue: [] };
      }),
      lines: [],
      open: Math.max(3, cfg.openLines || 3),
      left: cfg.limit, limit: cfg.limit,
      delivered: 0, crowded: false, over: false, won: false,
      spawnT: 0.7, t: 0
    };
  }

  function addLine(S, chain) {
    if (!chain || chain.length < 2) return null;
    if (S.lines.length >= S.open) return null;
    var L = { st: chain.slice(0, MAX_STATIONS_PER_LINE), train: { u: 0, dir: 1, dwell: 0, pax: [] } };
    S.lines.push(L);
    return L;
  }

  function fractions(S, L) {
    var pts = L.st.map(function (id) { var s = S.stations[id]; return { x: s.nx, y: s.ny * ASPECT }; });
    var cum = [0], total = 0;
    for (var i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cum.push(total);
    }
    total = total || 1;
    return cum.map(function (c) { return c / total; });
  }

  function exchange(S, L, idx) {
    var st = S.stations[L.st[idx]], t = L.train, i;
    for (i = t.pax.length - 1; i >= 0; i--) {
      if (t.pax[i] === st.type) {
        t.pax.splice(i, 1);
        if (S.delivered < S.cfg.target) S.delivered++;
      }
    }
    var onLine = {};
    L.st.forEach(function (id) { onLine[S.stations[id].type] = true; });
    for (i = 0; i < st.queue.length && t.pax.length < CAP;) {
      var dest = st.queue[i];
      if (dest !== st.type && onLine[dest]) { t.pax.push(dest); st.queue.splice(i, 1); }
      else i++;
    }
  }

  function stepTrain(S, L, dt) {
    var t = L.train;
    if (t.dwell > 0) { t.dwell -= dt; return; }
    var fs = L.fs || (L.fs = fractions(S, L));
    if (fs.length < 2) return;
    var du = dt / TRAVERSE, nu = t.u + t.dir * du, hit = -1, i;
    if (t.dir > 0) {
      for (i = 0; i < fs.length; i++) if (fs[i] > t.u + 1e-6 && fs[i] <= nu + 1e-6) { hit = i; break; }
    } else {
      for (i = fs.length - 1; i >= 0; i--) if (fs[i] < t.u - 1e-6 && fs[i] >= nu - 1e-6) { hit = i; break; }
    }
    if (hit >= 0) {
      t.u = fs[hit];
      exchange(S, L, hit);
      t.dwell = DWELL;
      if (t.u >= 1 - 1e-6) t.dir = -1;
      else if (t.u <= 1e-6) t.dir = 1;
    } else {
      t.u = nu;
      if (t.u > 1) { t.u = 1; t.dir = -1; }
      if (t.u < 0) { t.u = 0; t.dir = 1; }
    }
  }

  function spawn(S) {
    var st = S.stations, r = S.rnd;
    var pool = st.filter(function (s) { return s.queue.length < 9; });
    if (!pool.length) pool = st;
    var s = pool[Math.floor(r() * pool.length)];
    var others = st.filter(function (o) { return o.i !== s.i && o.type !== s.type; });
    if (!others.length) return;
    s.queue.push(others[Math.floor(r() * others.length)].type);
    if (s.queue.length >= CROWD) S.crowded = true;
  }

  function step(S, dt) {
    if (S.over) return;
    S.left -= dt;
    S.spawnT -= dt;
    S.t += dt;
    if (S.spawnT <= 0) {
      spawn(S);
      S.spawnT = S.cfg.spawn * (0.8 + S.rnd() * 0.4);
    }
    for (var i = 0; i < S.lines.length; i++) stepTrain(S, S.lines[i], dt);
    if (S.delivered >= S.cfg.target) { S.over = true; S.won = true; return; }
    if (S.left <= 0) { S.left = 0; S.over = true; S.won = false; }
  }

  function run(S, dt) {
    var step_ = dt || 1 / 60, guard = 0;
    while (!S.over && guard++ < 40000) step(S, step_);
    return S;
  }

  /* ---------------- plans ---------------- */
  function chainsFor(S, groups) {
    return groups.map(function (g) { return g.slice(); }).filter(function (g) { return g.length >= 2; });
  }

  /* round-robin over the station list: k lines, each getting every k-th station
     in board order - the cheap plan a player draws first. */
  function splitEven(S, k) {
    var groups = [], i;
    for (i = 0; i < k; i++) groups.push([]);
    S.stations.forEach(function (s, idx) { groups[idx % k].push(s.i); });
    return chainsFor(S, groups);
  }

  /* one line with everything, then the rest empty */
  function oneLine(S) {
    return [S.stations.map(function (s) { return s.i; })];
  }

  /* chains ordered by nearest neighbour, so the train's sweep is short */
  function orderNear(S, chain) {
    if (chain.length < 3) return chain;
    var left = chain.slice(), out = [left.shift()];
    while (left.length) {
      var last = S.stations[out[out.length - 1]], best = 0, bd = Infinity;
      left.forEach(function (id, idx) {
        var s = S.stations[id];
        var d = Math.hypot(s.nx - last.nx, (s.ny - last.ny) * ASPECT);
        if (d < bd) { bd = d; best = idx; }
      });
      out.push(left.splice(best, 1)[0]);
    }
    return out;
  }

  function plan(S, chains) {
    var cfg = {};
    for (var k in S.cfg) cfg[k] = S.cfg[k];
    cfg.target = 1e9;                    /* measure the ceiling, not the goal */
    var T = makeShift(S.n, 0, cfg);
    T.rnd = S.rnd;
    chains.forEach(function (c) { addLine(T, c); });
    return run(T);
  }

  /* the planner: try the obvious plans, then random partitions, keep the best.
     This is a search for a number, not a claim about how a person plays. */
  function bot(n, seed, tries) {
    var base = makeShift(n, seed);
    var best = { delivered: 0, chains: [] };
    var candidates = [oneLine(base), splitEven(base, 3), splitEven(base, 2)];
    var r = mulberry32(seed == null ? 99 + n : seed * 31 + 7);
    var count = tries || 60;
    for (var t = 0; t < count; t++) {
      var k = 2 + Math.floor(r() * 2);           /* 2 or 3 lines */
      var ids = base.stations.map(function (s) { return s.i; });
      for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp; }
      var groups = [], gi;
      for (gi = 0; gi < k; gi++) groups.push([]);
      ids.forEach(function (id, idx) { groups[idx % k].push(id); });
      candidates.push(chainsFor(base, groups).map(function (c) { return orderNear(base, c); }));
    }
    candidates.forEach(function (chs) {
      var res = plan(base, chs);
      if (res.delivered > best.delivered) best = { delivered: res.delivered, chains: chs, left: res.left, crowded: res.crowded };
    });
    return best;
  }

  /* what a player who does nothing gets, and what a player who draws the
     laziest useful line gets: both must lose a well-set target. */
  function idle(n, seed) { var S = makeShift(n, seed); return run(S); }
  /* how many passengers the planner can land in the shift's whole clock */
  function ceiling(n, seed, tries) {
    var b = bot(n, seed, tries);
    return b;
  }
  function lazy(n, seed) {
    var S = makeShift(n, seed);
    var a = S.stations[0], b = S.stations[1];
    addLine(S, [a.i, b.i]);
    return run(S);
  }

  var SIM = {
    TYPES: TYPES, LINES: LINES, UNLOCK: UNLOCK, PER_LINE: PER_LINE,
    TOTAL_SHIFTS: TOTAL_SHIFTS, MAX_STATIONS_PER_LINE: MAX_STATIONS_PER_LINE,
    CAP: CAP, CROWD: CROWD, DWELL: DWELL, TRAVERSE: TRAVERSE,
    shiftConfig: shiftConfig, lineOf: lineOf, shiftOfLine: shiftOfLine,
    makeShift: makeShift, addLine: addLine, step: step, run: run, plan: plan,
    bot: bot, idle: idle, lazy: lazy, ceiling: ceiling, orderNear: orderNear, splitEven: splitEven, oneLine: oneLine
  };
  if (typeof module === 'object' && module.exports) module.exports = SIM;
  else root.MAHATTA_SIM = SIM;
})(typeof self !== 'undefined' ? self : this);
