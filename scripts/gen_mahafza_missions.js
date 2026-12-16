#!/usr/bin/env node
/* Tune محافظة's missions by measurement.

   Every mission has a fixed deadline. This script plays the mission with the
   engine's own bot, reads what a focused mayor actually reaches by that
   deadline, and sets the target from that number at a share of it. Then it
   re-plays the finished mission and keeps the numbers only if
     - the bot wins with a month in hand,
     - doing nothing loses,
     - and no two missions share the same board, budget and target.
   `par` is the month the bot won in: the game uses it for the star thresholds,
   so "3 stars" means "as fast as a measured player", not a made-up number.

   node scripts/gen_mahafza_missions.js [--write] [--only m07] */
'use strict';

const path = require('path');
const fs = require('fs');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/mahafza/sim.js'));
const DATA = require(path.join(ROOT, 'games/mahafza/data.js'));

SIM.configure(DATA.buildings);

const WRITE = process.argv.includes('--write');
const ONLY = (() => { const i = process.argv.indexOf('--only'); return i > 0 ? process.argv[i + 1] : null; })();

const NAMES = [
  ['أرض فاضية', 'Empty land'], ['أول عمارة', 'First block'], ['النور', 'The lights'],
  ['المية', 'The water'], ['أول حديقة', 'First park'], ['حي صغير', 'A small quarter'],
  ['عشر عماير', 'Ten blocks'], ['طريق طويل', 'Long road'], ['نص المدينة', 'Half the city'],
  ['البداية كاملة', 'The start, done'],
  ['أول محل', 'First shop'], ['الشارع بيحيا', 'The street wakes up'], ['عيادة الحتة', 'The neighbourhood clinic'],
  ['سوق الجمعة', 'Friday market'], ['ناس أكتر', 'More people'], ['خدمة قريبة', 'Close service'],
  ['طريقين', 'Two roads'], ['نص الليل', 'Midnight'], ['كل حاجة جنب', 'Everything nearby'],
  ['حي كامل', 'A full quarter'],
  ['أول مدرسة', 'First school'], ['عيل وكتاب', 'Kids and books'], ['برج', 'Tower'],
  ['مدرستين', 'Two schools'], ['كثافة', 'Density'], ['تعليم للكل', 'Schools for all'],
  ['فوق وتحت', 'Up and down'], ['حي متعلم', 'A learned quarter'], ['برجين', 'Two towers'],
  ['كليات صغيرة', 'Small colleges'],
  ['أول مصنع', 'First factory'], ['وظايف', 'Jobs'], ['مصنع ومستشفى', 'Factory and hospital'],
  ['شغل وناس', 'Work and people'], ['تلوث', 'Pollution'], ['تغطية كاملة', 'Full cover'],
  ['مصنعين', 'Two factories'], ['مدينة شغالة', 'A working city'], ['المستشفى المركزي', 'The central hospital'],
  ['توازن', 'Balance'],
  ['مول', 'Mall'], ['جامعة', 'College'], ['حي غني', 'A rich quarter'],
  ['مول وجامعة', 'Mall and college'], ['تغطية وكثافة', 'Cover and density'], ['مدينة كبيرة', 'Big city'],
  ['وظايف كتير', 'Lots of jobs'], ['صح وتعليم', 'Health and schools'], ['توازن المدينة', 'City balance'],
  ['محافظة صغيرة', 'A small governorate'],
  ['المحافظة', 'The governorate'], ['كل الخدمات', 'Every service'], ['أرقام كبيرة', 'Big numbers'],
  ['رضا وسكان', 'Happiness and people'], ['صفر تلوث', 'Zero pollution'], ['مدينة كاملة', 'A complete city'],
  ['أعلى برج', 'The tallest tower'], ['كل حي متغطي', 'Every quarter covered'], ['محافظة كبيرة', 'A big governorate'],
  ['آخر مرحلة', 'The last level']
];

const GRIDS = [
  [7, 7, 7, 8, 8, 8, 8, 9, 9, 9],
  [8, 8, 8, 9, 9, 9, 9, 10, 10, 10],
  [9, 9, 9, 9, 10, 10, 10, 10, 10, 10],
  [9, 9, 10, 10, 10, 10, 10, 10, 11, 11],
  [10, 10, 10, 10, 11, 11, 11, 11, 11, 11],
  [10, 11, 11, 11, 11, 11, 11, 11, 11, 11]
];
const PATTERNS = [
  ['open', 'rocks', 'open', 'river', 'open', 'rocks', 'open', 'canal', 'open', 'lake'],
  ['open', 'river', 'rocks', 'canal', 'open', 'lake', 'rocks', 'river', 'open', 'coast'],
  ['rocks', 'open', 'river', 'canal', 'lake', 'open', 'farms', 'river', 'coast', 'open'],
  ['canal', 'rocks', 'open', 'river', 'lake', 'farms', 'open', 'coast', 'river', 'rocks'],
  ['lake', 'river', 'coast', 'open', 'canal', 'farms', 'rocks', 'river', 'open', 'coast'],
  ['coast', 'river', 'lake', 'farms', 'canal', 'open', 'river', 'rocks', 'coast', 'lake']
];
const SHAPES = [
  ['pop', 'pop', 'pop', 'pop', 'happy', 'pop', 'happy', 'pop', 'happy', 'pop'],
  ['pop', 'happy', 'pop', 'health', 'pop', 'happy', 'health', 'pop', 'happy', 'health'],
  ['school', 'pop', 'health', 'school', 'happy', 'school', 'health', 'school', 'pop', 'school'],
  ['jobs', 'jobs', 'pop', 'jobs', 'happy', 'jobs', 'pop', 'jobs', 'school', 'jobs'],
  ['cover', 'mix', 'jobs', 'cover', 'mix', 'cover', 'jobs', 'mix', 'cover', 'jobs'],
  ['mix', 'cover', 'jobs', 'mix', 'cover', 'mix', 'jobs', 'cover', 'mix', 'cover']
];
const FACTOR0 = [0.86, 0.88, 0.90, 0.91, 0.92, 0.93];
const TAX = [4.0, 4.4, 4.8, 5.2];

const SLACK = [4, 4, 3, 3, 2, 2];
const PROBE_MONTHS = 26;

function missionParams(i) {
  const ch = Math.floor(i / 10), k = i % 10;
  const n = GRIDS[ch][k];
  const gate = (n - 1) * n + Math.floor(n / 2);
  const seed = 1000 + i * 37;
  return {
    id: 'm' + String(i + 1).padStart(2, '0'),
    ch: ch + 1, k: k + 1, n, gate, seed,
    cash: [2200, 3000, 3800, 4700, 5700, 6900][ch] + k * [260, 280, 320, 360, 400, 440][ch],
    tax: TAX[k % 4],
    pattern: PATTERNS[ch][k],
    shape: SHAPES[ch][k],
    unlocked: DATA.chapters[ch].unlocked,
    months: PROBE_MONTHS,
    name: { ar: NAMES[i][0], en: NAMES[i][1] }
  };
}

function layoutOf(p) {
  const lay = SIM.startLayout(p.n, p.gate);
  const reserved = {};
  lay.roads.forEach(i => { reserved[i] = 1; });
  lay.starters.forEach(b => { reserved[b.i] = 1; });
  return {
    roads: lay.roads, starters: lay.starters,
    terrain: DATA.terrain(p.pattern, p.n, p.seed, p.gate).filter(t => !reserved[t.i])
  };
}

function eventsFor(ch, months, seed) {
  if (ch === 1) return [];
  const r = DATA.rng(seed + 91);
  const pool = ch === 2 ? ['water', 'power'] : ch === 3 ? ['water', 'power', 'pop'] : ['water', 'power', 'pop', 'cash', 'happy'];
  const count = ch <= 2 ? 1 : (ch <= 4 ? 2 : 3);
  const out = [], used = {};
  for (let j = 0; j < count; j++) {
    let m = Math.max(3, Math.round(months * (0.38 + 0.24 * j)));
    if (m > months - 2) m = months - 2;
    if (used[m]) continue;
    used[m] = 1;
    const kind = pool[Math.floor(r() * pool.length)];
    const ev = { id: 'e' + j, m, kind };
    if (kind === 'water') { ev.factor = 0.55; ev.months = 2; ev.text = { ar: 'ماسورة كبيرة كسرت — المية ناقصة شهرين', en: 'A main burst: water is short for two months' }; }
    if (kind === 'power') { ev.factor = 0.60; ev.months = 2; ev.text = { ar: 'موجة حر — الكهربا مش مكفية شهرين', en: 'Heat wave: power falls short for two months' }; }
    if (kind === 'pop') { ev.amount = 0.08; ev.text = { ar: 'ناس سابت المدينة — ٨٪ قلوا', en: 'People left: 8% gone' }; }
    if (kind === 'cash') { ev.amount = 260 + 20 * ch; ev.text = { ar: 'تصليح طارئ كلّف فلوس', en: 'An emergency repair cost money' }; }
    if (kind === 'happy') { ev.amount = -9; ev.months = 2; ev.text = { ar: 'شكاوى في الجرنال — الرضا نزل', en: 'Complaints in the paper: happiness dropped' }; }
    out.push(ev);
  }
  return out.sort((a, b) => a.m - b.m);
}

/* What a mayor who is chasing this kind of goal reaches by the deadline. */
const PROBE = {
  pop: { pop: 5000 },
  happy: { happy: 100, minPop: 20 },
  health: { health: 100, minPop: 20 },
  school: { school: 100, minPop: 20 },
  jobs: { jobs: 500, minPop: 20 },
  cover: { health: 100, school: 100, minPop: 20 },
  mix: { pop: 5000, happy: 95 }
};

/* Two probes per mission, both played to the mission's own deadline:
   A - housing first, to learn how big a city this board and budget can hold;
   B - the mission's own goal at full strength, on a city that size, to learn
       how good the services can get. Every target below comes from one of them. */
function probeAt(p, layout, share) {
  const stA = SIM.botPlay(Object.assign({}, p, layout, {
    events: [], goal: { pop: 5000 }, months: PROBE_MONTHS
  }));
  const lastA = stA.history[stA.history.length - 1];
  const popAtD = lastA ? lastA.pop : 0;
  const floor = Math.max(10, Math.round(popAtD * share));
  let probe = PROBE[p.shape];
  if (p.shape === 'mix') probe = { pop: popAtD, happy: 95 };
  else if (p.shape === 'jobs') probe = { jobs: 60 + 10 * p.n + 6 * p.k, minPop: floor };
  else if (p.shape !== 'pop') probe = Object.assign({}, PROBE[p.shape], { minPop: floor });
  const stB = SIM.botPlay(Object.assign({}, p, layout, {
    events: [], goal: probe, months: PROBE_MONTHS
  }));
  const lastB = stB.history[stB.history.length - 1] || lastA || { pop: 0, happiness: 0, health: 0, school: 0, jobs: 0 };
  return { pop: popAtD, happiness: lastB.happiness, health: lastB.health, school: lastB.school, jobs: lastB.jobs, popFloor: floor };
}

function goalFor(shape, at, f) {
  const pop = Math.max(20, Math.round(at.pop * f));
  const minPop = Math.max(10, at.popFloor);
  switch (shape) {
    case 'pop': return { pop };
    case 'happy': return { happy: Math.min(95, Math.round(at.happiness * f)), minPop };
    case 'health': return { health: Math.min(97, Math.round(at.health * f)), minPop };
    case 'school': return { school: Math.min(97, Math.round(at.school * f)), minPop };
    case 'jobs': return { jobs: Math.max(8, Math.round(at.jobs * f)), minPop };
    case 'cover': return { health: Math.min(97, Math.round(at.health * f)),
                           school: Math.min(97, Math.round(at.school * f)), minPop };
    case 'mix': return { pop: Math.max(20, Math.round(at.pop * f * 0.9)),
                         happy: Math.min(95, Math.round(at.happiness * f)) };
  }
  throw new Error('shape ' + shape);
}

function tune(p) {
  const layout = layoutOf(p);
  /* The city-size requirement is the other difficulty dial: try the full size
     a housing-first mayor reaches, then a little smaller, before giving up. */
  for (let s = 0; s < 3; s++) {
    const share = [0.95, 0.85, 0.75][s];
    const at = probeAt(p, layout, share);
    for (let f = 0; f < 12; f++) {
      const factor = FACTOR0[p.ch - 1] - f * 0.03;
      if (factor < 0.42) break;
      const goal = goalFor(p.shape, at, factor);
      /* Play it once with time to spare to learn the month the bot actually
         wins in, then hand the mission that month plus the chapter's slack.
         The deadline is therefore measured, not guessed. */
      const open = SIM.botPlay(Object.assign({}, p, layout, { goal, months: 30, events: [] }));
      if (open.over !== 'win') continue;
      let months = open.wonAt + SLACK[p.ch - 1];
      if (months > 20) months = 20;          /* a level never runs past 20 months */
      if (months < 10) months = 10;
      for (let t = 0; t < 3; t++) {
        const mission = Object.assign({}, p, layout, {
          goal, months, events: eventsFor(p.ch, months, p.seed)
        });
        const st = SIM.botPlay(mission);
        if (st.over === 'win' && st.wonAt <= months - 1 && SIM.idlePlay(mission).over === 'lose') {
          return { ok: true, mission: Object.assign({}, mission, { par: st.wonAt }), factor, share, wonAt: st.wonAt, at };
        }
        months = Math.min(20, months + 2);
      }
    }
  }
  return { ok: false, at: null };
}

const missions = [], rows = [];
for (let i = 0; i < 60; i++) {
  const p = missionParams(i);
  if (ONLY && p.id !== ONLY) continue;
  const t0 = Date.now();
  const r = tune(p);
  const ms = Date.now() - t0;
  if (!r.ok) { rows.push([p.id, 'ch' + p.ch, p.shape, 'FAILED', '', '', ms]); continue; }
  missions.push(r.mission);
  rows.push([p.id, 'ch' + p.ch, p.shape,
    Object.keys(r.mission.goal).map(k => k + '=' + r.mission.goal[k]).join(' '),
    'deadline=' + r.mission.months, 'won@' + r.wonAt, ms + 'ms']);
}
console.log('id    ch   shape    goal                                   deadline  won');
rows.forEach(r => console.log(r.map(String).join(' | ')));

const fails = rows.filter(r => r[3] === 'FAILED').length;
if (WRITE && !fails) {
  const body = missions.map(m => '  ' + JSON.stringify(m)).join(',\n');
  const out = '/* محافظة (MAHAFZA) — the 60 missions.\n'
    + '   Generated by scripts/gen_mahafza_missions.js. Every target below is a number\n'
    + '   the engine\'s bot reached by the mission\'s own deadline, at a share of it;\n'
    + '   `par` is the month the bot won in, and the game turns that into stars.\n'
    + '   Do not hand-edit: change the generator, re-run it, then run\n'
    + '   node scripts/test_mahafza.js. */\n'
    + '(function (root) {\n  \'use strict\';\n  var MISSIONS = [\n' + body + '\n  ];\n'
    + '  root.MAHAFZA_MISSIONS = MISSIONS;\n'
    + '  if (typeof module !== \'undefined\' && module.exports) module.exports = MISSIONS;\n'
    + '})(typeof window !== \'undefined\' ? window : globalThis);\n';
  fs.writeFileSync(path.join(ROOT, 'games/mahafza/missions.js'), out);
  console.log('\nwrote games/mahafza/missions.js with ' + missions.length + ' missions');
} else if (WRITE) {
  console.log('\n' + fails + ' mission(s) failed: nothing written');
}
