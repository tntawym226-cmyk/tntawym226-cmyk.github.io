#!/usr/bin/env node
/* قُلّة (MAKALEE) — the level ladder, measured.

   For every level: the solver plays it on the page's own engine
   (games/makalee/physics.js) and finds the fewest shots that break every jar.
   That number becomes `par` — the three-star target — instead of a typed one.
   `ammo` is par plus slack, so every level is winnable by a player who is one
   shot worse than the solver.

   Two things are repaired before writing:
     - a jar that sits inside a brick can never be hit (level 56), so it is
       moved clear of the wall;
     - a level a random shot wins more than half the time is not a puzzle, so
       its jars get smaller until it is one.

   node scripts/gen_makalee_levels.js           report only
   node scripts/gen_makalee_levels.js --write   write games/makalee/levels.js
*/
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.dirname(__dirname);
const P = require(path.join(ROOT, 'games/makalee/physics.js'));
const S = require(path.join(ROOT, 'scripts/solve_makalee.js'));

const LEVELS = require(path.join(ROOT, 'games/makalee/levels.js'));
const WRITE = process.argv.includes('--write');

function hpSum(a) { let n = 0; for (const v of a) n += Math.max(0, v); return n; }

/* Is a jar inside a brick? Its centre inside the rectangle means the stone
   hits the brick first, every time. */
function insideBlock(t, blocks) {
  for (const b of blocks || []) {
    if (t.x > b.x && t.x < b.x + b.w && t.y > b.y && t.y < b.y + b.h) return b;
  }
  return null;
}

const rows = [];
for (const lv of LEVELS) {
  const level = JSON.parse(JSON.stringify(lv));
  const notes = [];

  /* 1. a jar inside a wall is unreachable: put it beside the wall */
  for (const t of level.targets) {
    const b = insideBlock(t, level.blocks);
    if (!b) continue;
    const clearRight = b.x + b.w + t.r + 6;
    const clearLeft = b.x - t.r - 6;
    t.x = (level.w - clearRight > clearRight) ? clearRight : clearLeft;
    notes.push('jar moved out of the wall -> x=' + Math.round(t.x));
  }

  /* 2. the measured ceiling, then the stars from it */
  let r = S.solve(level, level.ammo);
  if (r.used === null) { rows.push({ n: level.n, bad: 'not solvable', notes }); continue; }
  const par0 = level.par;
  level.par = r.used;
  if (level.ammo < r.used + 1) { level.ammo = r.used + 1; notes.push('ammo ' + lv.ammo + '->' + level.ammo); }

  /* 3. a level a random shot wins is not a puzzle */
  let rnd = S.randomWinRate(level, 240);
  if (rnd > 0.5) {
    for (const rr of [30, 28]) {
      level.targets.forEach(t => { if (t.kind !== 'zir') t.r = rr; });
      const again = S.solve(level, level.ammo);
      if (again.used !== null) { level.par = again.used; r = again; }
      rnd = S.randomWinRate(level, 240);
      if (rnd <= 0.45) { notes.push('jar radius -> ' + rr + ' (random win ' + (rnd * 100).toFixed(0) + '%)'); break; }
    }
  }
  /* Still a coin toss: put a wall in front of the jar, so a hit has to be
     lobbed over it. If that makes the level unsolvable, take it back out. */
  if (rnd > 0.5) {
    const first = level.targets[0];
    const wall = { x: Math.max(360, Math.round(first.x - 130)), y: 620, w: 58, h: 180, kind: 'brick' };
    level.blocks = (level.blocks || []).concat([wall]);
    const again = S.solve(level, level.ammo);
    const rnd2 = again.used === null ? 1 : S.randomWinRate(level, 240);
    if (again.used !== null && rnd2 <= 0.45) {
      level.par = again.used;
      if (level.ammo < again.used + 1) level.ammo = again.used + 1;
      rnd = rnd2;
      notes.push('wall in front (random win ' + (rnd2 * 100).toFixed(0) + '%)');
    } else {
      level.blocks = level.blocks.filter(b => b !== wall);
      notes.push('wall tried, reverted');
    }
  }
  rows.push({ n: level.n, par0, par: level.par, ammo: level.ammo, rnd, notes, level });
}

console.log('n    par  ->  measured  ammo  random-win  notes');
for (const r of rows) {
  if (r.bad) { console.log(String(r.n).padEnd(5) + 'NOT SOLVABLE  ' + r.notes.join('; ')); continue; }
  console.log(String(r.n).padEnd(5) + String(r.par0).padEnd(5) + '->  ' + String(r.par).padEnd(10) +
    String(r.ammo).padEnd(6) + (r.rnd * 100).toFixed(0).padStart(3) + '%        ' + r.notes.join('; '));
}
const bad = rows.filter(r => r.bad);
const lucky = rows.filter(r => !r.bad && r.rnd > 0.5);
const changed = rows.filter(r => !r.bad && r.par !== r.par0);
console.log('\nlevels: ' + rows.length + '   not solvable: ' + bad.length +
  '   random-win still over 50%: ' + lucky.length + (lucky.length ? ' (' + lucky.map(r => r.n).join(',') + ')' : ''));
console.log('par changed by measurement: ' + changed.length + '/' + rows.length);

if (!WRITE) process.exit(bad.length || lucky.length ? 1 : 0);

const body = rows.map(r => '  ' + JSON.stringify({
  w: r.level.w, par: r.level.par, ammo: r.level.ammo,
  targets: r.level.targets, blocks: r.level.blocks, n: r.level.n
})).join(',\n');
const out = '/* قُلّة (MAKALEE) — the 60 levels.\n' +
  '   Generated by scripts/gen_makalee_levels.js. `par` is the fewest shots the\n' +
  '   solver took on the page\'s own engine, and `ammo` is par plus slack, so a\n' +
  '   level is never unwinnable and never won by a random shot.\n' +
  '   World: ground at y=800, slingshot at (150, 690), sky above.\n' +
  '   Do not hand-edit: change the generator and re-run it. */\n' +
  '(function (root, factory) {\n' +
  '  if (typeof module === "object" && module.exports) module.exports = factory();\n' +
  '  else root.MK_LEVELS = factory();\n' +
  '})(typeof self !== "undefined" ? self : this, function () {\n' +
  '  "use strict";\n  return [\n' + body + '\n  ];\n});\n';
fs.writeFileSync(path.join(ROOT, 'games/makalee/levels.js'), out);
console.log('\nwrote games/makalee/levels.js with ' + rows.length + ' levels');
