/* شارة البناء: تظهر في التطبيق الحقيقي، من غير أي إزاحة، ومرة واحدة. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };

const b = await launch({ width: 1440, height: 900, port: 9440 });
async function fresh() {
  await b.evalJS(`navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).then(()=>caches&&caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))))`).catch(() => { });
}
const measure = (sel) => b.evalJS(`(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'null';
  const r=el.getBoundingClientRect(); return JSON.stringify({h:Math.round(r.height), top:Math.round(r.top)});})()`);
const badge = () => b.evalJS(`(()=>{const n=document.querySelectorAll('.build-id');
  if(!n.length) return JSON.stringify({n:0});
  const e=n[0], r=e.getBoundingClientRect(), host=e.parentElement;
  const cs=getComputedStyle(e);
  return JSON.stringify({n:n.length, text:e.textContent.trim(), host:host.tagName+'.'+host.className,
    pos:cs.position, pe:cs.pointerEvents, fs:cs.fontSize, op:cs.opacity,
    bottom:Math.round(innerHeight-r.bottom), right:Math.round(innerWidth-r.right), left:Math.round(r.left),
    w:Math.round(r.width), h:Math.round(r.height)});})()`);

try {
  /* ---------- الدواجن: التطبيق الحقيقي ---------- */
  console.log('\n-- /broiler/ (مش الديمو) --');
  await b.goto(BASE + '/broiler/', 1600);
  await fresh();
  await b.goto(BASE + '/broiler/', 1600);
  await sleep(1200);
  if (await b.evalJS(`!!document.querySelector('[data-form="setup"]')`)) {
    await b.fill('[name="name"]', 'مزرعة الشارة');
    await b.fill('[name="c1"]', '123456');
    await b.fill('[name="c2"]', '123456');
    await b.submit('[data-form="setup"]');
    await sleep(700);
    await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
    await sleep(1200);
  }
  const headBefore = JSON.parse(await measure('header.top'));
  let bd = JSON.parse(await badge());
  ck('الشارة ظاهرة في الدواجن الحقيقي', bd.n >= 1, JSON.stringify(bd));
  ck('متحطة في الهيدر', /header/i.test(bd.host || ''), bd.host);
  ck('نصها رقم البناء', /^build \d{14}$/.test(bd.text || ''), bd.text);
  ck('absolute ومابتاخدش دوس', bd.pos === 'absolute' && bd.pe === 'none', bd.pos + '/' + bd.pe);
  ck('حجمها صغير (٠٫٦٤rem)', parseFloat(bd.fs) <= 10.3, bd.fs);
  /* الإزاحة: نقيس بالشارة ومن غيرها */
  await b.evalJS(`document.querySelectorAll('.build-id').forEach(e=>e.remove())`);
  await sleep(200);
  const headNo = JSON.parse(await measure('header.top'));
  await b.goto(BASE + '/broiler/', 1200);
  await sleep(900);
  const headYes = JSON.parse(await measure('header.top'));
  const mainYes = JSON.parse(await measure('.main'));
  await b.evalJS(`document.querySelectorAll('.build-id').forEach(e=>e.remove())`);
  await sleep(200);
  const mainNo = JSON.parse(await measure('.main'));
  ck('ارتفاع الهيدر زي ما هو (' + headYes.h + ')', headYes.h === headNo.h, headYes.h + ' vs ' + headNo.h);
  ck('موضع main زي ما هو (' + mainYes.top + ')', mainYes.top === mainNo.top, mainYes.top + ' vs ' + mainNo.top);

  /* شاشات تانية: شارة واحدة بس */
  for (const r of ['#/log', '#/settings', '#/history']) {
    await b.evalJS(`location.hash='${r}'`); await sleep(600);
    bd = JSON.parse(await badge());
    ck('شاشة ' + r + ': شارة واحدة', bd.n === 1, 'n=' + bd.n);
  }

  /* الموبايل */
  await b.viewport(390, 844, true);
  await b.evalJS(`location.hash='#/'`); await sleep(700);
  bd = JSON.parse(await badge());
  ck('الموبايل: الشارة ظاهرة وواحدة', bd.n === 1, JSON.stringify(bd));
  const overflow = await b.evalJS(`document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`);
  ck('الموبايل: مفيش تمدد أفقي', overflow === true);
  await b.shot('/tmp/qa/badge-390.png', false);
  await b.viewport(1440, 900, false);

  /* الديمو */
  await b.goto(BASE + '/broiler/?demo=1', 1800);
  await sleep(900);
  bd = JSON.parse(await badge());
  ck('الديمو: شارة واحدة برضه', bd.n === 1, JSON.stringify(bd));

  /* ---------- السنتر ---------- */
  console.log('\n-- /center/ --');
  await b.goto(BASE + '/center/', 1800);
  await sleep(1000);
  bd = JSON.parse(await badge());
  ck('الشارة ظاهرة في السنتر', bd.n >= 1, JSON.stringify(bd));
  ck('السنتر: في sideNote زي الأول', /side-note|sideNote/.test(bd.host || ''), bd.host);
  const noteH = await measure('#sideNote');
  ck('السنتر: الشارة جوه الملاحظة', noteH !== 'null', noteH);
  await b.shot('/tmp/qa/badge-center-1440.png', false);

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
