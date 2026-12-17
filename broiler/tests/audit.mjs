/* ============================================================
   تيست المستخدم الحقيقي: دورة كاملة من أول كتكوت لآخر بيعة،
   والأرقام بتتحسب هنا بالإيد (مش بكود البرنامج) وتتقارن بالشاشة.
   ============================================================ */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const OUT = '/tmp/audit';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = process.env.W ? +process.env.W : 1440;
const H = process.env.H ? +process.env.H : 900;

let pass = 0;
const fails = [];
function ck(name, cond, extra = '') {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fails.push(name + (extra ? ' :: ' + extra : '')); console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
function near(a, b, tol) { return Math.abs(a - b) <= (tol === undefined ? 0.01 : tol); }
function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10);
}
const today = new Date();
const TODAY = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const START = addDays(TODAY, -34);           /* النهارده = يوم ٣٥ */

async function fresh(b) {
  /* نلغي الـservice worker في التيست عشان منقيسش نسخة قديمة من الكاش */
  await b.evalJS(`navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).then(()=>caches&&caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))))`).catch(()=>{});
}
const b = await launch({ width: W, height: H, port: 9360 + (W === 390 ? 1 : 0), mobile: W === 390 });

/* أدوات الشيت */
const sheetOpen = () => b.evalJS(`!!document.querySelector('.sheet')`);
async function openAct(act) {
  if (await sheetOpen()) await b.evalJS(`document.querySelector('.sheet [data-x]').click()`);
  await sleep(120);
  await b.click(`[data-act="${act}"]`);
  await sleep(150);
  if (!(await sheetOpen())) throw new Error('الشيت مش فاتح: ' + act);
}
async function setFields(obj) {
  await b.evalJS(`(()=>{const s=document.querySelector('.sheet'); if(!s) return 0;
    const o=${JSON.stringify(obj)}; let n=0;
    for (const k in o){ const e=s.querySelector('[name="'+k+'"]'); if(!e) continue; e.value=String(o[k]);
      e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); n++; }
    return n;})()`);
}
async function okSheet() { await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(160); }
async function closeSheet() {
  if (await sheetOpen()) { await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(180); }
}
const errText = () => b.evalJS(`(()=>{const s=document.querySelector('.sheet'); if(!s) return 'NOSHEET'; const e=s.querySelector('.form-err'); return e && !e.hidden ? e.textContent : '';})()`);
async function kpis() {
  return b.evalJS(`(()=>{const o={};document.querySelectorAll('.kpi').forEach(k=>{
    const l=(k.querySelector('.kpi-l')||{}).textContent||''; const v=(k.querySelector('.kpi-v')||{}).textContent||'';
    o[l.trim()]=v.trim();}); return o;})()`);
}
const numOf = s => { const m = String(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : NaN; };
async function go(hash) { await b.evalJS(`location.hash='${hash}'`); await sleep(400); }

try {
  await b.goto(BASE + '/broiler/', 1200);
  await b.fill('[name="name"]', 'عنبر ١ — شبين الكوم');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(700);
  await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(700);

  /* ---------- دورة كاملة من الشاشة ---------- */
  console.log('\n-- دورة كاملة (٣٥ يوم) من واجهة المستخدم --');
  await go('#/cycle/new');
  await setFields({ name: 'دورة أكتوبر', start: START, chicks: 1000, chickPrice: 18, targetDays: 35 });
  await okSheet();
  await sleep(400);
  ck('الدورة اتعملت', (await b.evalJS(`(BR.core.S.cycles||[]).length`)) === 1);

  /* بيانات الدورة: نافق وأعلاف ومياه وحرارة */
  await go('#/log');
  const daily = [];
  for (let d = 1; d <= 35; d++) {
    const dead = d <= 3 ? 3 : (d % 7 === 0 ? 2 : (d % 4 === 0 ? 1 : 0));
    const cull = d === 12 ? 2 : 0;
    const perBird = 14 + 5.4 * (d - 1) + (d > 20 ? 3 : 0);
    const feed = Math.round(perBird * 1);
    const phase = d <= 11 ? 'fs' : (d <= 24 ? 'fg' : 'ff');
    const rec = { date: addDays(START, d - 1), dead, cull, feed: { s: 0, g: 0, f: 0 }, water: feed * 2, temp: d <= 3 ? 33 : 27 };
    rec.feed[phase.slice(1)] = feed;
    daily.push(rec);
    await openAct('daily:add');
    await setFields({
      date: rec.date, dead, cull, fs: rec.feed.s, fg: rec.feed.g, ff: rec.feed.f,
      water: rec.water, temp: rec.temp
    });
    await okSheet();
    const err = await errText();
    if (err && err !== 'NOSHEET') throw new Error('يوم ' + d + ': ' + err);
  }
  ck('٣٥ يوم اتسجلوا من الشيت', (await b.evalJS(`BR.core.S.cycles[0].daily.length`)) === 35);

  /* أوزان: كل أسبوع ٥٠ طير */
  const weigh = [[7, 0.204], [14, 0.570], [21, 1.116], [28, 1.783], [35, 2.520]];
  for (const [d, avg] of weigh) {
    await go('#/weights');
    await openAct('w:add');
    await setFields({ date: addDays(START, d - 1), birds: 50, totalKg: +(50 * avg).toFixed(2) });
    await okSheet();
  }
  ck('٥ وزنات اتسجلوا', (await b.evalJS(`BR.core.S.cycles[0].weights.length`)) === 5);

  /* توريد علف */
  const feeds = [
    { date: addDays(START, 0), phase: 's', bags: 20, pricePerTon: 25500 },
    { date: addDays(START, 10), phase: 'g', bags: 30, pricePerTon: 25300 },
    { date: addDays(START, 24), phase: 'f', bags: 26, pricePerTon: 25200 }
  ];
  for (const f of feeds) {
    await go('#/feed');
    await openAct('feed:add');
    await setFields({ date: f.date, phase: f.phase, bags: f.bags, kgPerBag: 50, pricePerTon: f.pricePerTon });
    await okSheet();
  }
  ck('٣ توريدات علف', (await b.evalJS(`BR.core.S.cycles[0].feeds.length`)) === 3);

  /* مصاريف */
  const costs = [
    { cat: 'med', amount: 3200 }, { cat: 'lab', amount: 4000 }, { cat: 'util', amount: 2600 },
    { cat: 'litter', amount: 1500 }, { cat: 'other', amount: 900 }
  ];
  for (const c of costs) {
    await go('#/cost');
    await openAct('cost:add');
    await setFields({ date: addDays(START, 2), cat: c.cat, amount: c.amount, note: '' });
    await okSheet();
  }
  ck('٥ مصاريف', (await b.evalJS(`BR.core.S.cycles[0].costs.length`)) === 5);

  /* تحصينات: علّم الكل */
  await go('#/vac');
  const vacCount = await b.evalJS(`document.querySelectorAll('[data-act="vac:toggle"]').length`);
  for (let i = 0; i < vacCount; i++) { await b.evalJS(`document.querySelectorAll('[data-act="vac:toggle"]')[${i}].click()`); await sleep(60); }
  ck('التحصينات اتعلّمت (' + vacCount + ')', (await b.evalJS(`Object.keys(BR.core.S.cycles[0].vaccinesDone).length`)) === vacCount);

  /* بيع جزئي + فرزة */
  await go('#/sales');
  await openAct('sale:add');
  await setFields({ date: addDays(START, 33), birds: 400, totalKg: 1000, price: 62 });
  await okSheet();
  await openAct('sale:add');
  await setFields({ date: addDays(START, 34), birds: 572, totalKg: 1441, price: 61 });
  await okSheet();
  await openAct('manure:add');
  await setFields({ date: addDays(START, 34), amount: 3500 });
  await okSheet();
  ck('٣ سطور بيع', (await b.evalJS(`BR.core.S.cycles[0].sales.length`)) === 3);

  /* ---------- الحساب المستقل ---------- */
  console.log('\n-- مقارنة الأرقام بحساب مستقل --');
  const chicks = 1000;
  const deadTotal = daily.reduce((a, r) => a + r.dead + r.cull, 0);
  const live = chicks - deadTotal - 972;
  const mortPct = deadTotal / chicks * 100;
  const feedS = daily.reduce((a, r) => a + r.feed.s, 0);
  const feedG = daily.reduce((a, r) => a + r.feed.g, 0);
  const feedF = daily.reduce((a, r) => a + r.feed.f, 0);
  const feedTotal = feedS + feedG + feedF;
  const soldKg = 1000 + 1441, soldBirds = 400 + 572;
  const avgW = 2.520;
  const produced = soldKg + live * avgW;
  const saleAvg = soldKg / soldBirds;
  const fcr = feedTotal / produced;
  const priceS = 25500 / 1000, priceG = 25300 / 1000, priceF = 25200 / 1000;
  const feedCost = feedS * priceS + feedG * priceG + feedF * priceF;
  const chickCost = chicks * 18;
  const otherCost = costs.reduce((a, c) => a + c.amount, 0);
  const totalCost = chickCost + feedCost + otherCost;
  const revenue = 1000 * 62 + 1441 * 61 + 3500;
  const profit = revenue - totalCost;
  const livability = 100 - mortPct;
  const eef = livability * avgW / (35 * fcr) * 100;   /* الدورة مفتوحة: آخر وزنة */
  const costPerKg = totalCost / produced;

  await go('#/');
  const k = await kpis();
  console.log('  KPIs: ' + JSON.stringify(k));
  ck('الطيور الحية = ' + live, numOf(k['طيور حية']) === live, String(numOf(k['طيور حية'])));
  ck('النفوق % = ' + mortPct.toFixed(2), near(numOf(k['نفوق تراكمي']), mortPct, 0.005), String(numOf(k['نفوق تراكمي'])));
  ck('متوسط الوزن = ' + avgW, near(numOf(k['متوسط الوزن']), avgW, 0.0005), String(numOf(k['متوسط الوزن'])));
  ck('FCR = ' + fcr.toFixed(3), near(numOf(k['التحويل FCR']), fcr, 0.0006), String(numOf(k['التحويل FCR'])));
  ck('EEF = ' + eef.toFixed(0), near(numOf(k['الكفاءة الأوروبي']), eef, 0.6), String(numOf(k['الكفاءة الأوروبي'])));
  ck('تكلفة الكيلو = ' + costPerKg.toFixed(2), near(numOf(k['تكلفة الكيلو']), costPerKg, 0.006), String(numOf(k['تكلفة الكيلو'])));

  await go('#/sales');
  const pnl = await b.text('.pnl');
  ck('الإيراد في صفحة البيع = ' + revenue, pnl.replace(/,/g, '').includes(String(revenue)), pnl.replace(/\n/g, ' ').slice(0, 120));
  ck('الصافي في صفحة البيع = ' + Math.round(profit), pnl.replace(/,/g, '').includes(String(Math.round(profit))), pnl.replace(/\n/g, ' ').slice(0, 140));

  /* ---------- الإقفال ---------- */
  console.log('\n-- إقفال الدورة --');
  await go('#/');
  await b.click('[data-act="cycle:close"]');
  await sleep(200);
  const closeMsg = await b.text('.sheet');
  ck('رسالة الإقفال بتقول يوم ٣٥', /يوم\s*35/.test(closeMsg.replace(/\s+/g, ' ')), closeMsg.replace(/\s+/g, ' ').slice(0, 90));
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`);
  await sleep(500);
  const closedInfo = await b.evalJS(`(()=>{const c=BR.core.S.cycles[0];const r=BR.calc.computeCycle(c,BR.core.S.std,BR.calc.todayISO());return JSON.stringify({closed:c.closed,closeDay:c.closeDay,day:r.day,eefAge:r.eefAge,eef:r.eef});})()`);
  console.log('  ' + closedInfo);
  const ci = JSON.parse(closedInfo);
  ck('الدورة اتقفلت', ci.closed === true);
  ck('يوم الإقفال = ٣٥ (آخر يوم بيانات) مش عمر النهارده', ci.closeDay === 35, String(ci.closeDay));
  ck('EEF اتحسب على ٣٥ يوم', ci.eefAge === 35, String(ci.eefAge));

  /* ---------- التقرير والطباعة ---------- */
  console.log('\n-- التقرير والطباعة والتصدير --');
  await go('#/report');
  const rep = await b.text('.report');
  ck('التقرير فيه الصافي', rep.replace(/,/g, '').includes(String(Math.round(profit))), rep.replace(/\s+/g, ' ').slice(0, 120));
  ck('التقرير فيه الإجمالي والتكلفة', /التكاليف/.test(rep) && /الإيراد/.test(rep));
  const pdf = await b.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
  const pdfBuf = Buffer.from(pdf.data, 'base64');
  fs.writeFileSync(OUT + '/report.pdf', pdfBuf);
  const pages = (pdfBuf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ck('الطباعة طلعت PDF (' + pages + ' صفحة)', pdfBuf.length > 8000 && pages >= 1, 'bytes=' + pdfBuf.length);
  ck('الطباعة من غير النافبار والأزرار', !/أقسام البرنامج/.test(pdfBuf.toString('latin1')));

  /* تصدير نسخة احتياطية */
  await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
  await go('#/settings');
  await b.click('[data-act="set:export"]');
  await sleep(900);
  const files = fs.readdirSync(OUT).filter(f => f.startsWith('anbar-backup'));
  ck('النسخة الاحتياطية نزلت', files.length > 0, files.join(','));
  if (files.length) {
    const j = JSON.parse(fs.readFileSync(OUT + '/' + files[0], 'utf8'));
    ck('النسخة فيها الدورة وبياناتها', j.cycles && j.cycles.length === 1 && j.cycles[0].daily.length === 35);
    ck('النسخة فيها المعايير', !!(j.std && j.std.curve && j.std.curve.length > 30));
  }

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
  await b.shot(OUT + '/after-close-' + W + '.png', false);
} catch (e) {
  console.log('EXCEPTION: ' + e.message + '\n' + (e.stack || '').split('\n')[1]);
  fails.push('exception: ' + e.message);
} finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
