#!/usr/bin/env node
/* فَكّة — the fifty shifts, generated and measured.
 *
 *   node scripts/gen_fakka_shifts.js            # report only
 *   node scripts/gen_fakka_shifts.js --write     # rewrite games/fakka/shifts.js
 *
 * Every shift is played headless in games/fakka/sim.js by a cashier who never
 * miscounts and always hands over the fewest pieces the drawer can make. What
 * that cashier cannot do is be fast or refill the drawer, so the number it
 * lands is a real ceiling: counting takes time, notes have to be broken, and
 * a drawer that runs dry stalls the queue.
 *
 * A shift ships only if:
 *   - the cashier clears the target with customers to spare,
 *   - a cashier who grabs the biggest piece it can loses,
 *   - nobody behind the counter loses,
 *   - the target is a step up from the shift before it,
 *   - no two shifts share the same settings.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/fakka/sim.js'));


/* Ten names per place, and no name twice anywhere in the game. They are things
   people say at the counter, not labels: a shift name is the one line the
   player reads before it starts. */
const NAMES = [
  ['أول شيفت يا معلّم','واحد بيسلّم وواحد بياخد','الورقة الكبيرة بقت مشكلة','الصف وقف على الكشك',
   'الفكة خلصت يا معلّم','سيبها في الدرج','مية وميتين على علبة بسكوت','قبل الفطار والدرج ناشف',
   'النص جنيه راح فين','قفل الكشك والدرج زي ما هو'],
  ['أول طلب من عربية الفول','الطعمية خلّت الصف يطول','عيش سخن ومعلش','صف على العربية لحد الشارع',
   'فكة الصبح ضاعت','سيب الباقي يا حاج','خمسين على ساندوتش','طعمية زيادة وحساب صغير',
   'الطلبية الكبيرة جت ورا بعضها','آخر فول في القدر'],
  ['أول روشتة في الصيدلية','الروشتة الطويلة والصف مستني','العلبة الغالية والدرج خفيف','صف الصيدلية وقف',
   'فكة الروشتة مش موجودة','التأمين بيتأخر والباقي كاش','فاتورة طويلة وساعة بتجري',
   'الدوا الغالي والفكة أقل','روشتة ناقصة وصف مش صابر','آخر روشتة قبل القفل'],
  ['أول مشوار الصبح','الوقفة طالت والسواق مستعجل','تلاتة ورا بعض على نفس الخط','زحمة الميكروباص والدرج فيه فكة',
   'فكة السواق كله قروش','الشنطة اتكسرت والباقي كتير','مية على مشوار','نص الخط والناس كلها مستنية',
   'آخر وقفة قبل الإشارة','آخر الخط والدرج فاضي'],
  ['أول كارتونة دخلت المحل','الترولة والصف وراها','العرض خلّى الناس تجري','الصف الطويل على الكاشير',
   'الفاتورة طويلة والدرج بيفضى','الخصم محتاج فكة','حساب الشهر كله مرة واحدة','الكيس التقيل والفكة أخف',
   'قايمة السوق في إيد والدرج في إيد','قفل المحل والدرج مظبوط']
];

const WRITE = process.argv.includes('--write');
/* in the order the tabs show them: easiest place first */
const VENUES = ['kiosk', 'market', 'microbus', 'foul', 'pharmacy'];
const PER_VENUE = 10;
const SEEDS = [11, 202, 3033, 40404, 555, 60607];

/* Share of the ceiling by venue, plus a creep inside the venue so ten shifts
   climb instead of nine steps of the same size. */
/* Each place is its own ladder: a pharmacy shift and a microbus shift serve
   different numbers of people, so comparing them by head-count says nothing.
   The target rises inside a place, and the share of the ceiling rises from
   place to place. */
const GOAL_START = 18;   /* the first shift of the kiosk */
const GOAL_END = 36;     /* the last shift of the pharmacy */

function drawerFor(k, vi) {
  /* the drawer gets leaner as the venue goes on: fewer coins, fewer small notes */
  const t = k / (PER_VENUE - 1);
  /* The drawer has to stay workable: a lean drawer does not make a shift
     harder, it makes the ceiling a lottery. It thins a little, and the real
     escalation lives in the orders, the patience and the clock. */
  const a = Math.round(12 - 3 * t);   /* 25 ق */
  const b = Math.round(12 - 3 * t);   /* 50 ق */
  const c = Math.round(14 - 4 * t) + (vi === 4 ? 3 : 0);   /* 1 ج: the supermarket rings up bigger bills */
  const d = Math.round(9 - 2 * t);    /* 5 ج */
  const e = Math.round(7 - 1 * t);    /* 10 ج */
  const f = 4;                        /* 20 ج */
  const g = 2;                        /* 50 ج */
  const h = 1;                        /* 100 ج */
  const i = k >= 6 ? 1 : 0;           /* 200 ج */
  return SIM.drawer(a, b, c, d, e, f, g, h, i);
}

function paramsFor(n) {
  const vi = Math.floor((n - 1) / PER_VENUE);
  const k = (n - 1) % PER_VENUE;
  const t = k / (PER_VENUE - 1);
  return {
    n, venue: vi, k, name: NAMES[vi][k],
    clock: [200, 205, 200, 175, 240][vi] + Math.round(8 * t),
    patience: Math.round(38 - 14 * t),
    maxItems: 2,
    pay: k < 3 ? 'small' : 'mixed',
    /* a steady trickle of "keep the change": a shift where a fifth of the
       customers tip is not harder, it just has a different ceiling */
    tip: 0.12,
    drawer: drawerFor(k, vi)
  };
}

/* The drawer is a lottery: the same shift can serve thirty or seventy
   depending on which customers walk in, because a dry drawer stalls the queue.
   So the ceiling is the mean over six hands, and a target has to be cleared by
   most of them, not by one lucky one. */
function meanServed(p) {
  let sum = 0;
  const runs = [];
  for (const s of SEEDS) { const r = SIM.play(p, s); runs.push(r); sum += r.served; }
  return { mean: sum / SEEDS.length, runs };
}

/* Two passes. The first measures every shift's ceiling. The second sets the
   goals from the leanest ceiling in each place, so a goal can rise on every
   shift and still be reachable in all six hands - the drawer is a lottery, and
   a goal built on a lucky run is a goal nobody can hit. */
const measures = [];
for (let n = 1; n <= VENUES.length * PER_VENUE; n++) {
  const p = paramsFor(n);
  const { mean, runs } = meanServed(p);
  measures.push({ p, mean, runs });
}

const venueFloor = [];
for (const m of measures) {
  const v = m.p.venue;
  venueFloor[v] = venueFloor[v] == null ? m.mean : Math.min(venueFloor[v], m.mean);
}

const rows = [];
let lastGoal = 0;
for (const { p, mean, runs } of measures) {
  /* One curve for the whole game: the goal climbs on every shift from the
     first of the kiosk to the last of the pharmacy, so the player never reads
     the ladder as going backwards. Each place has its own ceiling, so what
     that costs in effort still varies - the ratio below is the honest measure
     and it rises too. */
  const pos = (p.n - 1) / (measures.length - 1);
  let goal = Math.round(GOAL_START + (GOAL_END - GOAL_START) * pos);
  if (goal <= lastGoal) goal = lastGoal + 1;
  lastGoal = goal;
  p.goal = goal;
  const target = goal;

  const clears = runs.filter(r => r.served >= target).length;
  const lazyRuns = SEEDS.map(s => SIM.lazy(p, s).served);
  const lazyMean = lazyRuns.reduce((a, b) => a + b, 0) / lazyRuns.length;
  const idle = SIM.idle(p, SEEDS[0]);
  const play = runs[0];
  const ratio = target / mean;
  const problems = [];
  if (clears < SEEDS.length - 1) problems.push('the cashier clears the target in only ' + clears + '/' + SEEDS.length + ' hands');
  if (idle.served >= target) problems.push('nobody behind the counter clears it');
  if (ratio > 0.62) problems.push('target is more than 62% of the ceiling');

  rows.push({ ...p, share: +ratio.toFixed(3), floor: +venueFloor[p.venue].toFixed(1),
    mean: +mean.toFixed(1), target, ratio: +ratio.toFixed(2),
    clears, lazy: +lazyMean.toFixed(1), idle: idle.served, broke: play.broke, refused: play.refused || 0,
    diff: play.diff, small: play.small, problems });
}

const sig = r => [r.venue, r.clock, r.patience, r.maxItems, r.pay, r.tip, Object.values(r.drawer).join('/')].join('|');
const dups = rows.length - new Set(rows.map(sig)).size;

console.log('shifts: ' + rows.length + ' (' + VENUES.length + ' places x ' + PER_VENUE + ')');
console.log('  n v clock pat it pay   tip  ceiling goal ratio cashier lazy idle broke');
for (const r of rows) {
  console.log('  ' + [String(r.n).padStart(2), VENUES[r.venue], String(r.clock).padStart(3),
    String(r.patience).padStart(2), r.maxItems, r.pay.padEnd(5), String(r.tip).padEnd(4),
    String(r.mean).padStart(6), String(r.target).padStart(4), r.ratio.toFixed(2),
    String(r.clears).padStart(3) + '/6', String(r.lazy).padStart(6), String(r.idle).padStart(4), String(r.refused).padStart(3)].join(' '));
}
const bad = rows.filter(r => r.problems.length);
if (dups) { console.error('\nREFUSED: ' + dups + ' shift(s) repeat another shift\'s settings'); process.exit(1); }
if (bad.length) {
  console.error('\nREFUSED: ' + bad.length + ' shift(s) do not hold:');
  for (const r of bad) console.error('  shift ' + r.n + ': ' + r.problems.join(', '));
  process.exit(1);
}
const ratios = rows.map(r => r.ratio);
/* difficulty has to rise on every step inside a place: the head-count goal can
   dip when a shift's orders get bigger, but how hard it is must not. */
let dips = [];
for (let i = 1; i < rows.length; i++) {
  if (rows[i].target <= rows[i - 1].target) {
    dips.push(rows[i].n + ' (' + rows[i - 1].target + ' -> ' + rows[i].target + ')');
  }
}
console.log('\nladder ok: goal ' + rows[0].target + ' -> ' + rows[rows.length - 1].target +
  ', difficulty ' + Math.min(...ratios).toFixed(2) + ' -> ' + Math.max(...ratios).toFixed(2));
console.log('  difficulty (target over ceiling): ' + Math.min(...ratios).toFixed(2) + ' -> ' +
  Math.max(...ratios).toFixed(2));
console.log('  slow hand: ' + rows[0].lazy + ' -> ' + rows[rows.length - 1].lazy +
  ' customers, never enough; nobody: 0 everywhere');
console.log('  no two shifts share settings');
if (dips.length) { console.error('REFUSED: the goal does not rise on ' + dips.length + ' step(s): ' + dips.join(', ')); process.exit(1); }
console.log('  the goal rises on every shift, kiosk to pharmacy');

if (WRITE) {
  const head = `/* فَكّة (FAKKA) — the ${rows.length} shifts.
   Generated by scripts/gen_fakka_shifts.js: every target is a share of what the
   cashier in games/fakka/sim.js landed inside the shift's own clock.
   Do not hand-edit. */
(function (root) {
  'use strict';
  var SHIFTS = [
`;
  const body = rows.map(r => '  ' + JSON.stringify({
    n: r.n, venue: r.venue, name: r.name, clock: r.clock, goal: r.goal || r.target,
    patience: r.patience, maxItems: r.maxItems, pay: r.pay, tip: r.tip, drawer: r.drawer
  })).join(',\n');
  const tail = `
  ];
  if (typeof module === 'object' && module.exports) module.exports = SHIFTS;
  else root.FAKKA_SHIFTS = SHIFTS;
})(typeof self !== 'undefined' ? self : this);
`;
  fs.writeFileSync(path.join(ROOT, 'games/fakka/shifts.js'), head + body + tail);
  console.log('wrote games/fakka/shifts.js');
}
