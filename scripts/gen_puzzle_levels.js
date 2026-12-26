#!/usr/bin/env node
/* مِيزان (PUZZLE) — the 66 levels, measured.
 *
 *   node scripts/gen_puzzle_levels.js            # report
 *   node scripts/gen_puzzle_levels.js --write     # write games/puzzle/measured.json
 *
 * The engine is games/puzzle/sim.js, the same pure module the page runs, so
 * everything here is measured on the physics the player plays.
 *
 * Two numbers per level:
 *   - the reference solution wins (a regression check on the level data), and
 *   - how forgiving the level is: a player who picks one thing to touch and a
 *     random moment to touch it - how often does that win? A level where two
 *     of twenty timings work is tighter than one where twelve do.
 *
 * The second number is the difficulty the ladder is judged on.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/puzzle/sim.js'));
const DATA = require(path.join(ROOT, 'games/puzzle/levels.js'));

const WRITE = process.argv.includes('--write');
const TIGHTEN = process.argv.includes('--tighten');
const REORDER = process.argv.includes('--reorder');
const MOVERS = process.argv.includes('--movers');
const TIMES = [];
for (let t = 0.2; t <= 4.01; t += 0.2) TIMES.push(+t.toFixed(2));

function targets(lv) {
  const out = [];
  (lv.ropes || []).forEach((r, i) => out.push({ a: 'cut', i }));
  (lv.bubbles || []).forEach((b, i) => out.push({ a: 'pop', i }));
  (lv.magnets || []).forEach((m, i) => out.push({ a: 'mag', i }));
  return out;
}

function winsWith(lv, script) {
  const w = new SIM.World(lv);
  const r = w.run(script, 16);
  return r.status === 'win';
}

/* one touch, one moment */
function forgiveness(lv) {
  const acts = targets(lv);
  if (!acts.length) return { tries: 0, wins: 0, rate: 0 };
  let tries = 0, wins = 0;
  for (const a of acts) {
    for (const t of TIMES) {
      tries++;
      if (winsWith(lv, [{ t, a: a.a, i: a.i }])) wins++;
    }
  }
  return { tries, wins, rate: wins / tries };
}

/* A level where every touch at every moment wins is not a puzzle. This narrows
   the basket until the timing matters, and keeps the change only if the level's
   own reference solution still lands - the level gets tighter, never broken. */
function tighten(lv) {
  const base = JSON.parse(JSON.stringify(lv));
  const widths = [150, 130, 110, 95, 80];
  const shifts = [0, -40, 40, -70, 70];
  for (const w of widths) {
    for (const dx of shifts) {
      const cand = JSON.parse(JSON.stringify(base));
      cand.basket = Object.assign({}, cand.basket, { w, x: cand.basket.x + dx });
      const ref = new SIM.World(cand);
      if (ref.run(cand.sol || [], 16).status !== 'win') continue;
      const f = forgiveness(cand);
      if (f.rate <= 0.7 && f.rate >= 0.03) return { level: cand, width: w, dx, rate: f.rate };
    }
  }
  return null;
}

/* A level where the object hangs still and the basket never moves is won by
   any cut at any moment: the drop starts from the same place whatever the
   clock says. Giving the basket a swing is what makes the moment matter. The
   candidate is kept only if some cut still wins - and that winning moment
   becomes the level's reference solution. */
function swung(lv) {
  const base = JSON.parse(JSON.stringify(lv));
  let best = null;
  for (const dx of [120, 160, 200, 240, 280, 320]) {
    for (const period of [1.2, 1.5, 1.8, 2.2, 2.6, 3.0]) {
      for (const phase of [0, 0.25, 0.5, 0.75]) {
       for (const dy of [0, -80, -140]) {
        for (const bx of [-90, 0, 90]) {
        const cand = JSON.parse(JSON.stringify(base));
        cand.basket = Object.assign({}, cand.basket, { x: base.basket.x + bx, y: base.basket.y + dy,
          w: Math.min(base.basket.w, 150), move: { dx, dy: 0, period, phase } });
        const acts = targets(cand);
        if (!acts.length) continue;
        const wins = [];
        let total = 0;
        for (const a of acts) {
          for (const t of TIMES) {
            total++;
            const w = new SIM.World(cand);
            if (w.run([{ t, a: a.a, i: a.i }], 16).status === 'win') wins.push({ a: a.a, i: a.i, t });
          }
        }
        if (!wins.length) continue;
        const rate = wins.length / total;
        if (!best || rate < best.rate) best = { level: cand, dx, period, phase, dy, bx, rate, wins };
        }
       }
      }
    }
  }
  return best;
}

const rows = [];
const tightened = [];
const swungList = [];
for (const lv of DATA.levels) {
  const ref = new SIM.World(lv);
  const rr = ref.run(lv.sol || [], 16);
  const f = forgiveness(lv);
  let measured = { id: lv.id, w: lv.w, n: lv.n, par: lv.par || (lv.sol || []).length,
    refWins: rr.status === 'win', refT: +rr.t.toFixed(2), moves: f.tries, wins: f.wins, rate: f.rate };
  if (MOVERS && f.rate >= 0.9) {
    const sw = swung(lv);
    if (sw && sw.rate < 0.5) {
      const pick = sw.wins[Math.floor(sw.wins.length / 2)];
      sw.level.sol = [{ t: pick.t, a: pick.a, i: pick.i }];
      measured.swing = { dx: sw.dx, period: sw.period, phase: sw.phase, dy: sw.dy, bx: sw.bx,
        rate: +sw.rate.toFixed(2), at: sw.level.sol[0].t };
      measured.rate = sw.rate;
      measured.wins = sw.wins.length;
      swungList.push({ id: lv.id, w: lv.w, ...measured.swing, level: sw.level });
    }
  }
  if (TIGHTEN && f.rate >= 0.9) {
    const t = tighten(lv);
    if (t) {
      measured.tightened = { from: lv.basket.w, to: t.width, dx: t.dx, rate: +t.rate.toFixed(2) };
      measured.rate = t.rate;
      measured.wins = Math.round(t.rate * f.tries);
      tightened.push({ id: lv.id, w: lv.w, from: lv.basket.w, to: t.width, dx: t.dx, rate: t.rate, level: t.level });
    }
  }
  rows.push(measured);
}

const byWorld = {};
for (const r of rows) (byWorld[r.w] = byWorld[r.w] || []).push(r);

console.log('levels: ' + rows.length + ' in ' + Object.keys(byWorld).length + ' worlds');
console.log('reference solution wins: ' + rows.filter(r => r.refWins).length + '/' + rows.length);
console.log('\n  id w  par  ref   one-touch win rate');
for (const r of rows) {
  console.log('  ' + String(r.id).padStart(2) + ' ' + r.w + '  ' + String(r.par).padStart(2) +
    '  ' + (r.refWins ? 'win' : 'LOSE').padEnd(4) + '  ' + String(r.wins).padStart(3) + '/' + String(r.moves).padEnd(3) +
    '  ' + (r.rate * 100).toFixed(0) + '%');
}

console.log('\nper world: how often a single blind touch wins');
const curve = [];
for (const w of Object.keys(byWorld).sort((a, b) => a - b)) {
  const list = byWorld[w];
  const tries = list.reduce((a, r) => a + r.moves, 0);
  const wins = list.reduce((a, r) => a + r.wins, 0);
  const rates = list.map(r => r.rate);
  const falling = rates.filter((v, i) => i && v < rates[i - 1]).length;
  curve.push({ w: +w, levels: list.length, rate: +(wins / tries).toFixed(3),
    first: rates[0], last: rates[rates.length - 1] });
  console.log('  world ' + w + ': ' + list.length + ' levels, blind win rate ' +
    (wins / tries * 100).toFixed(0) + '% (' + (rates[0] * 100).toFixed(0) + '% first -> ' +
    (rates[rates.length - 1] * 100).toFixed(0) + '% last), drops on ' + falling + '/' + (list.length - 1) + ' steps');
}

const bad = rows.filter(r => !r.refWins);
if (bad.length) {
  console.error('\nBROKEN: ' + bad.length + ' level(s) do not win with their own reference solution: ' +
    bad.map(r => r.id).join(', '));
  process.exit(1);
}

/* Inside a world, put the forgiving levels first: the measured blind win rate
   falls as you climb, so the world gets tighter instead of wandering. */
let reordered = [];
if (REORDER) {
  const byW = {};
  for (const r of rows) (byW[r.w] = byW[r.w] || []).push(r);
  for (const w of Object.keys(byW)) {
    const list = byW[w].slice().sort((a, b) => b.rate - a.rate || a.id - b.id);
    const before = byW[w].map(r => r.id).join(',');
    const after = list.map(r => r.id).join(',');
    if (before !== after) reordered.push({ w: +w, before, after });
  }
}

if (MOVERS) {
  console.log('\ngave a swinging basket to ' + swungList.length + ' level(s) that anyone could win:');
  for (const x of swungList) console.log('  level ' + x.id + ' (world ' + x.w + '): swing ' + x.dx +
    ' every ' + x.period + 's, basket ' + (x.bx ? 'moved ' + x.bx + ' across ' : '') + (x.dy ? 'raised ' + (-x.dy) + ' ' : '') +
    ', blind win rate now ' + (x.rate * 100).toFixed(0) + '% (touch at ' + x.at + 's)');
}

if (TIGHTEN) {
  console.log('\ntightened ' + tightened.length + ' level(s) that anyone could win:');
  for (const t of tightened) console.log('  level ' + t.id + ' (world ' + t.w + '): basket ' + t.from + ' -> ' + t.to +
    (t.dx ? ' moved ' + t.dx : '') + ', blind win rate now ' + (t.rate * 100).toFixed(0) + '%');
  if (WRITE && (tightened.length || reordered.length || swungList.length)) {
    let L = DATA.levels.map(lv => {
      const x = swungList.find(y => y.id === lv.id);
      if (x) return x.level;
      const t = tightened.find(y => y.id === lv.id);
      return t ? t.level : lv;
    });
    if (reordered.length) {
      const order = {};
      for (const r of reordered) {
        const byW = {};
        for (const lv of L) (byW[lv.w] = byW[lv.w] || []).push(lv);
        order[r.w] = byW[r.w].slice().sort((a, b) => {
          const ra = (rows.find(x => x.id === a.id) || {}).rate || 0;
          const rb = (rows.find(x => x.id === b.id) || {}).rate || 0;
          return rb - ra;
        }).map(lv => lv.id);
      }
      const out = [];
      const worlds = [...new Set(L.map(lv => lv.w))].sort((a, b) => a - b);
      for (const w of worlds) {
        const list = L.filter(lv => lv.w === w);
        if (order[w]) order[w].forEach(id => out.push(list.find(lv => lv.id === id)));
        else list.forEach(lv => out.push(lv));
      }
      L = out;
    }
    const head = `/* ألغاز فيزيائية — بيانات المراحل.
   كل مرحلة ليها حل مرجعي (sol) بيتجرب على محرك الفيزياء نفسه قبل ما تنزل.
   السلّم مقيس في scripts/gen_puzzle_levels.js: لكل مرحلة، نسبة اللمسات العشوائية
   اللي بتكسب. المستويات اللي كل لمسة فيها بتكسب اتضيّق سلةها لحد ما التوقيت بيفرق. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PUZZLE_LEVELS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var WORLDS = ` + JSON.stringify(DATA.worlds, null, 2).replace(/\n/g, '\n  ') + `;

  var L = ` + JSON.stringify(L, null, 1).replace(/\n/g, '\n  ') + `;

  for (var j = 0; j < L.length; j++) { L[j].id = j + 1; L[j].par = L[j].sol.length; }

  return { levels: L, worlds: WORLDS };
});
`;
    fs.writeFileSync(path.join(ROOT, 'games/puzzle/levels.js'), head);
    console.log('wrote games/puzzle/levels.js');
  }
}

if (WRITE) {
  const out = { generated: new Date().toISOString().slice(0, 10), engine: 'games/puzzle/sim.js', levels: rows, worlds: curve };
  fs.writeFileSync(path.join(ROOT, 'games/puzzle/measured.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('\nwrote games/puzzle/measured.json');
}
