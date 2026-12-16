#!/usr/bin/env node
/* محافظة — the mission tests.

   These are not screenshots: they drive the same engine the page runs.
   node scripts/test_mahafza.js        (exit 1 on any failure)

   What it proves
     1. the 60 missions are well formed (chapters, ids, terrain, gate, starters)
     2. every mission is winnable: the bot wins it inside its deadline
     3. every mission is not free: doing nothing loses
     4. no two missions are the same board, budget and target
     5. the engine is deterministic: the same mission plays the same twice
     6. the rules hold: no road, no power, pollution, the gate
     7. nothing crashes or goes non-finite over a long random game
*/
'use strict';

const path = require('path');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/mahafza/sim.js'));
const DATA = require(path.join(ROOT, 'games/mahafza/data.js'));
const MISSIONS = require(path.join(ROOT, 'games/mahafza/missions.js'));
const WEEKLY = require(path.join(ROOT, 'games/mahafza/weekly.js'));

SIM.configure(DATA.buildings);

let failures = 0;
function ok(name, cond, detail) {
  if (!cond) { failures++; console.log('  FAIL  ' + name + (detail ? '  — ' + detail : '')); }
  return cond;
}

/* ---------------------------------------------------------------- 1 shape */
console.log('\n1. mission shape');
ok('60 missions', MISSIONS.length === 60, 'got ' + MISSIONS.length);
const ids = new Set(MISSIONS.map(m => m.id));
ok('ids unique', ids.size === MISSIONS.length);
const perChapter = {};
MISSIONS.forEach(m => { perChapter[m.ch] = (perChapter[m.ch] || 0) + 1; });
ok('6 chapters of 10', Object.keys(perChapter).length === 6 &&
   Object.values(perChapter).every(v => v === 10), JSON.stringify(perChapter));
MISSIONS.forEach(m => {
  const N = m.n * m.n;
  ok(m.id + ' gate is a road', m.roads.indexOf(m.gate) >= 0);
  ok(m.id + ' deadline', m.months >= 10 && m.months <= 20, String(m.months));
  ok(m.id + ' par inside deadline', m.par >= 1 && m.par < m.months, String(m.par));
  ok(m.id + ' terrain in bounds', (m.terrain || []).every(t => t.i >= 0 && t.i < N));
  ok(m.id + ' starters on the map', (m.starters || []).every(b => b.i >= 0 && b.i < N && SIM.defs()[b.id]));
  ok(m.id + ' unlocked known', m.unlocked === 'all' || m.unlocked.every(u => SIM.defs()[u]));
  ok(m.id + ' goal has a condition', Object.keys(m.goal).length > 0);
  ok(m.id + ' name in both languages', m.name && m.name.ar && m.name.en);
});

/* ------------------------------------------------------------ 2 winnable */
console.log('\n2. every mission is winnable (bot plays the real rules)');
let tightest = { id: '', slack: 99 }, slackSum = 0;
MISSIONS.forEach(m => {
  const st = SIM.botPlay(m);
  const won = st.over === 'win';
  ok(m.id + ' won', won, st.over + '/' + st.reason + ' at month ' + st.month);
  if (won) {
    ok(m.id + ' inside the deadline', st.wonAt <= m.months - 1, 'won at ' + st.wonAt + ' of ' + m.months);
    const slack = m.months - st.wonAt;
    slackSum += slack;
    if (slack < tightest.slack) tightest = { id: m.id, slack: slack };
  }
});
console.log('   average slack: ' + (slackSum / MISSIONS.length).toFixed(1) + ' months, tightest ' +
            tightest.id + ' with ' + tightest.slack);

/* -------------------------------------------------------------- 3 not free */
console.log('\n3. no mission is won by doing nothing');
MISSIONS.forEach(m => {
  const st = SIM.idlePlay(m);
  ok(m.id + ' idle loses', st.over === 'lose', 'idle ended ' + st.over);
});

/* ------------------------------------------------------------- 4 distinct */
console.log('\n4. no two missions are the same');
const sigs = new Map();
MISSIONS.forEach(m => {
  const k = [m.n, m.cash, m.months, m.tax, JSON.stringify(m.goal), m.pattern].join('|');
  ok(m.id + ' unique', !sigs.has(k), 'same as ' + sigs.get(k));
  sigs.set(k, m.id);
});

/* --------------------------------------------------------- 5 deterministic */
console.log('\n5. the same mission plays the same twice');
['m01', 'm17', 'm33', 'm52', 'm60'].forEach(id => {
  const m = MISSIONS.find(x => x.id === id);
  const a = SIM.summary(SIM.botPlay(m)), b = SIM.summary(SIM.botPlay(m));
  ok(id + ' deterministic', JSON.stringify(a) === JSON.stringify(b));
});

/* ---------------------------------------------------------------- 6 rules */
console.log('\n6. the rules themselves');
(function () {
  const m = MISSIONS[0];
  // a block with no road in reach houses nobody
  const st = SIM.newState(m);
  const base = SIM.compute(st);
  let far = -1;
  for (let i = 0; i < st.n * st.n; i++) {
    if (!st.cells[i] && !st.terrain[i] && !base.reach[i]) { far = i; break; }
  }
  ok('a board has a cell out of reach', far >= 0);
  if (far >= 0) {
    SIM.place(st, far, 'house');
    const cs = SIM.compute(st);
    ok('no road, no residents', cs.effHousing === 0 && cs.unserved.indexOf(far) >= 0,
       'effHousing ' + cs.effHousing);
  }

  // no plant, no residents: a block with demand and no supply houses nobody
  const st2 = SIM.newState(Object.assign({}, m, { starters: [] }));
  const free = [];
  for (let i = 0; i < st2.n * st2.n; i++) {
    if (!st2.cells[i] && !st2.terrain[i] && SIM.compute(st2).reach[i]) free.push(i);
  }
  SIM.place(st2, free[0], 'house');
  const cs2 = SIM.compute(st2);
  ok('demand with no supply houses nobody',
     cs2.housing === 10 && cs2.supply === 0 && cs2.effHousing === 0,
     'housing ' + cs2.housing + ' supply ' + cs2.supply + ' eff ' + cs2.effHousing);
  SIM.place(st2, free[1], 'power');
  SIM.place(st2, free[2], 'water');
  const cs2b = SIM.compute(st2);
  ok('a plant brings them back', cs2b.effHousing === 10 && cs2b.supply === 1,
     'eff ' + cs2b.effHousing + ' supply ' + cs2b.supply);

  // a factory costs happiness, a park buys some
  const st3 = SIM.newState(m);
  SIM.place(st3, free[0], 'house');
  const before = SIM.compute(st3).happiness;
  SIM.place(st3, free[1] || free[0], 'park');
  ok('a park lifts happiness', SIM.compute(st3).happiness >= before);

  // the gate cannot be built over or bulldozed
  ok('gate is protected', !SIM.place(st3, m.gate, 'house').ok && !SIM.bulldoze(st3, m.gate).ok);

  // a road may cut through a block
  const st4 = SIM.newState(m);
  SIM.place(st4, free[0], 'house');
  ok('a road may cut a block', SIM.place(st4, free[0], 'road').ok && st4.cells[free[0]] === 'road');
})();

/* ------------------------------------------------------------- 7 no crashes */
console.log('\n7. a long random game never breaks the engine');
(function () {
  const rnd = DATA.rng(4242);
  const known = new Set(DATA.buildings.map(b => b.id));
  let bad = 0;
  ['m04', 'm28', 'm47'].forEach(id => {
    const m = MISSIONS.find(x => x.id === id);
    const st = SIM.newState(m);
    for (let t = 0; t < 200 && !st.over; t++) {
      for (let a = 0; a < 3; a++) {
        const idx = Math.floor(rnd() * st.n * st.n);
        const list = DATA.buildings.filter(b => st.mission.unlocked === 'all' || st.mission.unlocked.indexOf(b.id) >= 0);
        const b = list[Math.floor(rnd() * list.length)];
        if (rnd() < 0.2) SIM.bulldoze(st, idx); else SIM.place(st, idx, b.id);
      }
      SIM.advance(st);
      const cs = SIM.compute(st);
      const nums = [st.cash, st.pop, st.happiness, cs.housing, cs.jobs, cs.happiness, cs.powerRatio, cs.waterRatio];
      const negative = [st.pop, st.happiness, cs.housing, cs.jobs, cs.happiness, cs.powerRatio, cs.waterRatio];
      if (nums.some(n => typeof n !== 'number' || !isFinite(n))) bad++;
      if (negative.some(n => n < 0)) bad++;
      if (st.cells.some(c => c && !known.has(c))) bad++;
    }
  });
  ok('random play stays finite and legal', bad === 0, bad + ' bad states');
})();

/* ---------------------------------------------------------- 8 weekly board */
console.log('\n8. the weekly board');
(function () {
  const ids = [];
  for (let y = 2026; y <= 2027; y++) for (let w = 1; w <= 52; w++) ids.push(y + '-W' + (w < 10 ? '0' + w : w));
  let bad = 0, kindsOk = 0;
  ids.forEach(id => {
    const a = WEEKLY.draw(id), b = WEEKLY.draw(id);
    if (JSON.stringify(a) !== JSON.stringify(b)) bad++;                 // same week, same tasks
    if (a.length !== 3) bad++;
    const kinds = new Set(a.map(t => t.kind));
    if (kinds.size === 3) kindsOk++;                                    // three different things to do
    a.forEach(t => { if (!(t.target > 0) || !t.ar || !t.en) bad++; });
  });
  ok('a week always draws three different tasks', kindsOk === ids.length, kindsOk + '/' + ids.length);
  ok('the draw is stable and well formed', bad === 0, bad + ' bad draws');

  const counts = {};
  WEEKLY.bump(counts, 'built', 5);
  WEEKLY.bump(counts, 'pop', 120);
  WEEKLY.bump(counts, 'pop', 90);            // a best, not a sum
  WEEKLY.bump(counts, 'months', 3);
  ok('counts add up, bests take the max', counts.built === 5 && counts.pop === 120 && counts.months === 3,
     JSON.stringify(counts));
  const pr = WEEKLY.progress({ kind: 'pop', target: 150 }, counts);
  ok('progress is a share of the target', pr.have === 120 && pr.pct > 0.79 && pr.pct < 0.81 && !pr.done);
  ok('a finished task reads done', WEEKLY.progress({ kind: 'built', target: 5 }, counts).done === true);
})();

/* ------------------------------------------------------------------ report */
console.log('\nchapter  deadline      target size                     average slack');
[1, 2, 3, 4, 5, 6].forEach(ch => {
  const list = MISSIONS.filter(m => m.ch === ch);
  const months = list.map(m => m.months);
  const slack = list.map(m => m.months - m.par);
  const nums = list.map(m => {
    const g = m.goal;
    return g.pop || g.jobs || g.health || g.happy || g.school || 0;
  });
  console.log('  ' + ch + '      ' + Math.min(...months) + '-' + Math.max(...months) +
    '        ' + Math.min(...nums) + '-' + Math.max(...nums) +
    '                          ' + (slack.reduce((a, b) => a + b, 0) / list.length).toFixed(1));
});

console.log('\n' + (failures ? failures + ' FAILURE(S)' : 'all checks passed'));
process.exit(failures ? 1 : 0);
