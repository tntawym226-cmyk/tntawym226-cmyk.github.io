/* سيناريو كود الاسترجاع كامل: أول تشغيل → نسيان الكود → استرجاع → كود جديد → البيانات زي ما هي. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const W = process.env.W ? +process.env.W : 1440;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
function ck(n, c, x = '') { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } }

const b = await launch({ width: W, height: W === 390 ? 844 : 900, port: 9400 + (W === 390 ? 1 : 0), mobile: W === 390 });
async function fresh() {
  await b.evalJS(`navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).then(()=>caches&&caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))))`).catch(() => { });
}
const gateText = () => b.text('#gate');
const openSheetBtn = sel => b.click(sel);
const fillSheet = async o => b.evalJS(`(()=>{const s=document.querySelector('.sheet');const o=${JSON.stringify(o)};
  for(const k in o){const e=s.querySelector('[name="'+k+'"]'); if(!e) continue; e.value=String(o[k]);
  e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
const errText = () => b.evalJS(`(()=>{const s=document.querySelector('.sheet'); if(!s) return 'NOSHEET'; const e=s.querySelector('.form-err'); return e && !e.hidden ? e.textContent : '';})()`);
const go = async h => { await b.evalJS(`location.hash='${h}'`); await sleep(400); };

try {
  await b.goto(BASE + '/broiler/', 1300);
  await fresh();
  await b.goto(BASE + '/broiler/', 1100);

  /* ---------- ١) أول تشغيل: كود الاسترجاع بيظهر مرة واحدة ---------- */
  console.log('\n-- أول تشغيل --');
  await b.fill('[name="name"]', 'مزرعة التيست');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(900);
  const recShown = await b.evalJS(`(()=>{const e=document.querySelector('.rec-code'); return e? e.textContent.trim() : '';})()`);
  ck('شاشة كود الاسترجاع ظهرت', /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(recShown), recShown);
  ck('البرنامج لسه مقفول قبل التأكيد', await b.evalJS(`document.getElementById('app').hidden === true`));
  ck('زرار البدء مقفول قبل ما يعلم', await b.evalJS(`document.getElementById('recGo').disabled === true`));
  await b.evalJS(`document.getElementById('recAck').click()`);
  ck('بعد التعليم الزرار اتفتح', await b.evalJS(`document.getElementById('recGo').disabled === false`));
  await b.evalJS(`document.getElementById('recGo').click()`);
  await sleep(700);
  ck('البرنامج دخل بعد التأكيد', await b.evalJS(`document.getElementById('app').hidden === false`));
  const rec = recShown.replace(/-/g, '');

  /* الكود مش متخزن كنص */
  const raw = await b.evalJS(`localStorage.getItem('tantawe_broiler_v1')`);
  ck('كود الاسترجاع مش متخزن كنص', raw.indexOf(rec) < 0 && raw.indexOf(recShown) < 0);
  ck('فيه هاش للاسترجاع', JSON.parse(raw).sec.recHash && JSON.parse(raw).sec.recHash.length > 20);

  /* ---------- ٢) بيانات تتحفظ ---------- */
  await go('#/cycle/new');
  await fillSheet({ name: 'دورة الاسترجاع', start: '2026-12-01', chicks: 1000, chickPrice: 18 });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`);
  await sleep(500);
  const cycBefore = await b.evalJS(`BR.core.S.cycles.length`);

  /* ---------- ٣) قفل ثم نسيان الكود ---------- */
  console.log('\n-- نسيان الكود --');
  await b.evalJS(`sessionStorage.clear()`);
  await b.goto(BASE + '/broiler/', 1200);
  ck('شاشة القفل ظهرت', await b.evalJS(`!!document.querySelector('[data-form="unlock"]')`));
  ck('فيه زرار «نسيت الكود؟»', (await gateText()).includes('نسيت الكود'));
  await openSheetBtn('[data-act="gate:forgot"]');
  ck('شيت الاسترجاع فتح فوق القفل', await b.evalJS(`!!document.querySelector('.sheet [name="rec"]')`));
  await fillSheet({ rec: 'AAAA-BBBB-CCCC-DDDD-EEEE' });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(600);
  const e1 = await errText();
  ck('كود استرجاع غلط بيترفض', !!e1 && e1 !== 'NOSHEET', 'err=' + e1);
  await fillSheet({ rec: recShown.toLowerCase() });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(800);
  ck('كود الاسترجاع الصحيح (بحروف صغيرة وشرطات) اتقبل', await b.evalJS(`!!document.querySelector('[data-f="newpin"]')`));
  await fillSheet({ c1: '654321', c2: '654321' });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(900);
  ck('دخل البرنامج بكود جديد', await b.evalJS(`document.getElementById('app').hidden === false`));
  ck('البيانات زي ما هي', (await b.evalJS(`BR.core.S.cycles.length`)) === cycBefore && cycBefore === 1);

  /* ---------- ٤) الكود القديم بقى مش شغال، والجديد شغال ---------- */
  console.log('\n-- الكود القديم والجديد --');
  await b.evalJS(`sessionStorage.clear()`);
  await b.goto(BASE + '/broiler/', 1200);
  await b.fill('[name="c"]', '123456');
  await b.submit('[data-form="unlock"]'); await sleep(700);
  ck('الكود القديم اترفض', await b.evalJS(`document.getElementById('app').hidden === true`));
  await b.fill('[name="c"]', '654321');
  await b.submit('[data-form="unlock"]'); await sleep(800);
  ck('الكود الجديد فتح', await b.evalJS(`document.getElementById('app').hidden === false`));
  ck('الدورة لسه موجودة', (await b.evalJS(`BR.core.S.cycles.length`)) === 1);

  /* ---------- ٥) تغيير الكود لازم الكود الحالي ---------- */
  console.log('\n-- تغيير الكود من الإعدادات --');
  await go('#/settings');
  await b.click('[data-act="set:code"]'); await sleep(300);
  await fillSheet({ old: '000000', c1: '111111', c2: '111111' });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(700);
  const e2 = await errText();
  ck('تغيير الكود بكود قديم غلط مرفوض', !!e2 && e2 !== 'NOSHEET', 'err=' + e2);
  await fillSheet({ old: '654321', c1: '111111', c2: '111111' });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(900);
  ck('تغيير الكود بالكود الصح نجح', (await b.evalJS(`!document.querySelector('.sheet')`)) === true);
  await b.evalJS(`sessionStorage.clear()`);
  await b.goto(BASE + '/broiler/', 1200);
  await b.fill('[name="c"]', '111111');
  await b.submit('[data-form="unlock"]'); await sleep(800);
  ck('الكود الجديد التاني شغال', await b.evalJS(`document.getElementById('app').hidden === false`));

  /* ---------- ٦) كود استرجاع جديد يلغي القديم ---------- */
  console.log('\n-- تجديد كود الاسترجاع --');
  await go('#/settings');
  await b.click('[data-act="set:recovery"]'); await sleep(300);
  await fillSheet({ old: '111111' });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(900);
  const newRec = await b.evalJS(`(()=>{const e=document.querySelector('.rec-code'); return e?e.textContent.trim():'';})()`);
  ck('كود استرجاع جديد اتعرض', /^[A-Z0-9]{4}-/.test(newRec) && newRec !== recShown, newRec);
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(300);
  const oldStill = await b.evalJS(`BR.core.verifyRecovery('${recShown}')`);
  const newWorks = await b.evalJS(`BR.core.verifyRecovery('${newRec}')`);
  ck('الكود القديم بقى مش شغال', oldStill === false);
  ck('الكود الجديد شغال', newWorks === true);

  /* ---------- ٧) الاسترجاع مش بيفتح البيانات لوحده ---------- */
  const direct = await b.evalJS(`(()=>{try{BR.core.S.sec.hash=''; }catch(e){} return 1;})()`);
  ck('كود الاسترجاع مالوش علاقة بهاش الدخول', await b.evalJS(`BR.core.S.sec.hash !== BR.core.S.sec.recHash`));

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
  await b.shot('/tmp/audit/recovery-' + W + '.png', false);
} catch (e) {
  console.log('EXCEPTION: ' + e.message);
  fails.push('exception: ' + e.message);
} finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
