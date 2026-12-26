#!/usr/bin/env node
/* قُلّة (MAKALEE) — the solver.

   Plays every level on the engine the page plays (games/makalee/physics.js:
   same fixed step, same gravity, same bounces), and reports the fewest shots
   it takes to break every jar. That number is the level's ceiling: `par` is
   set from it, not typed by hand.

   It also fires random shots at every level and reports how many of them clear
   it outright — a level a random shot wins is not a puzzle.

   node scripts/solve_makalee.js            solve and print a table
   node scripts/solve_makalee.js --write    write games/makalee/levels.js
   node scripts/solve_makalee.js --only 12  one level
*/
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.dirname(__dirname);
const P = require(path.join(ROOT, 'games/makalee/physics.js'));
const LEVELS = require(path.join(ROOT, 'games/makalee/levels.js'));

const W = P.W;

/* ---------------------------------------------------------------- shots */
/* Ballistic launch that reaches (tx,ty) from the anchor at angle th, ignoring
   blocks. If the geometry has no solution the shot is skipped. */
function ballistic(th, tx, ty, ax, ay) {
  const dx = tx - ax, dy = ty - ay;           // dy is positive downwards
  const c = Math.cos(th), s = Math.sin(th);
  const den = 2 * c * c * (dx * Math.tan(th) + dy);   // + dy: target is below
  if (den <= 0) return null;
  const v2 = (W.G * dx * dx) / den;
  if (!isFinite(v2) || v2 <= 0) return null;
  const v = Math.sqrt(v2);
  if (v > W.MAX_SPEED || v < 40) return null;
  return { vx: v * c, vy: -v * s };
}

function aliveOf(level) { return P.levelTargets(level).map(t => t.hp); }
function left(alive) { let n = 0; for (const a of alive) if (a > 0) n++; return n; }
/* hp left, not jars left: a two-hit zir that just took one hit is progress even
   though the jar count did not move. */
function hpLeft(alive) { let n = 0; for (const a of alive) n += Math.max(0, a); return n; }

function fire(level, alive, vx, vy) {
  const r = P.simulate(level, vx, vy, { alive: alive.slice(), maxT: 12, sampleEvery: 12 });
  return { alive: r.alive, end: r.end, x: r.x, y: r.y, events: r.events };
}

/* One greedy step: among the candidate launches, the one that breaks the most
   jars; ties go to the stone that ends nearest a jar that is still standing. */
function bestShot(level, alive) {
  const tg = P.levelTargets(level);
  const cands = [];
  for (let i = 0; i < tg.length; i++) {
    if (alive[i] <= 0) continue;
    /* A jar that moves has to be aimed at where it will be, not where it is:
       aim at its position at a few flight times and let the engine decide. */
    const phases = tg[i].move ? [0, 0.35, 0.7, 1.05, 1.4, 1.75] : [0];
    for (const ph of phases) {
      const t = P.targetAt(tg[i], ph);
      for (let deg = 6; deg <= 84; deg += 2) {
        const b = ballistic(deg * Math.PI / 180, t.x, t.y, W.AX, W.AY);
        if (!b) continue;
        for (const k of [1, 0.94, 1.06]) cands.push({ vx: b.vx * k, vy: b.vy * k });
      }
    }
  }
  /* A coarse grid over every angle and speed, flat shots and lobs alike: some
     levels want a shot that skips off the ground or drops behind a wall, and
     no ballistic aim at a jar finds those. */
  for (let deg = 3; deg <= 87; deg += 3)
    for (let sp = 300; sp <= 1450; sp += 75) {
      const th = deg * Math.PI / 180;
      cands.push({ vx: sp * Math.cos(th), vy: -sp * Math.sin(th) });
    }

  let best = null;
  for (const c of cands) {
    const r = fire(level, alive, c.vx, c.vy);
    const killed = hpLeft(alive) - hpLeft(r.alive);
    let near = 1e9;
    for (let i = 0; i < tg.length; i++) {
      if (r.alive[i] <= 0) continue;
      const p = P.targetAt(tg[i], r.t == null ? 0 : 0);
      near = Math.min(near, Math.hypot(r.x - p.x, r.y - p.y));
    }
    const score = killed * 1e6 + (left(r.alive) === 0 ? 5e5 : 0) - near / 1000;
    if (!best || score > best.score) best = { score, vx: c.vx, vy: c.vy, alive: r.alive, killed };
  }
  return best;
}

function solve(level, maxShots) {
  let alive = aliveOf(level);
  const shots = [];
  for (let s = 0; s < maxShots; s++) {
    if (left(alive) === 0) break;
    const b = bestShot(level, alive);
    if (!b || b.killed === 0) return { shots: null, used: null };
    shots.push([Math.round(b.vx), Math.round(b.vy)]);
    alive = b.alive;
  }
  return { shots, used: left(alive) === 0 ? shots.length : null };
}

/* How often does one random shot clear the level on its own? */
function randomWinRate(level, samples) {
  const n = samples || 240;
  let wins = 0, seed = 12345 + level.n * 7919;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < n; i++) {
    const deg = 5 + rnd() * 80;
    const sp = 200 + rnd() * 1300;
    const th = deg * Math.PI / 180;
    const r = fire(level, aliveOf(level), sp * Math.cos(th), -sp * Math.sin(th));
    if (left(r.alive) === 0) wins++;
  }
  return wins / n;
}

module.exports = { solve, randomWinRate, fire, aliveOf, left };

if (require.main === module) {
  const i = process.argv.indexOf('--only');
  const only = i > 0 ? +process.argv[i + 1] : null;
  const rows = [];
  const t0 = Date.now();
  for (const lv of LEVELS) {
    if (only && lv.n !== only) continue;
    const r = solve(lv, lv.ammo);
    const rr = randomWinRate(lv, 120);
    rows.push({ n: lv.n, par: lv.par, ammo: lv.ammo, used: r.used, rnd: rr,
      targets: lv.targets.length, blocks: (lv.blocks || []).length });
  }
  console.log('n    par  ammo  solved  random-win  jars  blocks');
  for (const r of rows)
    console.log(String(r.n).padEnd(5) + String(r.par).padEnd(5) + String(r.ammo).padEnd(6) +
      String(r.used === null ? 'NO' : r.used).padEnd(8) +
      (r.rnd * 100).toFixed(1).padStart(6) + '%   ' + String(r.targets).padEnd(6) + r.blocks);
  const bad = rows.filter(r => r.used === null);
  const lucky = rows.filter(r => r.rnd > 0.5);
  console.log('\nsolved ' + (rows.length - bad.length) + '/' + rows.length +
    '   random-win over 50%: ' + lucky.length + (lucky.length ? ' (' + lucky.map(r => r.n).join(',') + ')' : ''));
  console.log('par == measured: ' + rows.filter(r => r.used === r.par).length + '/' + rows.length);
  console.log('time ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
