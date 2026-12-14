/* إثبات الإصلاحات على الشاشة: إقفال الدورة، اليوميات على الموبايل، الأرقام السالبة، والسجل. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const OUT = process.env.OUT || '/tmp/final';
fs.mkdirSync(OUT, { recursive: true });

function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10);
}
function makeCycle(start, chicks, id, name) {
  const cy = { id, name, house: '', start, chicks, chickPrice: 18, targetDays: 35, closed: false, closeDay: 0,
    daily: [], weights: [], feeds: [], costs: [], sales: [], vaccinesDone: {}, notes: '' };
  let live = chicks;
  for (let d = 1; d <= 35; d++) {
    const dead = (d % 6 === 0 ? 2 : (d % 3 === 0 ? 1 : 0));
    const cull = d === 10 ? 2 : 0;
    const perBird = 14 + 5.3 * (d - 1);
    const feed = Math.round(perBird * live / 1000);
    const ph = d <= 11 ? 's' : (d <= 24 ? 'g' : 'f');
    cy.daily.push({ id: id + 'd' + d, date: addDays(start, d - 1), dead, cull,
      feed: ph === 's' ? { s: feed, g: 0, f: 0 } : (ph === 'g' ? { s: 0, g: feed, f: 0 } : { s: 0, g: 0, f: feed }),
      water: Math.round(feed * 1.8), temp: Math.max(24, 34 - d * 0.3), note: d === 7 ? 'تحصين هيتشنر + IB' : '' });
    live -= dead + cull;
  }
  [[7, 50, 10.0], [14, 50, 28.0], [21, 50, 55.0], [28, 50, 87.5], [35, 50, 110.0]].forEach(([d, birds, kg], i) => {
    cy.weights.push({ id: id + 'w' + i, date: addDays(start, d - 1), birds, totalKg: kg, note: '' });
  });
  cy.feeds.push({ id: id + 'f1', date: start, phase: 's', bags: 20, kgPerBag: 50, pricePerTon: 25500, note: '' });
  cy.feeds.push({ id: id + 'f2', date: addDays(start, 9), phase: 'g', bags: 30, kgPerBag: 50, pricePerTon: 25300, note: '' });
  cy.feeds.push({ id: id + 'f3', date: addDays(start, 21), phase: 'f', bags: 30, kgPerBag: 50, pricePerTon: 25200, note: '' });
  cy.costs.push({ id: id + 'k1', date: start, cat: 'med', amount: 3200, note: 'تحصينات وأدوية' });
  cy.costs.push({ id: id + 'k2', date: start, cat: 'lab', amount: 4500, note: 'عامل العنبر' });
  cy.costs.push({ id: id + 'k3', date: addDays(start, 4), cat: 'util', amount: 2600, note: 'كهرباء وغاز' });
  cy.costs.push({ id: id + 'k4', date: start, cat: 'litter', amount: 1500, note: 'نقدة' });
  cy.sales.push({ id: id + 's1', kind: 'bird', date: addDays(start, 33), birds: 400, totalKg: 880, price: 62, note: 'تاجر المنوفية' });
  cy.sales.push({ id: id + 's2', kind: 'bird', date: addDays(start, 34), birds: 550, totalKg: 1210, price: 61, note: '' });
  cy.sales.push({ id: id + 's3', kind: 'manure', date: addDays(start, 34), amount: 1200, note: 'فرزة' });
  for (let i = 0; i < 9; i++) cy.vaccinesDone['v' + i] = addDays(start, 1);
  return cy;
}

const b = await launch({ width: 1440, height: 900, port: 9361 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bad = [];
const ck = (n, c, x = '') => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : '  ' + x)); if (!c) bad.push(n + ' ' + x); };

async function view(w, h) { await b.viewport(w, h, w < 500); await sleep(260); }
async function shot(name) { await b.shot(`${OUT}/${name}.png`, false); }

try {
  await b.goto(BASE + '/broiler/', 1000);
  await b.evalJS(`(()=>{const f=document.querySelector('[data-form="setup"]');
    f.querySelector('[name=name]').value='عنبر ١ — شبين الكوم';
    f.querySelector('[name=c1]').value='123456'; f.querySelector('[name=c2]').value='123456';
    f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));})()`);
  await sleep(800);
  const A = makeCycle('2026-11-10', 1000, 'c1', 'دورة نوفمبر');
  const B = makeCycle('2026-09-20', 1200, 'c2', 'دورة سبتمبر'); B.closed = true; B.closeDay = 35;
  await b.evalJS(`(()=>{const S=BR.core.S;
    S.farm={name:'عنبر ١ — شبين الكوم',owner:'محمد طنطاوي',phone:'01000000000',place:'شبين الكوم'};
    S.cycles=${JSON.stringify([B, A])}; S.cur='c1'; BR.core.save(); BR.app.render();})()`);
  await sleep(500);

  await view(1440, 900); await b.evalJS(`location.hash='#/'`); await sleep(500);
  await shot('01-home-open-1440');

  /* ---- إقفال الدورة من الشاشة ---- */
  await b.evalJS(`document.querySelector('[data-act="cycle:close"]').click()`); await sleep(300);
  const msg = await b.evalJS(`(document.querySelector('.sheet .sheet-p')||{}).textContent||''`);
  await shot('02-close-confirm-1440');
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(500);
  const closed = JSON.parse(await b.evalJS(`JSON.stringify((()=>{const c=BR.core.curCycle();const r=BR.core.compute(c);
    return {closed:c.closed, day:r.day, closeDay:c.closeDay, eef:r.eef, fcr:r.fcr, eefAge:r.eefAge, profit:r.profit, alerts:r.alerts.length};})())`));
  ck('الدورة اتقفلت', closed.closed === true, JSON.stringify(closed));
  ck('اليوم اتثبت على ٣٥', closed.day === 35, JSON.stringify(closed));
  ck('EEF بقى على وزن البيع', closed.eefAge === 35, JSON.stringify(closed));
  ck('مفيش زر تسجيل بعد الإقفال', !(await b.evalJS(`!!document.querySelector('[data-act="daily:quick"]')`)));
  await shot('03-home-closed-1440');

  /* ---- إعادة الفتح ---- */
  await b.evalJS(`document.querySelector('[data-act="cycle:reopen"]').click()`); await sleep(250);
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(450);
  ck('الدورة رجعت مفتوحة', await b.evalJS(`!BR.core.curCycle().closed`));

  /* ---- السجل ---- */
  await view(1440, 900);
  await b.evalJS(`location.hash='#/history'`); await sleep(450);
  await shot('04-history-1440');
  const hist = await b.evalJS(`document.querySelector('.tbl').innerText`);
  ck('السجل فيه تاريخ مقروء', /\d\d\/\d\d\/\d{4}/.test(hist), hist.slice(0, 80));

  /* ---- الأوزان: سالب بالمكان الصح ---- */
  await b.evalJS(`location.hash='#/weights'`); await sleep(450);
  await shot('05-weights-1440');
  const wTxt = await b.evalJS(`document.querySelector('.tbl').innerText`);
  ck('النسبة السالبة في مكانها', /-12\.7%|-1[0-9]\.[0-9]%/.test(wTxt), wTxt.slice(0, 120));

  /* ---- البيع: كارت الفرزة مليان ---- */
  await b.evalJS(`location.hash='#/sales'`); await sleep(450);
  await shot('06-sales-1440');
  const saleTxt = await b.evalJS(`document.querySelector('.main').innerText`);
  ck('الفرزة فيها إجمالي وعدد', saleTxt.includes('إجمالي الفرزة') && saleTxt.includes('1,200'), saleTxt.slice(0, 200));

  /* ---- اليوميات على الموبايل ---- */
  await view(390, 844);
  await b.evalJS(`location.hash='#/log'`); await sleep(450);
  await shot('07-log-390');
  const h390 = await b.evalJS(`document.documentElement.scrollHeight`);
  ck('اليوميات على الموبايل أقصر من ٤٠٠٠', h390 < 4000, 'h=' + h390);
  ck('الجدول مخفي على الموبايل', await b.evalJS(`getComputedStyle(document.querySelector('.log-t')).display==='none'`));

  /* ---- التقرير ---- */
  await view(1440, 900);
  await b.evalJS(`location.hash='#/report'`); await sleep(500);
  await shot('08-report-1440');

  /* ---- شيت الإدخال: يوم متسجل قبل كده ---- */
  await view(1440, 900);
  await b.evalJS(`location.hash='#/'`); await sleep(400);
  await b.evalJS(`document.querySelector('[data-act="daily:quick"]').click()`); await sleep(250);
  const d30 = addDays('2026-11-10', 29);
  await b.evalJS(`(()=>{const i=document.querySelector('[name="date"]'); i.value='${d30}';
    i.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await sleep(250);
  const pref = JSON.parse(await b.evalJS(`JSON.stringify({note:!document.querySelector('.dup-note').hidden,
    dead:document.querySelector('[name=dead]').value, feed:document.querySelector('[name=fg]').value+document.querySelector('[name=ff]').value})`));
  ck('اليوم المتسجل بيجيب أرقامه', pref.note === true && Number(pref.dead) > 0, JSON.stringify(pref));
  await shot('09-daily-prefill-1440');
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(200);

  if (b.errors.length) bad.push('JS: ' + b.errors.slice(0, 3).join(' | '));
} catch (e) {
  console.log('EXCEPTION ' + e.message); bad.push(e.message);
} finally { await b.close(); }
console.log(bad.length ? '\nمشاكل: ' + bad.join(' | ') : '\nكله تمام');
process.exit(bad.length ? 1 : 0);
