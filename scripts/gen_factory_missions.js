#!/usr/bin/env node
/* Tune مصنع's missions by measurement.
   node scripts/gen_factory_missions.js [--write] */
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.dirname(__dirname);
const SIM = require(path.join(ROOT, 'games/factory/sim.js'));
const DATA = require(path.join(ROOT, 'games/factory/data.js'));
SIM.configure(DATA.machines, DATA.products);
const WRITE = process.argv.includes('--write');
const DEP = (() => { const i = process.argv.indexOf('--dep'); return i > 0 ? parseFloat(process.argv[i + 1]) : null; })();
const CASH_ADD = (() => { const i = process.argv.indexOf('--cash'); return i > 0 ? parseInt(process.argv[i + 1], 10) : 0; })();
const QTY = (() => { const i = process.argv.indexOf('--qty'); return i > 0 ? parseFloat(process.argv[i + 1]) : 1; })();
/* The ladder: 10 missions a chapter over the same five chapters. Each rung asks
   for a bigger share of what the foreman bot itself can produce inside the same
   deadline, so "harder" is one number you can print: capture. */
const PER_CH = 10;
const TOTAL = PER_CH * 5;
const DAYS0 = 12, DAYS1 = 18;

/* Where each chapter starts on the share scale. A chapter opens a little above
   where the one before it ended, and creeps up inside itself. */
const SHARE_BY_CH = [0.62, 0.72, 0.82, 0.90, 0.96];
const CREEP = 0.02;

const NAMES = [
  ['ورشة الكراسي', 'Chair shop'], ['ترابيزة واحدة', 'One table'], ['المنشار الجديد', 'The new saw'],
  ['خط الكرسي', 'The chair line'], ['دهان أسرع', 'Faster paint'], ['طلبيتين', 'Two orders'],
  ['خط الترابيزات', 'The table line'], ['ورشة شغالة', 'A working shop'],
  ['مكتب', 'Desk'], ['الدولاب', 'The cabinet'], ['مكبس', 'The press'], ['تجميع أول', 'First assembly'],
  ['خط الدولاب', 'The cabinet line'], ['مكتبين', 'Two desks'], ['الدولاب الكبير', 'The big cabinet'], ['ورشة كاملة', 'A full workshop'],
  ['سرير', 'Bed'], ['السرير الكبير', 'The big bed'], ['تجميع وتغليف', 'Assembly and packing'], ['خطين ورا بعض', 'Two lines running'],
  ['طلبيات كبيرة', 'Big orders'], ['تلميع', 'Polish'], ['الخط الطويل', 'The long line'], ['مصنع صغير', 'A small factory'],
  ['بوتاجاز', 'Stove'], ['كل المنتجات', 'Every product'], ['خط البوتاجاز', 'The stove line'], ['وقت ضيق', 'Tight time'],
  ['مصنع شغال', 'A factory running'], ['أرقام كبيرة', 'Big numbers'], ['آخر الشهر', 'End of the month'], ['توسّع', 'Expand'],
  ['المصنع الكبير', 'The big factory'], ['كل الخطوط', 'Every line'], ['أعلى رقم', 'The highest number'], ['ضغط', 'Pressure'],
  ['المصنع', 'The factory'], ['آخر طلبية', 'The last order'], ['أسبوع حافل', 'A busy week'], ['المصنع الكامل', 'The whole factory'],
  ['ورشتين', 'Two workshops'], ['الطلب المستعجل', 'The rush order'], ['موسم', 'Season'], ['ساعة إضافية', 'Overtime'],
  ['الطلبية الكبيرة', 'The big order'], ['كل حاجة مع بعض', 'Everything at once'], ['يوم طويل', 'A long day'],
  ['آخر الأسبوع', 'The end of the week'], ['المصنع كله', 'The whole plant'], ['الوردية الأخيرة', 'The last shift']
];
const SHAPES = ['shipped', 'earned', 'orders'];
const FACTOR = [0.80, 0.84, 0.88, 0.90, 0.92];
const SLACK = [4, 4, 3, 3, 2];

function productsFor(ch) {
  /* only what this chapter's machines can actually build: an order for a
     product that needs a locked machine is an order nobody can fill */
  const unlocked = DATA.chapters[ch - 1].unlocked;
  return DATA.products.filter(function (p) {
    if (unlocked !== 'all' && p.recipe.some(function (step) { return unlocked.indexOf(step) < 0; })) return false;
    return true;
  }).map(function (p) { return p.id; });
}

function slots0(ch, k) { return Math.min(6, 4 + Math.floor(ch / 2) + (k % 2)); }

function params(i, salt) {
  const ch = Math.floor(i / PER_CH) + 1, k = i % PER_CH;
  const seed = 500 + i * 31 + (salt || 0) * 1013;
  const r = DATA.rng(seed);
  const list = productsFor(ch).filter(pid => DATA.products.find(x => x.id === pid).recipe.length <= slots0(ch, k));
  const slots = slots0(ch, k);
  const orders = [];
  for (let j = 0; j < 3; j++) {
    const pid = list[Math.floor(r() * list.length)];
    const p = DATA.products.find(x => x.id === pid);
    var qty = 8 + Math.floor(r() * (6 + ch * 4));
    if (ch <= 2) qty = Math.max(4, Math.round(qty * QTY));
    orders.push({ id: 'o' + (j + 1), product: pid, qty: qty,
      price: Math.round(qty * p.price * (0.85 + r() * 0.3)) });
  }
  return {
    id: 'f' + String(i + 1).padStart(2, '0'), ch, k: k + 1, seed,
    ...(DEP == null ? {} : { dep: DEP }),
    slots, cash: [3600, 4600, 5600, 6600, 7600][ch - 1] + k * 200,
    starter: 'cut',
    days: 40, power: [12, 16, 20, 24, 28][ch - 1], wage: 6, hire: 120,
    unlocked: DATA.chapters[ch - 1].unlocked,
    shape: SHAPES[i % 3], orders,
    name: { ar: NAMES[i][0], en: NAMES[i][1] }
  };
}

/* What the foreman bot itself can put out inside a mission's own deadline.
   The probe has no reachable goal, so it plays the whole window. */
function botOutput(p, days) {
  const probe = Object.assign({}, p, { days: 40, goal: { shipped: 1e9, earned: 1e9, orders: 1e9 } });
  const st = SIM.botPlay(probe);
  let row = st.history[0];
  for (const h of st.history) { if (h.day <= days) row = h; }
  return { shipped: row.shipped, earned: row.earned, orders: row.done, wonAt: st.wonAt || 0 };
}

/* Difficulty is one printed number per mission: share — the slice of what the
   foreman bot itself puts out inside the deadline that the goal demands. It
   climbs 0.60 -> 0.97 down the ladder while the deadline grows 12 -> 18 days,
   so the last rungs ask you to run the plant as well as the bot does. */
const missions = [], rows = [];
const seen = new Set();
for (let i = 0; i < TOTAL; i++) {
  const t = TOTAL > 1 ? i / (TOTAL - 1) : 0;
  const days = Math.round(DAYS0 + (DAYS1 - DAYS0) * t);
  const ch0 = Math.floor(i / PER_CH);
  const kk = i % PER_CH;
  const wantShare = (SHARE_BY_CH[ch0] || 0.96) + CREEP * (kk / (PER_CH - 1));
  let accepted = null;
  for (let salt = 0; salt < 4 && !accepted; salt++) {
  const p = params(i, salt);
  const out = botOutput(p, days);
  const raw = p.shape === 'shipped' ? out.shipped : p.shape === 'earned' ? out.earned : out.orders;
  for (let a = 0; a < 16 && !accepted; a++) {
    const share = wantShare - a * 0.02;
    if (share < 0.4) break;
    const v = Math.max(p.shape === 'earned' ? 200 : 1, Math.round(raw * share));
    /* two missions are the same only if the orders are the same too: the
       orders goal can only be 1..3, so the count alone cannot tell them apart */
    const sig = p.shape + ':' + v + ':' + p.orders.map(o => o.product + 'x' + o.qty).join(',');
    if (seen.has(sig)) continue;
    const mission = Object.assign({}, p, { days, goal: { [p.shape]: v } });
    const real = SIM.botPlay(mission);
    if (real.over !== 'win' || !(real.wonAt <= days)) continue;
    if (SIM.idlePlay(mission).over !== 'lose') continue;
    seen.add(sig);
    accepted = Object.assign({}, mission, { par: real.wonAt });
    rows.push([p.id, 'ch' + p.ch, p.shape, JSON.stringify(mission.goal), 'days=' + days,
      'won@' + real.wonAt, 'slots=' + p.slots, 'share=' + share.toFixed(2), 'spare=' + (days - real.wonAt)]);
  }
  }
  if (accepted) missions.push(accepted);
  else rows.push(['f' + (i + 1), 'ch' + (Math.floor(i / PER_CH) + 1), 'FAILED', '', '', '', '', '', '']);
}
rows.forEach(r => console.log(r.join(' | ')));
console.log('\naccepted', missions.length, 'of ' + TOTAL);

/* The ladder has to actually climb. A shipped goal and an orders goal are not
   comparable numbers, so the climb is checked inside each shape: the goal as a
   share of what the foreman puts out inside the full deadline. */
(function check() {
  const share = {};
  missions.forEach(function (m) {
    const out = botOutput(m, m.days);
    const raw = m.shape === 'shipped' ? out.shipped : m.shape === 'earned' ? out.earned : out.orders;
    m.share = raw ? m.goal[m.shape] / raw : 0;
  });
  let ok = true;
  missions.forEach(function (m, i) {
    if (m.days - m.par < 1) { console.log('NO SPARE DAY', m.id); ok = false; }
    const prev = share[m.shape];
    /* an orders goal is 1..3, so its share is a step, not a slope */
    if (prev != null && m.shape !== 'orders' && m.share < prev - 0.02) {
      console.log('DIP', m.id, m.shape, m.share.toFixed(2), '<', prev.toFixed(2)); ok = false;
    }
    share[m.shape] = m.share;
  });
  [1, 2, 3, 4, 5].forEach(function (ch) {
    const list = missions.filter(function (m) { return m.ch === ch; });
    if (!list.length) return;
    const avg = list.reduce(function (s, m) { return s + m.share; }, 0) / list.length;
    const sp = list.reduce(function (s, m) { return s + (m.days - m.par); }, 0) / list.length;
    console.log('ch' + ch + ': ' + list.length + ' missions · days ' + list[0].days + '-' + list[list.length - 1].days
      + ' · goal is ' + (avg * 100).toFixed(0) + '% of the foreman · avg spare ' + sp.toFixed(1) + ' days');
  });
  console.log(ok ? 'ladder ok: no dips, every mission won with a day to spare, idle play loses' : 'LADDER HAS PROBLEMS');
})();

if (WRITE && missions.length === TOTAL) {
  const body = missions.map(m => '  ' + JSON.stringify(m)).join(',\n');
  const out = '/* مصنع (MASNA3) — the ' + TOTAL + ' missions.\n'
    + '   Generated by scripts/gen_factory_missions.js: every target is a number the\n'
    + '   engine\'s foreman bot reached inside the mission\'s own deadline; par is the\n'
    + '   day it won on and the game turns that into stars. Do not hand-edit. */\n'
    + '(function (root) {\n  \'use strict\';\n  var MISSIONS = [\n' + body + '\n  ];\n'
    + '  root.MASNA3_MISSIONS = MISSIONS;\n'
    + '  if (typeof module !== \'undefined\' && module.exports) module.exports = MISSIONS;\n'
    + '})(typeof window !== \'undefined\' ? window : globalThis);\n';
  fs.writeFileSync(path.join(ROOT, 'games/factory/missions.js'), out);
  console.log('wrote games/factory/missions.js');
}
