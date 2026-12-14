/* اختبار الحسابات: أرقام محسوبة بالإيد ومكتوبة هنا قبل التشغيل. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { console, Date, Math, JSON, parseFloat, isFinite, parseInt };
ctx.globalThis = ctx;
vm.createContext(ctx);
const code = fs.readFileSync(path.join(__dirname, '..', 'calc.js'), 'utf8');
vm.runInContext(code, ctx);
const C = ctx.BR.calc;

let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  tol = tol === undefined ? 1e-9 : tol;
  const ok = (typeof want === 'number' && typeof got === 'number')
    ? Math.abs(got - want) <= tol
    : got === want;
  if (ok) { pass++; console.log('  ok   ' + name + ' = ' + got); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + got + '  (متوقع ' + want + ')'); }
}

console.log('\n-- التواريخ --');
eq('dayNo 1', C.dayNo('2026-12-01', '2026-12-01'), 1);
eq('dayNo 15', C.dayNo('2026-12-01', '2026-12-15'), 15);
eq('addDays', C.addDays('2026-12-01', 34), '2027-01-04');
eq('dayNo عبر الشهر', C.dayNo('2026-12-25', '2027-01-05'), 12);

console.log('\n-- المعيار --');
eq('stdRow 1 w', C.stdRow(C.stdDefaults(), 1).w, 55);
eq('stdRow 35 w', C.stdRow(C.stdDefaults(), 35).w, 2521);
eq('stdRow 35 c', C.stdRow(C.stdDefaults(), 35).c, 3482);
eq('stdRow 50 يرجع آخر صف', C.stdRow(C.stdDefaults(), 50).w, 3263);
eq('phase 7', C.phaseOf(C.stdDefaults(), 7), 's');
eq('phase 12', C.phaseOf(C.stdDefaults(), 12), 'g');
eq('phase 25', C.phaseOf(C.stdDefaults(), 25), 'f');
eq('mortTarget 14', +C.mortTarget(C.stdDefaults(), 14).toFixed(4), 1.6);
eq('mortTarget 7', +C.mortTarget(C.stdDefaults(), 7).toFixed(4), 0.7);
eq('mortTarget 21', +C.mortTarget(C.stdDefaults(), 21).toFixed(4), 2.6);

console.log('\n-- معادلة الكفاءة الأوروبي من مثال منشور --');
/* (100%-10%) × 1.6 ÷ (1.7 × 30) × 100 = 282.35 */
eq('EEF مثال ١', (90 * 1.6) / (1.7 * 30) * 100, 282.3529411764706, 1e-6);
/* (100%-5%) × 1.2 ÷ (1.9 × 36) × 100 = 166.67 */
eq('EEF مثال ٢', (95 * 1.2) / (1.9 * 36) * 100, 166.6666666666666, 1e-6);

console.log('\n-- دورة كاملة بأرقام محسوبة بالإيد --');
const std = C.stdDefaults();
const cy = {
  start: '2026-12-01', chicks: 1000, chickPrice: 18, closed: false,
  daily: [
    { date: '2026-12-02', dead: 4, cull: 0, feed: { s: 14, g: 0, f: 0 }, water: 28, temp: 33 },
    { date: '2026-12-03', dead: 3, cull: 1, feed: { s: 20, g: 0, f: 0 }, water: 40, temp: 32 },
    { date: '2026-12-08', dead: 3, cull: 1, feed: { s: 200, g: 0, f: 0 }, water: 400, temp: 30 },
    { date: '2026-12-15', dead: 0, cull: 0, feed: { s: 266, g: 600, f: 0 }, water: 1800, temp: 27 }
  ],
  weights: [{ date: '2026-12-14', birds: 20, totalKg: 11.4 }],
  feeds: [
    { date: '2026-12-01', phase: 's', bags: 20, kgPerBag: 50, pricePerTon: 25500 },
    { date: '2026-12-10', phase: 'g', bags: 20, kgPerBag: 50, pricePerTon: 25300 }
  ],
  costs: [{ date: '2026-12-01', cat: 'med', amount: 2000 }],
  sales: []
};
const r = C.computeCycle(cy, std, '2026-12-15');
/* نفوق: 4+3+1+3+1 = 12 → 1.2% ، حي 988 */
eq('اليوم', r.day, 15);
eq('نافق تراكمي', r.deadTotal, 12);
eq('طيور حية', r.liveBirds, 988);
eq('نفوق %', +r.mortPct.toFixed(4), 1.2);
eq('حياة %', +r.livability.toFixed(4), 98.8);
/* علف: 14+20+200+266 = 500 بادي، 600 نامي */
eq('علف بادي', r.feed.s, 500);
eq('علف نامي', r.feed.g, 600);
eq('علف كلي', r.feed.total, 1100);
eq('علف للطير', +r.feedPerBird.toFixed(6), 1.1);
/* وزن: 11.4/20 = 0.57 */
eq('متوسط الوزن', r.avgWeight, 0.57);
/* منتج: 988 × 0.57 = 563.16 */
eq('وزن حي كلي', +r.liveWeightKg.toFixed(4), 563.16);
/* FCR = 1100 / 563.16 = 1.953264... */
eq('FCR', +r.fcr.toFixed(6), +(1100 / 563.16).toFixed(6));
/* EEF = 98.8 × 0.57 ÷ (15 × FCR) × 100 */
eq('EEF', +r.eef.toFixed(4), +(98.8 * 0.57 / (15 * (1100 / 563.16)) * 100).toFixed(4));
/* تكلفة العلف: 500×25.5 + 600×25.3 = 12750 + 15180 = 27930 */
eq('سعر كيلو بادي', r.pricePerKg.s, 25.5);
eq('تكلفة علف', +r.feedCost.toFixed(4), 27930);
/* كتاكيت 1000×18 = 18000 ، أخرى 2000 */
eq('تكلفة كتاكيت', r.chickCost, 18000);
eq('تكلفة كلية', +r.totalCost.toFixed(4), 47930);
/* مخزون: بادي 1000-500=500 ، نامي 1000-600=400 */
eq('مخزون بادي', r.stock.s, 500);
eq('مخزون نامي', r.stock.g, 400);
eq('مخزون كلي', r.stockTotal, 900);
/* تكلفة الكيلو = 47930 / 563.16 */
eq('تكلفة الكيلو', +r.costPerKg.toFixed(6), +(47930 / 563.16).toFixed(6));
eq('مكسب سالب قبل البيع', +r.profit.toFixed(4), -47930);

console.log('\n-- البيع الجزئي والإقفال --');
const cy2 = JSON.parse(JSON.stringify(cy));
cy2.sales = [
  { date: '2026-12-16', kind: 'bird', birds: 500, totalKg: 1200, price: 62 },
  { date: '2026-12-16', kind: 'manure', amount: 3500 }
];
cy2.costs = [{ date: '2026-12-01', cat: 'med', amount: 2000 }];
const r2 = C.computeCycle(cy2, std, '2026-12-16');
/* حي = 1000-12-500 = 488 ، وزن حي 488×0.57 = 278.16 ، منتج = 1200+278.16 = 1478.16 */
eq('مباع', r2.soldBirds, 500);
eq('حي بعد البيع', r2.liveBirds, 488);
eq('وزن مباع', r2.soldKg, 1200);
eq('متوسط وزن البيع', r2.saleAvgWeight, 2.4);
eq('منتج كلي', +r2.producedKg.toFixed(4), 1478.16);
/* إيراد = 1200×62 + 3500 = 74400+3500 = 77900 */
eq('إيراد', +r2.revenue.toFixed(4), 77900);
/* FCR = 1100/1478.16 */
eq('FCR بعد البيع', +r2.fcr.toFixed(6), +(1100 / 1478.16).toFixed(6));

console.log('\n-- الإقفال: كل الطيور بيعت --');
const cy3 = {
  start: '2026-12-01', chicks: 1000, chickPrice: 18, closed: true, closeDay: 35,
  daily: [{ date: '2026-12-02', dead: 40, cull: 0, feed: { s: 0, g: 0, f: 3482 }, water: 0 }],
  weights: [{ date: '2026-12-30', birds: 50, totalKg: 120 }],
  feeds: [{ date: '2026-12-01', phase: 'f', bags: 70, kgPerBag: 50, pricePerTon: 25200 }],
  costs: [],
  sales: [{ date: '2027-01-04', kind: 'bird', birds: 960, totalKg: 2300, price: 62 }]
};
const r3 = C.computeCycle(cy3, std, '2027-02-01');
/* مقفولة على يوم ٣٥ مهما كان تاريخ النهارده */
eq('يوم الإقفال', r3.day, 35);
/* حي = 1000-40-960 = 0 ، منتج = 2300 */
eq('حي بعد الإقفال', r3.liveBirds, 0);
eq('منتج', +r3.producedKg.toFixed(4), 2300);
/* علف 3500 كجم (70 شكارة × 50) لكن المستهلك 3482 → FCR = 3482/2300 */
eq('علف مستهلك', r3.feed.total, 3482);
eq('FCR', +r3.fcr.toFixed(6), +(3482 / 2300).toFixed(6));
/* حياة = 96% ، وزن بيع = 2300/960 = 2.3958، EEF = 96×2.3958/(35×1.5139)×100 */
eq('EEF مقفول', +r3.eef.toFixed(4), +(96 * (2300 / 960) / (35 * (3482 / 2300)) * 100).toFixed(4));
/* مخزون: 3500-3482 = 18 كجم */
eq('مخزون', r3.stockTotal, 18);
/* تكلفة العلف على المستهلك: 3482 كجم × 25.2 = 87746.4 */
eq('تكلفة علف', +r3.feedCost.toFixed(4), 3482 * 25.2);

console.log('\n-- التنبيهات --');
eq('تنبيه الإدخال الناقص', r.alerts.some(a => a.k === 'noEntry'), true);
eq('تنبيه مخزون', r.alerts.some(a => a.k === 'stock'), false);
const r4 = C.computeCycle({ start: '2026-12-01', chicks: 1000, chickPrice: 18, daily: [{ date: '2026-12-02', dead: 30, cull: 0, feed: { s: 0, g: 0, f: 0 } }], weights: [], feeds: [], costs: [], sales: [] }, std, '2026-12-02');
eq('نفوق يوم عالي = danger', r4.alerts.some(a => a.k === 'mortDay' && a.level === 'danger'), true);

console.log('\n' + pass + ' نجح، ' + fail + ' فشل');
process.exit(fail ? 1 : 0);
