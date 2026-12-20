/* شاشات كود الاسترجاع بعد تعديل الكلام: مقروءة على ٣٩٠ و١٤٤٠ ومفيش قص. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const over = b => b.evalJS(`document.documentElement.scrollWidth > document.documentElement.clientWidth+1`);
const txt = (b, sel) => b.evalJS(`(()=>{const e=document.querySelector('${sel}');return e?e.textContent.replace(/\\s+/g,' ').trim():''})()`);

const b = await launch({ width: 390, height: 844, port: 9480, mobile: true });
try {
  /* ---------- الدواجن: شاشة أول تشغيل ---------- */
  await b.goto(BASE + '/broiler/', 1500);
  await b.fill('[name="name"]', 'مزرعة الكود');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(900);
  const sub = await txt(b, '.gate-s');
  const warn = await txt(b, '.rec-warn');
  const chk = await txt(b, '.chk');
  console.log('  الدواجن/أول تشغيل: ' + sub.slice(0, 60));
  ck('الدواجن: بيقول إنه مفتاح دائم', /مفتاح دائم/.test(sub), sub);
  ck('الدواجن: مش صورة على التليفون', /صورة على التليفون/.test(warn), warn);
  ck('الدواجن: بيقول إزاي يبطّله', /اعمل كود استرجاع جديد/.test(warn) && /بيقف على طول/.test(warn), warn);
  ck('الدواجن: التأكيد بيقول مش صورة', /مش صورة على التليفون/.test(chk), chk);
  ck('الدواجن 390: مفيش قص أفقي', (await over(b)) === false);
  await b.shot('/tmp/qa/rec-broiler-390.png', false);
  await b.viewport(1440, 900, false); await sleep(400);
  ck('الدواجن 1440: مفيش قص أفقي', (await over(b)) === false);
  await b.shot('/tmp/qa/rec-broiler-1440.png', false);

  /* ---------- الدواجن: كود جديد من الإعدادات ---------- */
  await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(1200);
  await b.evalJS(`location.hash='#/settings'`); await sleep(700);
  const note = await txt(b, '.card-note');
  ck('الدواجن/الإعدادات: الملاحظة بتقول مفتاح دائم', /مفتاح دائم/.test(await b.evalJS(`[...document.querySelectorAll('.card-note')].map(x=>x.textContent).join(' ')`)));
  const nrec = await b.evalJS(`(()=>{const bt=[...document.querySelectorAll('[data-act="set:recovery"]')];return bt.length?bt[0].textContent.trim():''})()`);
  console.log('  زرار الاسترجاع في الإعدادات: ' + nrec);
  ck('الدواجن: زرار كود استرجاع جديد موجود', nrec.length > 0);
  await b.evalJS(`document.querySelector('[data-act="set:recovery"]').click()`); await sleep(600);
  await b.fill('[data-f="rec2"] [name="old"]', '123456');
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(900);
  const sheetWarn = await txt(b, '.sheet .rec-warn');
  console.log('  شيت الكود الجديد: ' + sheetWarn.slice(0, 70));
  ck('شيت الكود الجديد: مفتاح دائم ومش صورة', /مفتاح دائم/.test(sheetWarn) && /مش|متحفظوش/.test(sheetWarn), sheetWarn);
  ck('شيت الكود الجديد 1440: مفيش قص', (await over(b)) === false);
  await b.shot('/tmp/qa/rec-broiler-sheet.png', false);
  await b.close();

  /* ---------- السنتر: شاشة الـ١٢ كلمة ---------- */
  const c = await launch({ width: 390, height: 844, port: 9481, mobile: true });
  await c.goto(BASE + '/center/', 1500);
  await c.fill('#suName', 'سنتر الكود');
  await c.fill('#suCode', '1234');
  await c.fill('#suCode2', '1234');
  await c.submit('[data-mode="setup"]');
  await sleep(1000);
  const cp = await txt(c, '.gate-card p');
  const cfoot = await txt(c, '.gate-foot');
  const cchk = await txt(c, '.check');
  console.log('  السنتر: ' + cp.slice(0, 70));
  ck('السنتر: بيقول مفتاح دائم', /مفتاح دائم/.test(cp), cp);
  ck('السنتر: مش صورة ولا تبعتهم', /صورة/.test(cfoot) && /تبعتهم/.test(cfoot), cfoot);
  ck('السنتر: بيقول إزاي يبطّل', /كود استرجاع جديد من الإعدادات/.test(cfoot) && /بتبطل على طول/.test(cfoot), cfoot);
  ck('السنتر: التأكيد بيقول مش صورة', /مش صورة/.test(cchk), cchk);
  ck('السنتر 390: مفيش قص أفقي', (await over(c)) === false);
  await c.shot('/tmp/qa/rec-center-390.png', false);
  await c.viewport(1440, 900, false); await sleep(400);
  ck('السنتر 1440: مفيش قص أفقي', (await over(c)) === false);
  await c.shot('/tmp/qa/rec-center-1440.png', false);
  await c.close();
  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
process.exit(fails.length ? 1 : 0);
