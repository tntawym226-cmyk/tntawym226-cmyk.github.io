/* التأكد إن أداة محمد الجانبية بتطلع نفس الكود اللي البرنامج بيقبله. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const b = await launch({ width: 1200, height: 900, port: 9430 });
try {
  await b.goto(BASE + '/broiler/', 1400);
  await b.fill('[name="name"]', 'مزرعة الأداة');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(600);
  await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(800);
  const dev = await b.evalJS(`BR.lic.last().deviceKey`);
  ck('كود الجهاز اتقرأ', /^[0-9A-F]{16}$/.test(dev), dev);

  /* الأداة الجانبية */
  await b.goto('file:///tmp/audit/anbar-keygen.html', 900);
  await b.fill('#dev', dev.replace(/(.{4})(?=.)/g, '$1-'));
  await b.evalJS(`document.getElementById('go').click()`);
  await sleep(400);
  const code = await b.evalJS(`document.getElementById('out').textContent.trim()`);
  ck('الأداة طلعت كود بالشكل الصح', /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code), code);

  /* نرجع للبرنامج: نجرب كود الأداة */
  await b.goto(BASE + '/broiler/', 1200);
  const ok = await b.evalJS(`BR.lic.activate(${JSON.stringify(code)}).then(r=>r.ok)`);
  ck('البرنامج قبل كود الأداة', ok === true);
  const mode = await b.evalJS(`BR.lic.last().mode`);
  ck('بقى مفعّل', mode === 'licensed', mode);

  /* ونفس الكود مش بيشتغل على جهاز تاني */
  const other = await b.evalJS(`BR.lic.expectedFor('FFFFFFFFFFFFFFFF').then(c=>BR.lic.fmtCode(c))`);
  ck('كود جهاز تاني مختلف', other !== code, other + ' vs ' + code);
  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
