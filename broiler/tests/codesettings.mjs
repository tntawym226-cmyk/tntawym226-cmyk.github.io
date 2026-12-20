/* إعدادات السنتر: اسم الزرار الحقيقي + تغيير الكود بالكود القديم أو بكلمات الاسترجاع. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };

const b = await launch({ width: 390, height: 844, port: 9497, mobile: true });
try {
  await b.goto(BASE + '/center/', 1600);
  await b.fill('#suName', 'سنتر الإعدادات');
  await b.fill('#suCode', '1234');
  await b.fill('#suCode2', '1234');
  await b.submit('[data-mode="setup"]');
  await sleep(800);
  const words = await b.evalJS(`[...document.querySelectorAll('.phrase span')].map(x=>x.textContent.replace(/^\\d+/,'').trim())`);
  await b.evalJS(`(()=>{document.getElementById('phWrote').click();document.querySelector('[data-act="phrase-next"]').click();})()`);
  await sleep(600);
  const asks = await b.evalJS(`[...document.querySelectorAll('[data-pos]')].map(i=>+i.getAttribute('data-pos'))`);
  for (const p of asks) await b.fill('[data-pos="' + p + '"]', words[p]);
  await b.submit('[data-mode="phrase-check"]');
  await sleep(1300);

  await b.evalJS(`location.hash='#/settings'`); await sleep(900);
  const labels = await b.evalJS(`(()=>{const out={};
    const rb=document.querySelector('[data-act="recovery-new"]'); out.recovery=rb?rb.textContent.trim():'';
    const f=document.querySelector('[data-form="code"]'); out.hasRec=!!(f&&f.elements.rec);
    out.hint=f?f.querySelector('.hint').textContent.replace(/\\s+/g,' ').trim():'';
    out.title=[...document.querySelectorAll('.row-main b')].map(x=>x.textContent.trim()).join('|');
    return JSON.stringify(out);})()`);
  const L = JSON.parse(labels);
  console.log('  ' + labels);
  ck('الزرار اسمه «كلمات استرجاع جديدة»', /كلمات استرجاع جديدة/.test(L.recovery), L.recovery);
  ck('مفيش زرار اسمه «كود جديد»', L.recovery !== 'كود جديد', L.recovery);
  ck('فورم تغيير الكود فيه خانة كلمات الاسترجاع', L.hasRec === true);
  ck('الهينت بيقول إن الكود مش بيغيّر الكلمات', /تغيير الكود مش بيغيّر كلمات الاسترجاع/.test(L.hint), L.hint.slice(0, 80));
  ck('الصف اسمه «كلمات الاسترجاع»', /كلمات الاسترجاع/.test(L.title), L.title);

  /* تغيير الكود بكلمات الاسترجاع */
  await b.fill('[data-form="code"] [name="rec"]', words.join(' '));
  await b.fill('[data-form="code"] [name="new1"]', '5678');
  await b.fill('[data-form="code"] [name="new2"]', '5678');
  await b.submit('[data-form="code"]');
  await sleep(1000);
  const t1 = await b.evalJS(`[...document.querySelectorAll('#toastHost *, .toast')].map(x=>x.textContent).join(' ').replace(/\\s+/g,' ').trim()`);
  console.log('  توست ١: ' + t1.slice(0, 90));
  ck('اتغير الكود بالكلمات', /اتغير الكود/.test(t1), t1.slice(0, 90));
  ck('التوست بيقول الكلمات زي ما هي', /كلمات الاسترجاع زي ما هي/.test(t1), t1.slice(0, 90));
  const st1 = JSON.parse(await b.evalJS(`(async()=>JSON.stringify({code5678:await App.verifyCode('5678'),code1234:await App.verifyCode('1234'),
    rec:await App.checkRecovery(${JSON.stringify(words.join(' '))})}))()`));
  console.log('  بعد التغيير: ' + JSON.stringify(st1));
  ck('الكود الجديد شغال', st1.code5678 === true);
  ck('الكود القديم بقى مش شغال', st1.code1234 === false);
  ck('كلمات الاسترجاع لسه شغالة زي ما هي', st1.rec === true);

  /* تغيير الكود بالكود القديم */
  await b.fill('[data-form="code"] [name="old"]', '5678');
  await b.fill('[data-form="code"] [name="new1"]', '1234');
  await b.fill('[data-form="code"] [name="new2"]', '1234');
  await b.submit('[data-form="code"]');
  await sleep(900);
  const st2 = JSON.parse(await b.evalJS(`(async()=>JSON.stringify({c:await App.verifyCode('1234'),
    rec:await App.checkRecovery(${JSON.stringify(words.join(' '))})}))()`));
  ck('الكود رجع بالكود القديم', st2.c === true, JSON.stringify(st2));
  ck('الكلمات لسه شغالة بعد التغيير التاني', st2.rec === true, JSON.stringify(st2));

  /* كود غلط + كلمات غلط = رفض */
  await b.fill('[data-form="code"] [name="old"]', '0000');
  await b.fill('[data-form="code"] [name="new1"]', '9999');
  await b.fill('[data-form="code"] [name="new2"]', '9999');
  await b.submit('[data-form="code"]');
  await sleep(800);
  const st3 = JSON.parse(await b.evalJS(`(async()=>JSON.stringify({c9999:await App.verifyCode('9999'),c1234:await App.verifyCode('1234')}))()`));
  ck('كود قديم غلط من غير كلمات: مرفوض', st3.c9999 === false && st3.c1234 === true, JSON.stringify(st3));

  await b.evalJS(`document.querySelector('[data-act="recovery-new"]').click()`); await sleep(600);
  const conf = await b.evalJS(`(()=>{const m=document.querySelector('#modalHost .modal-body');return m?m.textContent.replace(/\\s+/g,' ').trim():''})()`);
  console.log('  تأكيد الكلمات الجديدة: ' + conf.slice(0, 100));
  ck('تأكيد الكلمات بيقول إنه مش كود الدخول', /مش كود الدخول/.test(conf), conf.slice(0, 100));
  await b.evalJS(`document.querySelector('#modalHost [data-no]').click()`);
  await sleep(300);
  await b.shot('/tmp/qa/center-settings-390.png', false);
  await b.viewport(1440, 900, false); await sleep(400);
  await b.shot('/tmp/qa/center-settings-1440.png', false);
  ck('1440: مفيش قص أفقي', (await b.evalJS(`document.documentElement.scrollWidth>document.documentElement.clientWidth+1`)) === false);

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
