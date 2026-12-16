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
  ['المصنع', 'The factory'], ['آخر طلبية', 'The last order'], ['أسبوع حافل', 'A busy week'], ['المصنع الكامل', 'The whole factory']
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

function params(i) {
  const ch = Math.floor(i / 8) + 1, k = i % 8;
  const seed = 500 + i * 31;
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
    shape: SHAPES[k % 3], orders,
    name: { ar: NAMES[i][0], en: NAMES[i][1] }
  };
}

function measure(p) {
  const probe = Object.assign({}, p, { days: 40, goal: { shipped: 1e9, earned: 1e9, orders: 1e9 } });
  const st = SIM.botPlay(probe);
  const at = st.history.map(h => ({ day: h.day, shipped: h.shipped, earned: h.earned, orders: h.done }));
  return { st, at };
}

function targetFor(shape, st, f) {
  if (shape === 'shipped') return { shipped: Math.max(4, Math.round(st.shipped * f)) };
  if (shape === 'earned') return { earned: Math.max(200, Math.round(st.earned * f)) };
  return { orders: Math.max(1, Math.round(st.done * f)) };
}

function hitDay(shape, goal, at) {
  for (const row of at) {
    const v = shape === 'shipped' ? row.shipped : shape === 'earned' ? row.earned : row.orders;
    const t = goal[shape];
    if (v >= t) return row.day;
  }
  return null;
}

const missions = [], rows = [];
for (let i = 0; i < 40; i++) {
  const p = params(i);
  const { st, at } = measure(p);
  let accepted = null;
  for (let f = 0; f < 10 && !accepted; f++) {
    const factor = FACTOR[p.ch - 1] - f * 0.03;
    if (factor < 0.4) break;
    const goal = targetFor(p.shape, st, factor);
    const d = hitDay(p.shape, goal, at);
    if (!d) continue;
    let days = Math.max(6, Math.min(34, d + SLACK[p.ch - 1]));
    const mission = Object.assign({}, p, { goal, days });
    const real = SIM.botPlay(mission);
    if (real.over === 'win' && real.wonAt <= days - 1 && SIM.idlePlay(mission).over === 'lose') {
      accepted = Object.assign({}, mission, { par: real.wonAt });
      rows.push([p.id, 'ch' + p.ch, p.shape, JSON.stringify(goal), 'days=' + days, 'won@' + real.wonAt, 'slots=' + p.slots]);
    }
  }
  if (accepted) missions.push(accepted);
  else rows.push([p.id, 'ch' + p.ch, p.shape, 'FAILED', '', '', '']);
}
rows.forEach(r => console.log(r.join(' | ')));
console.log('\naccepted', missions.length, 'of 40');
if (WRITE && missions.length === 40) {
  const body = missions.map(m => '  ' + JSON.stringify(m)).join(',\n');
  const out = '/* مصنع (MASNA3) — the 40 missions.\n'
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
