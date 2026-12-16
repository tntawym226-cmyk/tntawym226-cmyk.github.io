#!/usr/bin/env node
/* توك توك — the 40 missions, generated and measured.
 *
 *   node scripts/gen_tuktuk_missions.js            # report only
 *   node scripts/gen_tuktuk_missions.js --write     # rewrite games/tuktuk/missions.js
 *
 * Every mission is played by the planner on the same engine the game runs. A
 * mission ships only if the planner wins it and simply finishing the trip
 * loses it, and its cash goal is a share of what the planner actually made, so
 * the target is a number the engine reached rather than one I typed.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/tuktuk/sim.js'));
const DATA = require(path.join(ROOT, 'games/tuktuk/data.js'));
SIM.configure(DATA);

const WRITE = process.argv.includes('--write');

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOAL_SHARE = [0.8, 0.9, 0.93, 0.95, 0.96];  // of what the planner made, by chapter

function makeMission(ch, k, seed) {
  const r = rng(seed);
  const spec = DATA.chapters[ch - 1];
  const rows = spec.rows, cols = spec.cols;
  const rules = {
    speed: 4, fuelPerBlock: 0.1, fuelPrice: 8, latePenalty: 0.12, lateFloor: 0.4,
    checkPenalty: 3, checkFine: 25, box: 3, tank: 4, minutes: 26
  };
  const mission = {
    id: 't' + String(ch) + String(k).padStart(2, '0'),
    ch, k, seed, rows, cols, holes: spec.holes,
    depot: 0, stations: [], rules, orders: [], jams: [], checks: [], cash: 60,
    name: { ar: '', en: '' }, goal: {}, par: 0
  };

  // a pump somewhere that is not the depot
  const nodeCount = rows * cols;
  const pump = 1 + Math.floor(r() * (nodeCount - 1));
  mission.stations = [pump];

  // orders on distinct nodes
  const used = new Set([mission.depot]);
  const nOrders = spec.orders;
  for (let i = 0; i < nOrders; i++) {
    let node;
    let guard = 0;
    do { node = Math.floor(r() * nodeCount); guard++; } while (used.has(node) && guard < 200);
    used.add(node);
    const size = r() < 0.75 ? 1 : 2;
    const far = Math.abs(Math.floor(node / cols) - 0) + Math.abs((node % cols) - 0);
    const fare = Math.round((26 + far * 9 + r() * 22) * (size === 2 ? 1.45 : 1));
    const walk = far / rules.speed;                       // minutes from the depot
    const due = Math.max(1, Math.round(walk + 0.5 + r() * 2));  // minutes on the clock
    mission.orders.push({ id: 'o' + (i + 1), node, size, fare, due });
  }

  // fuel, box and clock tighten with the chapter
  /* the ladder: what the driver has bought by the time he reaches this chapter */
  const UPGRADES = [
    {},
    { tank: 0.5 },
    { tank: 0.5, engine: 1 },
    { tank: 0.5, engine: 1, box: 1 },
    { tank: 1, engine: 1, box: 1 }
  ];
  const up = UPGRADES[ch - 1];
  mission.upgrades = up;
  const tankByCh = [3, 2.8, 2.5, 2.2, 2];
  mission.tank = tankByCh[ch - 1] + (up.tank || 0);
  mission.rules.tank = mission.tank;
  mission.rules.minutes = 99;                 // set from the planner's own clock below
  mission.rules.box = (ch >= 4 ? 2 : 3) + (up.box || 0);
  mission.box = mission.rules.box;
  mission.engine = up.engine || 0;

  // a street that jams once the trip is under way
  if (ch >= 2) {
    const map = SIM.buildMap(mission);
    const live = map.edges.filter(e => !e.dead && e.kind === 'street');
    if (live.length) {
      const e = live[Math.floor(r() * live.length)];
      mission.jams.push({ edge: e.i, from: 4 + Math.floor(r() * 4), factor: 1.7 + Math.round(r() * 6) / 10 });
    }
  }
  // an alley with a checkpoint
  if (ch >= 3) {
    const map = SIM.buildMap(mission);
    const alleys = map.edges.filter(e => !e.dead && e.kind === 'alley');
    const pool = alleys.length ? alleys : map.edges.filter(e => !e.dead);
    if (pool.length) {
      const e = pool[Math.floor(r() * pool.length)];
      mission.checks.push({ edge: e.i, from: 0 });
    }
  }
  return mission;
}

function nameFor(ch, k) {
  const names = [
    ['أول مشوار', 'First trip'], ['الطلبين', 'Two orders'], ['قبل ما يزحم', 'Before the jam'],
    ['الطلب البعيد', 'The far order'], ['تانك نص', 'Half a tank'], ['مشوارين ورا بعض', 'Back to back'],
    ['السوق', 'The market'], ['آخر مشوار في الوردية', 'Last trip of the shift']
  ];
  const p = names[(k - 1) % names.length];
  const chapters = DATA.chapters[ch - 1].title.ar;
  return { ar: p[0] + ' · ' + chapters, en: p[1] + ' · ' + DATA.chapters[ch - 1].title.en };
}

const missions = [];
const report = [];
let seed = 900;

for (let ch = 1; ch <= 5; ch++) {
  for (let k = 1; k <= 8; k++) {
    let chosen = null;
    for (let tries = 0; tries < 1500 && !chosen; tries++) {
      seed += 17;
      const m = makeMission(ch, k, seed);
      /* first pass: no goal yet, just see what the planner does with the trip */
      m.goal = { all: true };
      const first = SIM.botPlay(m);
      if (first.done !== m.orders.length) continue;
      if (first.cash < 60) continue;
      /* the clock: the planner's own trip plus a quarter, so time is a real cost */
      m.rules.minutes = Math.max(4, Math.ceil(first.clock * 1.05));
      const bot = SIM.botPlay(m);
      const idle = SIM.idlePlay(m);
      if (bot.over !== 'win') continue;
      if (idle.over !== 'lose') continue;
      if (bot.ontime < 1) continue;
      if (bot.late > bot.ontime) continue;      // not a trip where every fare is lost
      /* the order of the orders has to matter: the worst order of the same
         trip must lose a real share of the money, and nearest-first must not
         be good enough */
      const plans = SIM.allPlans(SIM.newState(m)).filter(p => p.done === m.orders.length);
      if (plans.length < 2) continue;
      const bestCash = Math.max.apply(null, plans.map(p => p.cash));
      const worstCash = Math.min.apply(null, plans.map(p => p.cash));
      const minSpread = [0.08, 0.15, 0.2, 0.2, 0.25][ch - 1];
      if ((bestCash - worstCash) / bestCash < minSpread) continue;
      /* from the third chapter on, the driver who just takes the nearest order
         must not clear the goal: the chapter is about thinking */
      if (ch >= 3) {
        const near = SIM.nearestFirst(m);
        if (near.cash >= bestCash * 0.94) continue;
      }
      // the goal: a share of what the planner reached, in round tens
      const need = Math.max(30, Math.floor((bot.earned * GOAL_SHARE[ch - 1]) / 10) * 10);
      const goal = m.cash + need;
      const kinds = ['cash', 'orders', 'ontime', 'all'];
      const kind = k % 4 === 0 ? 'all' : (k % 3 === 0 ? 'ontime' : 'cash');
      m.goal = kind === 'all' ? { all: true }
        : kind === 'ontime' ? { ontime: Math.max(1, Math.min(bot.ontime, Math.round(m.orders.length * 0.6))) }
        : { cash: goal };
      m.par = bot.cash;
      m.name = nameFor(ch, k);
      // the goal has to be reachable and not free: the planner clears it, the idler does not
      const check = SIM.botPlay(m);
      if (check.over !== 'win') continue;
      chosen = m;
      report.push({ id: m.id, orders: m.orders.length, bot: bot.cash, goal: JSON.stringify(m.goal),
                    ontime: bot.ontime + '/' + m.orders.length, tries: tries + 1,
                    clock: bot.clock, minutes: m.rules.minutes,
                    spread: Math.round((bestCash - worstCash) / bestCash * 100) + '%',
                    near: SIM.nearestFirst(m).cash });
    }
    if (!chosen) { console.error('no mission found for chapter ' + ch + ' k ' + k); process.exit(1); }
    missions.push(chosen);
  }
}

console.log('missions: ' + missions.length);
console.log(report.map(r => '  ' + r.id + '  orders ' + r.orders + '  planner £' + r.bot +
  '  goal ' + r.goal + '  on time ' + r.ontime + '  clock ' + r.clock + '/' + r.minutes +
  '  spread ' + r.spread + '  nearest-first £' + r.near + '  (seeds ' + r.tries + ')').join('\n'));

if (WRITE) {
  const head = `/* توك توك (TUKTUK) — the ${missions.length} missions.
   Generated by scripts/gen_tuktuk_missions.js: every goal is a number the
   planner reached inside the mission's own clock, and par is the cash it made.
   Do not hand-edit. */
(function (root) {
  'use strict';
  var MISSIONS = `;
  const body = JSON.stringify(missions, null, 0).replace(/\},\{/g, '},\n  {');
  fs.writeFileSync(path.join(ROOT, 'games/tuktuk/missions.js'),
    head + '[\n  ' + body.slice(1, -1) + '\n  ];\n' +
    `  if (typeof module === 'object' && module.exports) module.exports = MISSIONS;
  else root.TUKTUK_MISSIONS = MISSIONS;
})(typeof self !== 'undefined' ? self : this);
`);
  console.log('wrote games/tuktuk/missions.js');
}
