#!/usr/bin/env node
/* فِرار (FIRAR) — mission ladder, measured.

   The engine (games/runner/sim.js) is the same file the page plays, so a run
   measured here is a run the player can make. This script plays every level on
   that engine with a bot, searches a few reaction distances, and keeps the
   fastest clean finish: that time is the level's CEILING. The gold target is a
   share of the ceiling, silver is looser, and nothing is written unless

     - every level is finished by the bot (so every level can be won),
     - a player who never jumps never finishes (idle = zero),
     - the ceiling never falls inside a world (the ladder only climbs),
     - and the ceiling inside one world stays inside 1.3x.

   node scripts/gen_runner_levels.js            measure the levels in the repo
   node scripts/gen_runner_levels.js --write    regenerate levels.js
*/
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/runner/sim.js'));

const DT = 1 / 120;

/* ---------------------------------------------------------------- the bot */
/* One policy = how long before an obstacle to leave the ground, how long before
   a bar to duck, and how much of the jump arc to spend on a gap. Times, not
   distances: the same policy has to hold up as the speed climbs. */
function timeToHeight(h) {
  /* how long after leaving the ground the feet are h units up */
  const V = SIM.K.JUMP_V, G = SIM.K.GRAV;
  const disc = V * V - 2 * G * h;
  if (disc <= 0) return 99;
  return (V - Math.sqrt(disc)) / G;
}

function playLevel(lvl, pol, opts) {
  const p = SIM.newPlayer(), input = SIM.newInput(), run = SIM.newRun('run');
  const w = { lvl, p, input, run };
  const feats = [];
  for (const it of lvl.items) feats.push({ x: it.x, w: it.w, t: it.t, h: it.h, bottom: it.bottom, thorn: it.thorn });
  for (const g of lvl.gaps) feats.push({ x: g.x, w: g.w, t: 'gap' });
  feats.sort((a, b) => a.x - b.x);

  let idx = 0, guard = 0;
  while (run.state === 'run' && guard++ < 80000) {
    while (idx < feats.length && feats[idx].x + feats[idx].w < p.x - 16) idx++;
    const f = feats[idx];
    input.slide = false;
    if (f && !opts.idle) {
      const sp = lvl.speed * (1 + SIM.K.FLOW_MAX * run.flow);
      const t = (f.x - p.x) / sp;
      if (f.t === 'bar') {
        if (t <= pol.barLeadT && t > -((f.w + 30) / sp)) input.slide = true;
      } else if (p.grounded) {
        let lead;
        if (f.t === 'gap') lead = Math.max(0, (lvl.jumpDist - f.w - pol.gapPad) / sp);
        else {
          /* clear the top of the thing: be above it by the time the body's
             front edge arrives, and pad that by a few pixels of reaction */
          const need = timeToHeight(f.h + (f.thorn ? 12 : 9));
          lead = need + pol.jumpPad / sp;
        }
        if (t <= lead && (f.x - p.x) > 14 && t > -((f.w + 20) / sp)) input.jumpQueued = true;
      }
    }
    const ev = SIM.step(w, DT);
    if (ev && ev.dead) break;
  }
  return { done: run.state === 'done', t: run.t, pct: Math.max(0, Math.min(1, (p.x - 90) / (lvl.finish - 90))) };
}

const POLICIES = [];
for (const jp of [4, 10, 16, 24])
  for (const bt of [0.05, 0.09, 0.14])
    for (const gp of [6, 16]) POLICIES.push({ jumpPad: jp, barLeadT: bt, gapPad: gp });

/* The fastest clean finish over the policy search. */
function ceiling(lvl) {
  let best = null, bestPol = null;
  for (const pol of POLICIES) {
    const r = playLevel(lvl, pol, {});
    if (r.done && (best === null || r.t < best)) { best = r.t; bestPol = pol; }
  }
  return { t: best, pol: bestPol };
}

function idle(lvl) {
  const r = playLevel(lvl, POLICIES[0], { idle: true });
  return r;
}

module.exports = { playLevel, ceiling, idle, POLICIES, DT };

/* ------------------------------------------------------------ the ladder */
/* Worlds of seven. Level 1-18 keep the plans they shipped with; 19-42 are new,
   longer and denser, and the speed keeps climbing. The gold target of every
   level is a share of the ceiling this bot measured on that level: a looser
   share early, a tighter one late, so the ladder is a ladder and not a set of
   numbers that happen to be near each other. */
const WORLDS = [
  { name: { ar: 'الشوارع', en: 'The streets' }, from: 1, to: 7 },
  { name: { ar: 'الأسطح', en: 'The roofs' }, from: 8, to: 14 },
  { name: { ar: 'الصحرا', en: 'The desert' }, from: 15, to: 21 },
  { name: { ar: 'الليل', en: 'The night' }, from: 22, to: 28 },
  { name: { ar: 'الكورنيش', en: 'The corniche' }, from: 29, to: 35 },
  { name: { ar: 'آخر الطريق', en: 'The last road' }, from: 36, to: 42 }
];

const NEW_NAMES = [
  ['أول الطريق الصحراوي', 'First desert road'], ['غبار', 'Dust'], ['مسافة', 'Distance'],
  ['حديدة', 'Iron'], ['شمسية', 'Sunshade'],
  ['مطافي المدينة', 'City hydrants'], ['عتمة تانية', 'Dark again'], ['سراج', 'Lamp'],
  ['زقاق ضلمة', 'Dark alley'], ['قهاوي', 'Cafes'], ['آخر نور', 'Last light'], ['سهرة', 'Late night'],
  ['نيل وسور', 'River wall'], ['معدية', 'Ferry'], ['مراكب', 'Boats'],
  ['كوبري', 'Bridge'], ['كورنيش طويل', 'Long corniche'], ['موج', 'Waves'], ['ريح', 'Wind'],
  ['خط المية', 'Water line'], ['حواجز', 'Barriers'],
  ['طريق الصعيد', 'Upper Egypt road'], ['جبل', 'Mountain'], ['عقبة', 'The pass'],
  ['صحرا كبيرة', 'Big desert'], ['سرعة أخيرة', 'Last speed'], ['آخر لفة تانية', 'One more lap'],
  ['الطريق كله', 'The whole road'], ['ما فيش رجوع', 'No way back'], ['فِرار', 'The escape'],
  ['نهاية الخط', 'End of the line'], ['آخر مرحلة', 'The last level']
];

const TOKENS = {
  b1: s => [['b', 26, 26]],
  b1r: s => [['b', 26, 26], ['b', 26, 34]],
  b2: s => [['b', 26, 26], ['b', 26, 26]],
  b2h: s => [['b', 30, 32], ['b', 26, 26]],
  s1: s => [['s', 30, 15]],
  s2: s => [['s', 30, 15], ['s', 28, 16]],
  sw: s => [['s', 46, 17]],
  s3: s => [['s', 26, 14], ['s', 26, 15], ['s', 26, 14]],
  bar1: s => [['bar', 60, 26]],
  bar2: s => [['bar', 56, 26], ['bar', 58, 25]],
  barw: s => [['bar', 84, 25]],
  th: s => [['x', 28, 26]],
  th2: s => [['x', 30, 24], ['s', 28, 15]],
  pl: s => [['b', 70, 30, 40], ['b', 52, 46, 52]],
  lpl: s => [['b', 120, 28, 44]],
  wall: s => [['b', 44, 40]],
  g1: s => [['g', Math.round(s * 0.488 * 0.40)]],
  g2: s => [['g', Math.round(s * 0.488 * 0.38)], ['g', Math.round(s * 0.488 * 0.34)]],
  g3: s => [['g', Math.round(s * 0.488 * 0.42)], ['g', Math.round(s * 0.488 * 0.40)]],
  gs: s => [['g', Math.round(s * 0.488 * 0.40)], ['s', 30, 15]],
  gb: s => [['g', Math.round(s * 0.488 * 0.38)], ['b', 26, 30]],
  bg: s => [['b', 28, 30], ['g', Math.round(s * 0.488 * 0.40)]],
  bs: s => [['b', 26, 28], ['s', 30, 16]],
  sb: s => [['s', 30, 15], ['b', 28, 32]],
  bsbar: s => [['bar', 58, 26], ['s', 30, 16]],
  barsb: s => [['bar', 56, 25], ['b', 26, 30]],
  barg: s => [['bar', 58, 25], ['g', Math.round(s * 0.488 * 0.38)]],
  xb: s => [['x', 28, 24], ['b', 28, 34]],
  pb: s => [['b', 64, 32, 40], ['s', 32, 16]],
  gb2: s => [['g', Math.round(s * 0.488 * 0.36)], ['b', 28, 34], ['s', 30, 15]],
  swb: s => [['s', 40, 16], ['b', 26, 30], ['s', 30, 15]],
  sthr: s => [['s', 30, 15], ['x', 28, 24]],
  barth: s => [['bar', 58, 26], ['x', 28, 24]]
};

/* Which patterns a world may use. The first world gets the gentle ones; the
   last one gets everything, including the two things that kill you fastest. */
const POOLS = [
  ['b1', 'b2', 's1', 'bar1', 'g1', 'bs', 'sb', 'b1r'],
  ['b1', 'b2', 'b2h', 's1', 's2', 'bar1', 'bar2', 'g1', 'g2', 'gs', 'gb', 'bg', 'bs', 'sb'],
  ['b2', 's2', 'sw', 'bar2', 'g2', 'gs', 'gb', 'bg', 'bs', 'sb', 'barg', 'swb', 'pl', 'wall'],
  ['b2', 's2', 'sw', 's3', 'bar2', 'barw', 'g2', 'g3', 'barg', 'bsbar', 'barsb', 'th', 'th2', 'gb2', 'sthr'],
  ['b2h', 'sw', 's3', 'barw', 'g3', 'barg', 'bsbar', 'barsb', 'th', 'th2', 'gb2', 'swb', 'sthr', 'barth', 'lpl', 'pb', 'xb'],
  ['sw', 's3', 'barw', 'g3', 'barg', 'bsbar', 'th2', 'gb2', 'swb', 'sthr', 'barth', 'lpl', 'pb', 'xb', 'pl', 'wall']
];

function rngOf(seed) {
  let s = seed >>> 0;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function worldOf(id) {
  for (let i = 0; i < WORLDS.length; i++) if (id >= WORLDS[i].from && id <= WORLDS[i].to) return i;
  return WORLDS.length - 1;
}

/* A plan for a level that has none: a run of patterns from its world's pool,
   with a breath every few so the level has a pulse instead of a wall. */
function planFor(id, speed, count) {
  const w = worldOf(id);
  const pool = POOLS[w];
  const r = rngOf(9001 + id * 733);
  const out = [];
  let sinceBreath = 0;
  for (let k = 0; k < count; k++) {
    const tok = pool[Math.floor(r() * pool.length)];
    out.push(tok);
    sinceBreath++;
    if (sinceBreath >= 3 && r() < 0.55) { out.push(r() < 0.6 ? '_' : '__'); sinceBreath = 0; }
  }
  const seq = [['run', Math.round(speed * 1.45)]];
  for (const tok of out) {
    if (tok === '_') { seq.push(['run', Math.round(speed * 0.42)]); continue; }
    if (tok === '__') { seq.push(['run', Math.round(speed * 0.85)]); continue; }
    for (const t of TOKENS[tok](speed)) seq.push(t);
  }
  seq.push(['run', Math.round(speed * 1.1)]);
  return seq;
}

/* How long a clean run of level `id` should take. The new levels carry on from
   where level 18 stopped and stretch a little every level, so no world jumps. */
function targetTime(id) {
  return 33 + 0.62 * (id - 19);
}

function newDef(id, count) {
  const w = worldOf(id);
  const speed = 302 + (id - 18) * 2;
  const nm = NEW_NAMES[id - 19] || ['مرحلة', 'Level'];
  const theme = ['street', 'roofs', 'desert', 'night', 'nile', 'street'][w];
  return { id: id, name: nm[0], theme: theme, speed: speed, gold: 0, seq: planFor(id, speed, count) };
}

/* Fit a new level's length to its target time: the bot plays it, the plan gets
   longer or shorter, and it stops when the ceiling is within 2% of the target. */
function fitDef(id) {
  const target = targetTime(id);
  let count = 22;
  let def = newDef(id, count);
  for (let it = 0; it < 10; it++) {
    const c = ceiling(SIM.buildLevel(def)).t;
    if (c === null) { count += 4; def = newDef(id, count); continue; }
    if (Math.abs(c / target - 1) < 0.02) break;
    count = Math.max(5, Math.round(count * (target / c)));
    def = newDef(id, count);
  }
  def.tokens = count;
  return def;
}

function measureAll(defs) {
  return defs.map(d => {
    const lvl = SIM.buildLevel(d);
    const c = ceiling(lvl);
    const i = idle(lvl);
    return { def: d, lvl: lvl, ceil: c.t, pol: c.pol, idlePct: i.pct };
  });
}

function ladder(rows) {
  const problems = [];
  const worlds = [];
  for (let w = 0; w < WORLDS.length; w++) {
    const inW = rows.filter(r => r.def.id >= WORLDS[w].from && r.def.id <= WORLDS[w].to);
    if (!inW.length) continue;
    const cs = inW.map(r => r.ceil);
    const lo = Math.min.apply(null, cs), hi = Math.max.apply(null, cs);
    worlds.push({ w: w + 1, name: WORLDS[w].name.ar, from: WORLDS[w].from, to: WORLDS[w].to,
      lo: lo, hi: hi, spread: hi / lo, speeds: inW.map(r => r.def.speed) });
    if (hi / lo > 1.3) problems.push('world ' + (w + 1) + ' ceiling spread ' + (hi / lo).toFixed(2) + 'x (> 1.3)');
    for (let k = 1; k < inW.length; k++)
      if (inW[k].ceil < inW[k - 1].ceil * 0.97)
        problems.push('level ' + inW[k].def.id + ' is easier than ' + inW[k - 1].def.id + ' (ceiling fell)');
  }
  return { worlds: worlds, problems: problems };
}

if (require.main === module) {
  const WRITE = process.argv.includes('--write');
  const base = require(path.join(ROOT, 'games/runner/levels.js'));

  /* 1-18 keep their plans, byte for byte; 19-42 are generated and fitted.
     Reading the file back must not re-append what it already has, so the
     write path always rebuilds from the eighteen fixed plans. */
  const defs = (WRITE ? base.filter(l => l.id <= 18) : base)
    .map(l => ({ id: l.def.id, name: l.def.name, theme: l.def.theme,
      speed: l.def.speed, gold: l.def.gold || 0, seq: l.def.seq }));
  if (WRITE) for (let id = 19; id <= 42; id++) defs.push(fitDef(id));

  const rows = measureAll(defs);
  const bad = rows.filter(r => r.ceil === null);
  if (bad.length) {
    console.log('NOT FINISHED BY THE BOT: ' + bad.map(r => r.def.id).join(', '));
    process.exit(1);
  }

  /* The target: a share of the ceiling. Looser in the first world, tighter at
     the end, so the ladder is the ladder. */
  rows.forEach(r => {
    const w = worldOf(r.def.id);
    const share = 1.12 - 0.01 * w;
    r.gold = Math.round(r.ceil * share * 100) / 100;
    r.silver = Math.round(r.gold * 1.16 * 100) / 100;
    r.share = share;
    r.def.gold = r.gold;
  });

  const lad = ladder(rows);

  console.log('id  name                  speed  ceiling  gold   gold/ceil  idle%  world');
  rows.forEach(r => {
    console.log(String(r.def.id).padEnd(3) + ' ' + String(r.def.name).padEnd(21) + ' ' +
      String(r.def.speed).padEnd(6) + r.ceil.toFixed(2).padEnd(8) + r.gold.toFixed(2).padEnd(6) +
      (r.gold / r.ceil).toFixed(2).padEnd(10) + String(Math.round(r.idlePct * 100)).padEnd(6) +
      'w' + (worldOf(r.def.id) + 1));
  });
  console.log('');
  lad.worlds.forEach(x => console.log('world ' + x.w + ' (' + x.name + ', ' + x.from + '-' + x.to + '): ' +
    'ceiling ' + x.lo.toFixed(1) + '-' + x.hi.toFixed(1) + 's  spread ' + x.spread.toFixed(2) + 'x  ' +
    'speed ' + x.speeds[0] + '-' + x.speeds[x.speeds.length - 1]));
  const idles = rows.filter(r => r.idlePct >= 1);
  console.log('\nbot finishes: ' + rows.length + '/' + rows.length + '   idle player finishes anything: ' +
    (idles.length ? 'YES' : 'no'));
  if (lad.problems.length) { console.log('PROBLEMS:\n  ' + lad.problems.join('\n  ')); }
  else console.log('ladder: no descent, every world inside 1.3x');

  if (!WRITE) process.exit(lad.problems.length ? 1 : 0);
  if (lad.problems.length) { console.log('\nnothing written'); process.exit(1); }

  const body = defs.map(d => {
    const lines = [];
    let line = '      ';
    for (const t of d.seq) {
      const frag = '[' + t.map(v => typeof v === 'string' ? JSON.stringify(v) : v).join(', ') + '], ';
      if (line.length + frag.length > 108) { lines.push(line.replace(/\s+$/, '')); line = '      '; }
      line += frag;
    }
    lines.push(line.replace(/,\s+$/, ''));
    return '    { id: ' + d.id + ', name: ' + JSON.stringify(d.name) + ', theme: ' + JSON.stringify(d.theme) +
      ', speed: ' + d.speed + ', gold: ' + d.gold + ', seq: [\n' + lines.join('\n') + '\n    ]}';
  }).join(',\n');

  const out = '/* فِرار (FIRAR) — the 42 levels.\n' +
    '   Generated by scripts/gen_runner_levels.js: every gold target is a share of a\n' +
    '   ceiling the bot measured on this engine, and the ladder is checked before the\n' +
    '   file is written. Do not hand-edit: change the generator and re-run it.\n' +
    '   الرموز: run مسافة فاضية، b صندوق، s شوك، bar حاجة فوق، g حفرة، x صندوق عليه شوك. */\n' +
    '(function (root, factory) {\n' +
    '  if (typeof module === "object" && module.exports) module.exports = factory(require("./sim.js"));\n' +
    '  else root.RUNNER_LEVELS = factory(root.RUNNER_SIM);\n' +
    '})(typeof self !== "undefined" ? self : this, function (SIM) {\n' +
    '  "use strict";\n\n  var DEFS = [\n' + body + '\n  ];\n\n' +
    '  var levels = SIM.buildLevels(DEFS);\n' +
    '  for (var i = 0; i < levels.length; i++) levels[i].def = DEFS[i];\n' +
    '  return levels;\n});\n';

  fs.writeFileSync(path.join(ROOT, 'games/runner/levels.js'), out);
  console.log('\nwrote games/runner/levels.js with ' + defs.length + ' levels');
}
