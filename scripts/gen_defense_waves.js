#!/usr/bin/env node
/* حِصن (HISN) — the 42 waves, measured.

   The core (games/defense/core.js) is the simulation the page runs. This
   script plays every map with a greedy commander under several spending
   policies, and reports the lives left after each wave: that is the ladder.
   A wave that no policy can pass is a wall, and a wall in a live game is a
   broken level, not a hard one.

   node scripts/gen_defense_waves.js
   node scripts/gen_defense_waves.js --gold 2 600     (map index, starting gold)
*/
'use strict';
const path = require('path');
const ROOT = path.dirname(__dirname);

global.window = {};
require(path.join(ROOT, 'games/defense/core.js'));
const DEF = global.window.DEF;

const COLS = DEF.COLS, ROWS = DEF.ROWS;

/* How much road a cell covers: path samples inside a tower's range. */
function coverage(c, r, range) {
  let n = 0;
  for (let d = 0; d <= DEF.total(); d += 0.25) {
    const p = DEF.posAt(d);
    if (Math.hypot(p.x - (c + 0.5), p.y - (r + 0.5)) <= range) n++;
  }
  return n;
}

function cells() {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) out.push([c, r]);
  return out;
}

/* Four ways to spend. The reported number is the best a commander with a plan
   gets, not the luck of one heuristic. */
const BASE = {
  value:    (type, cov, cost) => DEF.dps(type, 1) * cov / cost,
  mapTower: (type, cov, cost) => DEF.dps(type, 1) * cov / cost * (type === DEF.mapDef().tower ? 1 : 0.35),
  heavy:    (type, cov, cost) => DEF.dps(type, 1) * cov / cost * (type === 'pyramid' ? 1.6 : 0.6),
  cover:    (type, cov, cost) => cov * 1000 + DEF.dps(type, 1) * cov / cost
};
const POLICIES = {};
for (const mid of [false, true]) for (const k of Object.keys(BASE)) POLICIES[k + (mid ? '+mid' : '')] = { mid, fn: BASE[k] };

function spend(w, policy) {
  const pol = POLICIES[policy];
  for (let round = 0; round < 40; round++) {
    let best = null;
    for (const [c, r] of cells()) {
      if (!DEF.canBuild(w, c, r)) continue;
      const cov = coverage(c, r, 2.6);
      if (!cov) continue;
      for (const type of DEF.TOWER_ORDER) {
        const cost = DEF.TOWER[type].cost;
        if (w.gold < cost) continue;
        const val = pol.fn(type, cov, cost);
        if (!best || val > best.val) best = { val, kind: 'build', type, c, r };
      }
    }
    for (const t of w.towers) {
      const cost = DEF.upgradeCost(t);
      if (cost == null || w.gold < cost) continue;
      const gain = DEF.dps(t.type, t.level + 1) - DEF.dps(t.type, t.level);
      const cov = coverage(t.c, t.r, DEF.towerStats(t.type, t.level).range);
      const val = pol.fn(t.type, cov, cost) * (gain / Math.max(1, DEF.dps(t.type, t.level)));
      if (!best || val > best.val) best = { val, kind: 'upgrade', tower: t };
    }
    if (!best) return;
    if (best.kind === 'build') { if (!DEF.build(w, best.type, best.c, best.r)) return; }
    else if (!DEF.upgrade(w, best.tower)) return;
  }
}

function playMap(m, policy, goldOverride) {
  DEF.setMap(m);
  const w = DEF.makeWorld();
  if (goldOverride) w.gold = goldOverride;
  const perWave = [];
  while (!w.over && w.wave < DEF.wavesPerMap) {
    spend(w, policy);
    DEF.startWave(w);
    let steps = 0;
    while (w.running && !w.over && steps++ < 60 * 240) {
      DEF.step(w, 1 / 60);
      if (POLICIES[policy].mid && steps % 90 === 0) spend(w, policy);
    }
    perWave.push({ wave: w.wave, lives: w.lives, gold: Math.round(w.gold), towers: w.towers.length });
    if (w.over && !w.won) break;
  }
  return { map: m, name: DEF.mapDef(m).name, policy, perWave, won: w.won, lives: w.lives };
}

function bestOf(m, goldOverride) {
  let best = null;
  const score = x => (x.won ? 1000 : x.perWave.length) * 100 + x.lives;
  for (const pol of Object.keys(POLICIES)) {
    const r = playMap(m, pol, goldOverride);
    if (!best || score(r) > score(best)) best = r;
  }
  return best;
}

module.exports = { playMap, bestOf, POLICIES, DEF };

if (require.main === module) {
  const gi = process.argv.indexOf('--gold');
  if (gi > 0) {
    const m = +process.argv[gi + 1], gold = +process.argv[gi + 2];
    let clears = 0, lives = [];
    for (const pol of Object.keys(POLICIES)) {
      const r = playMap(m, pol, gold);
      if (r.won) { clears++; lives.push(r.lives); }
    }
    console.log('map ' + (m + 1) + ' gold=' + gold + ': ' + clears + '/' + Object.keys(POLICIES).length +
      ' policies clear  lives ' + lives.join(','));
    process.exit(0);
  }
  for (let m = 0; m < DEF.mapCount(); m++) {
    const r = bestOf(m);
    console.log('map ' + (m + 1) + ' · ' + r.name + ' [' + r.policy + ']  ' + (r.won ? 'CLEARED' : 'FAILED at wave ' + r.perWave.length));
    console.log('  wave: ' + r.perWave.map(x => x.wave).join(' '));
    console.log('  lives:' + r.perWave.map(x => String(x.lives).padStart(3)).join(' '));
    console.log('  gold: ' + r.perWave.map(x => String(x.gold).padStart(3)).join(' '));
    console.log('  twrs: ' + r.perWave.map(x => String(x.towers).padStart(3)).join(' '));
  }
}
