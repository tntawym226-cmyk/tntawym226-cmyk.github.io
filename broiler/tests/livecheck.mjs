/* فحص النسخة الحية بعد النشر. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const LIVE = 'https://tantawe.pages.dev/broiler/';
const OUT = '/tmp/live';
fs.mkdirSync(OUT, { recursive: true });
const bad = [];
const ck = (n, c, x = '') => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : '  ' + x)); if (!c) bad.push(n + ' ' + x); };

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
    const feed = Math.round((14 + 5.3 * (d - 1)) * live / 1000);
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

const b = await launch({ width: 1440, height: 900, port: 9365 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  await b.goto(LIVE, 3500);
  const html = await b.evalJS(`document.documentElement.innerHTML`);
  ck('نسخة جديدة على النت (v=20261214b)', html.includes('v=20261214b'));
  ck('مفيش بيكن تحليلات', !html.includes('cloudflareinsights'));
  ck('noindex موجود', await b.evalJS(`(document.querySelector('meta[name="robots"]')||{}).content==='noindex,nofollow,noarchive,nosnippet,noimageindex'`));

  await b.evalJS(`(()=>{const f=document.querySelector('[data-form="setup"]');
    f.querySelector('[name=name]').value='عنبر ١ — شبين الكوم';
    f.querySelector('[name=c1]').value='123456'; f.querySelector('[name=c2]').value='123456';
    f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));})()`);
  await sleep(1200);
  const A = makeCycle('2026-11-10', 1000, 'c1', 'دورة نوفمبر');
  const B = makeCycle('2026-09-20', 1200, 'c2', 'دورة سبتمبر'); B.closed = true; B.closeDay = 35;
  await b.evalJS(`(()=>{const S=BR.core.S;
    S.farm={name:'عنبر ١ — شبين الكوم',owner:'محمد طنطاوي',phone:'01000000000',place:'شبين الكوم'};
    S.cycles=${JSON.stringify([B, A])}; S.cur='c1'; BR.core.save(); BR.app.render();})()`);
  await sleep(700);

  ck('زر إقفال الدورة موجود على النت', await b.evalJS(`!!document.querySelector('[data-act="cycle:close"]')`));
  ck('الأرقام السالبة بالـ LRM', await b.evalJS(`BR.calc.fmtNum(-314,0).charCodeAt(0)===0x200e`));
  const kpis = await b.evalJS(`document.querySelector('.kpis').innerText`);
  ck('الأرقام ظاهرة', kpis.includes('1.665') || kpis.includes('55.87'), kpis.slice(0, 100));
  await b.shot(`${OUT}/live-home-1440.png`, false);

  await b.evalJS(`location.hash='#/history'`); await sleep(700);
  await b.shot(`${OUT}/live-history-1440.png`, false);

  await b.viewport(390, 844, true); await sleep(400);
  await b.evalJS(`location.hash='#/log'`); await sleep(700);
  const h = await b.evalJS(`document.documentElement.scrollHeight`);
  ck('اليوميات على الموبايل مختصرة', h < 4200, 'h=' + h);
  await b.shot(`${OUT}/live-log-390.png`, false);

  await b.evalJS(`location.hash='#/'`); await sleep(600);
  await b.shot(`${OUT}/live-home-390.png`, false);

  /* اقفال على النت */
  await b.viewport(1440, 900, false); await sleep(300);
  await b.evalJS(`location.hash='#/'`); await sleep(500);
  await b.evalJS(`document.querySelector('[data-act="cycle:close"]').click()`); await sleep(400);
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(700);
  ck('الإقفال شغال على النت', await b.evalJS(`BR.core.curCycle().closed===true`));
  await b.shot(`${OUT}/live-home-closed-1440.png`, false);

  ck('مفيش أخطاء JS', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 3)));
} catch (e) {
  console.log('EXCEPTION ' + e.message); bad.push(e.message);
} finally { await b.close(); }
console.log(bad.length ? '\nمشاكل: ' + bad.join(' | ') : '\nالنسخة الحية تمام');
process.exit(bad.length ? 1 : 0);
