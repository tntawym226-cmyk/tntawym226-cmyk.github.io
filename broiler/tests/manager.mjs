/* مدير مزرعة حقيقي: دورة ٣٥ يوم كاملة من الشاشة، أرقام متقاطعة، وكل الشاشات. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const OUT = '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

const problems = [];
function check(name, cond, extra = '') {
  if (cond) console.log('  ok   ' + name);
  else { console.log('  FAIL ' + name + '  ' + extra); problems.push(name + ' :: ' + extra); }
}

/* ---------- الخطة ---------- */
const START = '2026-11-10';          // اليوم ٣٥ = ٢٠٢٦-١٢-١٤
const CHICKS = 1000;
const CHICK_PRICE = 18;
const DEAD = { 1: 3, 2: 2, 3: 2, 5: 1, 7: 2, 9: 1, 11: 1, 13: 1, 15: 2, 17: 1, 19: 1, 21: 2, 23: 1, 25: 1, 27: 1, 29: 2, 31: 1, 33: 1, 35: 1 };
const CULL = { 10: 2, 24: 1 };
const WEIGH = [[7, 50, 10.0], [14, 50, 28.0], [21, 50, 55.0], [28, 50, 87.5], [35, 50, 110.0]];
const FEEDS = [['2026-11-10', 's', 20, 50, 25500], ['2026-11-19', 'g', 30, 50, 25300], ['2026-12-01', 'f', 30, 50, 25200]];
const COSTS = [['2026-11-10', 'med', 3200], ['2026-11-10', 'lab', 4500], ['2026-11-14', 'util', 2600], ['2026-11-10', 'litter', 1500]];
const SALES = [['2026-12-13', 400, 880, 62], ['2026-12-14', 550, 1210, 61]];
const MANURE = 1200;

function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) + n * 86400000);
  return t.toISOString().slice(0, 10);
}

/* العلف اليومي: منحنى بسيط واقعي (جرام للطير) */
const plan = [];
for (let d = 1; d <= 35; d++) {
  const perBird = 14 + 5.3 * (d - 1);
  plan.push({ d, date: addDays(START, d - 1), perBird });
}
/* live birds قبل كل يوم، عشان العلف يتحسب على الطيور الحية */
let live = CHICKS;
let expFeed = 0, expDead = 0, expCull = 0, expWater = 0;
const expFeedPhase = { s: 0, g: 0, f: 0 };
plan.forEach(p => {
  p.dead = DEAD[p.d] || 0;
  p.cull = CULL[p.d] || 0;
  p.feed = Math.round(p.perBird * live / 1000);
  p.water = Math.round(p.feed * 1.8);
  p.temp = Math.max(24, 34 - p.d * 0.3);
  const ph = p.d <= 11 ? 's' : (p.d <= 24 ? 'g' : 'f');
  p.phase = ph;
  expFeed += p.feed; expFeedPhase[ph] += p.feed;
  expDead += p.dead; expCull += p.cull; expWater += p.water;
  live -= p.dead + p.cull;
});

const expSoldBirds = SALES.reduce((a, s) => a + s[1], 0);
const expSoldKg = SALES.reduce((a, s) => a + s[2], 0);
const expLive = CHICKS - expDead - expCull - expSoldBirds;
const lastW = WEIGH[WEIGH.length - 1];
const expAvgW = lastW[2] / lastW[1];
const expProduced = expSoldKg + expLive * expAvgW;
const expFcr = expFeed / expProduced;
const expMortPct = (expDead + expCull) / CHICKS * 100;
const bought = { s: 0, g: 0, f: 0 }, boughtCost = { s: 0, g: 0, f: 0 };
FEEDS.forEach(([date, ph, bags, kgBag, price]) => {
  const kg = bags * kgBag;
  bought[ph] += kg; boughtCost[ph] += kg / 1000 * price;
});
const pricePerKg = { s: boughtCost.s / bought.s, g: boughtCost.g / bought.g, f: boughtCost.f / bought.f };
const expFeedCost = expFeedPhase.s * pricePerKg.s + expFeedPhase.g * pricePerKg.g + expFeedPhase.f * pricePerKg.f;
const expOther = COSTS.reduce((a, c) => a + c[2], 0);
const expTotalCost = CHICKS * CHICK_PRICE + expFeedCost + expOther;
const expRevenue = SALES.reduce((a, s) => a + s[2] * s[3], 0) + MANURE;
const expProfit = expRevenue - expTotalCost;
const expCostPerKg = expTotalCost / expProduced;
const expEef = (100 - expMortPct) * expAvgW / (35 * expFcr) * 100;

console.log('=== المتوقع (محسوب برة البرنامج) ===');
console.log({ expDead: expDead + expCull, expMortPct: +expMortPct.toFixed(3), expFeed, expLive, expProduced: +expProduced.toFixed(2),
  expFcr: +expFcr.toFixed(4), expFeedCost: +expFeedCost.toFixed(2), expTotalCost: +expTotalCost.toFixed(2),
  expRevenue, expProfit: +expProfit.toFixed(2), expCostPerKg: +expCostPerKg.toFixed(3), expEef: +expEef.toFixed(1) });

const b = await launch({ width: 1440, height: 900, port: 9351 });
const near = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function setFields(map) {
  const js = `(()=>{const m=${JSON.stringify(map)};let miss=[];
    for (const k in m){const el=document.querySelector('[name="'+k+'"]'); if(!el){miss.push(k);continue;}
      el.value=m[k]; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));}
    return miss.join(',');})()`;
  return b.evalJS(js);
}
async function okSheet() {
  await b.evalJS(`(()=>{const x=document.querySelector('.sheet [data-ok]'); if(!x) return 'no'; x.click(); return 'ok';})()`);
  await sleep(120);
}
async function formErr() {
  return b.evalJS(`(()=>{const e=document.querySelector('.sheet .form-err'); return e && !e.hidden ? e.textContent : '';})()`);
}

try {
  await b.goto(BASE + '/broiler/', 1200);
  /* ---- أول تشغيل ---- */
  check('شاشة أول تشغيل', await b.evalJS(`!!document.querySelector('[data-form="setup"]')`));
  await setFields({ name: 'عنبر ١ — شبين الكوم', c1: '123456', c2: '123456' });
  await b.submit('[data-form="setup"]');
  await sleep(900);
  check('فتح بعد الكود', await b.evalJS(`!document.getElementById('app').hidden`));

  /* ---- دورة جديدة من ٣٥ يوم ---- */
  await b.evalJS(`location.hash='#/cycle/new'`); await sleep(500);
  await setFields({ name: 'دورة نوفمبر', start: START, chicks: String(CHICKS), chickPrice: String(CHICK_PRICE), targetDays: '35' });
  await okSheet(); await sleep(500);
  const day1 = await b.evalJS(`BR.core.compute(BR.core.curCycle()).day`);
  check('اليوم = ٣٥', day1 === 35, 'day=' + day1);

  /* ---- ٣٥ يوم إدخال من الشاشة ---- */
  let firstErr = null;
  for (const p of plan) {
    await b.click('[data-act="daily:quick"]');
    await sleep(60);
    const miss = await setFields({
      date: p.date, dead: String(p.dead), cull: String(p.cull), water: String(p.water),
      fs: p.phase === 's' ? String(p.feed) : '', fg: p.phase === 'g' ? String(p.feed) : '',
      ff: p.phase === 'f' ? String(p.feed) : '', temp: String(p.temp), note: ''
    });
    if (miss && !firstErr) firstErr = 'حقل ناقص: ' + miss;
    await okSheet();
    await sleep(40);
  }
  await sleep(300);
  const afterLog = await b.evalJS(`(()=>{const c=BR.core.curCycle();return JSON.stringify({n:c.daily.length, entries:BR.core.compute(c).entries});})()`);
  const al = JSON.parse(afterLog);
  check('٣٥ إدخال محفوظين', al.n === 35, afterLog);
  check('كلهم داخل الحساب', al.entries === 35, afterLog);
  if (firstErr) check('كل الحقول موجودة في الشيت', false, firstErr);

  /* ---- الأوزان ---- */
  for (const [d, birds, kg] of WEIGH) {
    await b.evalJS(`location.hash='#/weights'`); await sleep(180);
    await b.click('[data-act="w:add"]'); await sleep(60);
    await setFields({ date: addDays(START, d - 1), birds: String(birds), totalKg: String(kg) });
    await okSheet(); await sleep(50);
  }
  check('٥ وزنات', await b.evalJS(`BR.core.curCycle().weights.length`) === 5);

  /* ---- العلف ---- */
  for (const [date, ph, bags, kgBag, price] of FEEDS) {
    await b.evalJS(`location.hash='#/feed'`); await sleep(180);
    await b.click('[data-act="feed:add"]'); await sleep(60);
    await setFields({ date, phase: ph, bags: String(bags), kgPerBag: String(kgBag), pricePerTon: String(price) });
    await okSheet(); await sleep(50);
  }
  check('٣ توريدات', await b.evalJS(`BR.core.curCycle().feeds.length`) === 3);

  /* ---- التكاليف ---- */
  for (const [date, cat, amount] of COSTS) {
    await b.evalJS(`location.hash='#/cost'`); await sleep(180);
    await b.click('[data-act="cost:add"]'); await sleep(60);
    await setFields({ date, cat, amount: String(amount) });
    await okSheet(); await sleep(50);
  }
  check('٤ مصاريف', await b.evalJS(`BR.core.curCycle().costs.length`) === 4);

  /* ---- التحصينات: علّم اللي فات ---- */
  await b.evalJS(`location.hash='#/vac'`); await sleep(400);
  const vacN = await b.evalJS(`document.querySelectorAll('[data-act="vac:toggle"]').length`);
  const dueN = await b.evalJS(`document.querySelectorAll('.vac--done,.vac--due,.vac--late').length`);
  check('التحصينات ظهرت', vacN >= 10, 'n=' + vacN);
  /* علّم أول ٨ (كل اللي أيامهم عدّت) */
  const toMark = await b.evalJS(`(()=>{const a=[...document.querySelectorAll('.vac')];let n=0;a.forEach((li,i)=>{const s=li.className;if(/vac--late|vac--due|vac--done/.test(s)){li.querySelector('[data-act="vac:toggle"]').click();n++;}});return n;})()`);
  await sleep(500);
  check('علّمت التحصينات المستحقة', toMark > 0, 'n=' + toMark);

  /* ---- البيع والفرزة ---- */
  await b.evalJS(`location.hash='#/sales'`); await sleep(300);
  for (const [date, birds, kg, price] of SALES) {
    await b.click('[data-act="sale:add"]'); await sleep(60);
    await setFields({ date, birds: String(birds), totalKg: String(kg), price: String(price) });
    await okSheet(); await sleep(60);
  }
  await b.click('[data-act="manure:add"]'); await sleep(60);
  await setFields({ date: '2026-12-14', amount: String(MANURE) });
  await okSheet(); await sleep(300);

  /* ---- الأرقام: تقاطع مع الحساب الخارجي ---- */
  const r = JSON.parse(await b.evalJS(`JSON.stringify(BR.core.compute(BR.core.curCycle()))`));
  const show = { day: r.day, live: r.liveBirds, dead: r.deadTotal, mortPct: +r.mortPct.toFixed(3),
    feed: r.feed.total, avgW: +r.avgWeight.toFixed(4), produced: +r.producedKg.toFixed(2),
    fcr: r.fcr && +r.fcr.toFixed(4), feedCost: +r.feedCost.toFixed(2), totalCost: +r.totalCost.toFixed(2),
    revenue: r.revenue, profit: +r.profit.toFixed(2), costPerKg: r.costPerKg && +r.costPerKg.toFixed(3),
    eef: r.eef && +r.eef.toFixed(1), stock: r.stockTotal };
  console.log('=== اللي البرنامج طلعه ===\n' + JSON.stringify(show));

  check('اليوم', r.day === 35, r.day);
  check('نافق كلي', r.deadTotal === expDead + expCull, r.deadTotal + ' vs ' + (expDead + expCull));
  check('نفوق %', near(r.mortPct, expMortPct, 0.001), r.mortPct + ' vs ' + expMortPct);
  check('طيور حية', r.liveBirds === expLive, r.liveBirds + ' vs ' + expLive);
  check('علف مستهلك', r.feed.total === expFeed, r.feed.total + ' vs ' + expFeed);
  check('علف بالمراحل', r.feed.s === expFeedPhase.s && r.feed.g === expFeedPhase.g && r.feed.f === expFeedPhase.f,
    JSON.stringify(r.feed) + ' vs ' + JSON.stringify(expFeedPhase));
  check('متوسط الوزن', near(r.avgWeight, expAvgW, 1e-6), r.avgWeight + ' vs ' + expAvgW);
  check('الوزن المنتج', near(r.producedKg, expProduced, 0.05), r.producedKg + ' vs ' + expProduced);
  check('FCR', near(r.fcr, expFcr, 0.002), r.fcr + ' vs ' + expFcr);
  check('تكلفة العلف', near(r.feedCost, expFeedCost, 1), r.feedCost + ' vs ' + expFeedCost);
  check('التكلفة الكلية', near(r.totalCost, expTotalCost, 1), r.totalCost + ' vs ' + expTotalCost);
  check('الإيراد', r.revenue === expRevenue, r.revenue + ' vs ' + expRevenue);
  check('الصافي', near(r.profit, expProfit, 1), r.profit + ' vs ' + expProfit);
  check('تكلفة الكيلو', near(r.costPerKg, expCostPerKg, 0.005), r.costPerKg + ' vs ' + expCostPerKg);
  check('الكفاءة الأوروبي', near(r.eef, expEef, 0.6), r.eef + ' vs ' + expEef);
  check('المخزون = مشترى - مستهلك', near(r.stockTotal, 4000 - expFeed, 0.01), r.stockTotal);
  check('المياه', r.water === expWater, r.water + ' vs ' + expWater);

  /* ---- الشاشات: ١٤٤٠ و٣٩٠ ---- */
  const routes = [['#/', 'home'], ['#/log', 'log'], ['#/weights', 'weights'], ['#/feed', 'feed'],
    ['#/vac', 'vac'], ['#/cost', 'cost'], ['#/sales', 'sales'], ['#/history', 'history'],
    ['#/settings', 'settings'], ['#/report', 'report']];
  for (const [w, h, tag] of [[1440, 900, '1440'], [390, 844, '390']]) {
    await b.viewport(w, h, w < 500);
    for (const [hash, name] of routes) {
      await b.evalJS(`location.hash='${hash}'`); await sleep(420);
      const o = JSON.parse(await b.evalJS(`(()=>{const de=document.documentElement;
        return JSON.stringify({sw:de.scrollWidth, cw:de.clientWidth, txt:(document.querySelector('.main')||{}).innerText.length||0});})()`));
      if (o.sw > o.cw + 1) problems.push('تمدد أفقي ' + name + '@' + tag + ' ' + o.sw + '>' + o.cw);
      if (o.txt < 40) problems.push('صفحة فاضية ' + name + '@' + tag);
      await b.shot(`${OUT}/m-${name}-${tag}.png`, true);
    }
  }
  console.log('صور: ' + routes.length * 2);

  /* ---- حالات حدّية ---- */
  await b.viewport(1440, 900, false);
  await b.evalJS(`location.hash='#/'`); await sleep(300);

  /* ١) إدخال بتاريخ بكرة */
  await b.click('[data-act="daily:quick"]'); await sleep(80);
  await setFields({ date: addDays(START, 35), dead: '1' });
  await okSheet(); await sleep(150);
  let e1 = await formErr();
  check('تاريخ بكرة مرفوض', !!e1, 'err=' + e1);
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(200);

  /* ٢) نفوق أكبر من عدد الكتاكيت */
  await b.click('[data-act="daily:quick"]'); await sleep(80);
  await setFields({ date: addDays(START, 34), dead: '2000' });
  await okSheet(); await sleep(150);
  let e2 = await formErr();
  check('نفوق أكبر من الكتاكيت مرفوض', !!e2, 'err=' + e2);
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(200);

  /* ٣) بيع أكبر من الحي */
  await b.evalJS(`location.hash='#/sales'`); await sleep(300);
  await b.click('[data-act="sale:add"]'); await sleep(80);
  await setFields({ date: '2026-12-14', birds: '500', totalKg: '1100', price: '60' });
  await okSheet(); await sleep(150);
  let e3 = await formErr();
  check('بيع أكبر من الطيور الحية مرفوض', !!e3, 'err=' + e3);
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(200);

  /* ٤) وزنة صفر */
  await b.evalJS(`location.hash='#/weights'`); await sleep(300);
  await b.click('[data-act="w:add"]'); await sleep(80);
  await setFields({ date: '2026-12-14', birds: '0', totalKg: '0' });
  await okSheet(); await sleep(150);
  let e4 = await formErr();
  check('وزنة صفر مرفوضة', !!e4, 'err=' + e4);
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(200);

  /* ٥) مصروف صفر */
  await b.evalJS(`location.hash='#/cost'`); await sleep(300);
  await b.click('[data-act="cost:add"]'); await sleep(80);
  await setFields({ date: '2026-12-14', amount: '0' });
  await okSheet(); await sleep(150);
  let e5 = await formErr();
  check('مصروف صفر مرفوض', !!e5, 'err=' + e5);
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(200);

  /* ٦) دورة بتاريخ في المستقبل */
  await b.evalJS(`location.hash='#/cycle/new'`); await sleep(400);
  await setFields({ name: 'مستقبل', start: addDays(START, 60), chicks: '100' });
  await okSheet(); await sleep(200);
  let e6 = await formErr();
  check('دورة بتاريخ مستقبل مرفوضة', !!e6, 'err=' + e6);
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(200);

  /* ٧) حقل فاضي تماماً (إدخال يوم كله أصفار) */
  await b.evalJS(`location.hash='#/'`); await sleep(300);
  const before = await b.evalJS(`BR.core.curCycle().daily.length`);
  await b.click('[data-act="daily:quick"]'); await sleep(80);
  await setFields({ date: '2026-12-12', dead: '', cull: '', water: '', fs: '', fg: '', ff: '', temp: '' });
  await okSheet(); await sleep(200);
  const afterEmpty = await b.evalJS(`BR.core.curCycle().daily.length`);
  console.log('  إدخال كله فاضي: قبل ' + before + ' بعد ' + afterEmpty);

  /* ٨) إقفال الدورة من الشاشة */
  const closeBtn = await b.evalJS(`!!document.querySelector('[data-act="cycle:close"]')`);
  check('زر إقفال الدورة موجود في الشاشة', closeBtn, 'مفيش زر للاقفال');

  /* ٩) أرقام كبيرة: تنسيق */
  console.log('  fmt 1234567.891 = ' + await b.evalJS(`BR.calc.fmtNum(1234567.891,2)`));
  console.log('  fmt -0.001 = ' + await b.evalJS(`BR.calc.fmtNum(-0.001,2)`));
  console.log('  fmt null = ' + await b.evalJS(`BR.calc.fmtNum(null,2)`));

  check('مفيش أخطاء JS', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 3)));
} catch (e) {
  console.log('EXCEPTION: ' + e.message);
  problems.push('exception: ' + e.message);
} finally {
  await b.close();
}
console.log('\n' + (problems.length ? 'مشاكل (' + problems.length + '):\n' + problems.join('\n') : 'كله تمام'));
process.exit(problems.length ? 1 : 0);
