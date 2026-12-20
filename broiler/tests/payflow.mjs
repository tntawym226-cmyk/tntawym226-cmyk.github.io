/* «دفعة جديدة»: إمتى بتظهر خانات المبلغ، وهل بتضيع لما ترجع؟ (مرتين ورا بعض) */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = [];
const b = await launch({ width: 390, height: 844, port: 9498, mobile: true });
const state = () => b.evalJS(`(()=>{const f=document.querySelector('form[data-form="payment"]');
  return JSON.stringify({form:!!f, amount:!!document.querySelector('input[name=amount]'),
   date:!!document.querySelector('input[name=date]'), note:!!document.querySelector('input[name=note]'),
   list:!!document.getElementById('paySearch'), title:(document.getElementById('pageTitle')||{}).textContent||'',
   sub:(document.getElementById('pageSub')||{}).textContent||''});})()`);

try {
  await b.goto(BASE + '/center/', 1600);
  await b.fill('#suName', 'سنتر الدفعات');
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

  /* طالبين من الواجهة */
  await b.evalJS(`location.hash='#/students'`); await sleep(900);
  out.push('شاشة الطلاب: ' + await b.evalJS(`document.getElementById('pageTitle').textContent`));
  for (const nm of ['أحمد سامي', 'منى فتحي']) {
    await b.evalJS(`location.hash='#/'`); await sleep(300);
    await b.evalJS(`location.hash='#/students'`); await sleep(700);
    const has = await b.evalJS(`!!document.querySelector('[data-act="student-new"]')`);
    out.push('زرار طالب جديد: ' + has);
    await b.evalJS(`document.querySelector('[data-act="student-new"]').click()`);
    await sleep(500);
    await b.fill('[data-form="student"] [name="name"]', nm);
    await b.submit('[data-form="student"]');
    await sleep(700);
  }
  out.push('طلاب: ' + await b.evalJS(`window.App.S.students.length`));

  /* ١) أول مرة: من قايمة الدفعة + بحث + ضغطة واحدة */
  await b.evalJS(`location.hash='#/pay'`); await sleep(800);
  await b.evalJS(`(()=>{const i=document.getElementById('paySearch'); i.value='أحمد'; i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(500);
  out.push('قبل الضغط: ' + await state());
  await b.evalJS(`document.querySelector('[data-go^="#/pay?id="]').click()`);
  await sleep(800);
  out.push('أول ضغطة: ' + await state());
  await b.shot('/tmp/qa/pay-form-390.png', false);

  /* ٢) تاني مرة: نفس المسار، وضغطتين سريعين زي المستخدم */
  await b.evalJS(`location.hash='#/pay'`); await sleep(700);
  out.push('رجعت للقايمة: ' + await state());
  await b.evalJS(`(()=>{const r=document.querySelector('[data-go^="#/pay?id="]'); r.click(); setTimeout(()=>{const r2=document.querySelector('[data-go^="#/pay?id="]'); if(r2)r2.click();},120);})()`);
  await sleep(900);
  out.push('ضغطتين سريعين: ' + await state());
  await b.shot('/tmp/qa/pay-double-390.png', false);

  /* ٣) تالت مرة: ضغطة واحدة بعد ما القايمة اتغيرت */
  await b.evalJS(`location.hash='#/pay'`); await sleep(700);
  await b.evalJS(`document.querySelector('[data-go^="#/pay?id="]').click()`); await sleep(800);
  out.push('تالت مرة (ضغطة واحدة): ' + await state());

  /* ٤) من ملف الطالب */
  await b.evalJS(`location.hash='#/students'`); await sleep(700);
  await b.evalJS(`(()=>{const r=document.querySelector('[data-go^="#/student/"]'); if(r)r.click();})()`); await sleep(800);
  const payBtn = await b.evalJS(`(()=>{const b=[...document.querySelectorAll('[data-act="pay-new"]')]; if(!b.length)return 'none'; b[0].click(); return 'clicked';})()`);
  await sleep(800);
  out.push('من ملف الطالب (' + payBtn + '): ' + await state());
  console.log(out.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message + '\n' + out.join('\n')); }
finally { await b.close(); }
