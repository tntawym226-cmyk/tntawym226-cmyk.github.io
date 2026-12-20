/* الدفعة: دبل تاب مايرجّعش للقايمة، والبحث بيتمسح لما ترجع. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const q = (b, e) => b.evalJS(e);
const st = b => q(b, `(()=>{const f=document.querySelector('form[data-form="payment"]');
  return JSON.stringify({form:!!f, list:!!document.getElementById('paySearch'),
   search:(document.getElementById('paySearch')||{}).value||'',
   rows:document.querySelectorAll('[data-go^="#/pay?id="]').length});})()`);

const b = await launch({ width: 390, height: 844, port: 9502, mobile: true });
try {
  await b.goto(BASE + '/center/', 1600);
  await b.fill('#suName', 'سنتر الدفعة');
  await b.fill('#suCode', '1234');
  await b.fill('#suCode2', '1234');
  await b.submit('[data-mode="setup"]');
  await sleep(800);
  const words = await q(b, `[...document.querySelectorAll('.phrase span')].map(x=>x.textContent.replace(/^\\d+/,'').trim())`);
  await q(b, `(()=>{document.getElementById('phWrote').click();document.querySelector('[data-act="phrase-next"]').click();})()`);
  await sleep(600);
  const asks = await q(b, `[...document.querySelectorAll('[data-pos]')].map(i=>+i.getAttribute('data-pos'))`);
  for (const p of asks) await b.fill('[data-pos="' + p + '"]', words[p]);
  await b.submit('[data-mode="phrase-check"]');
  await sleep(1300);

  await q(b, `(()=>{const st=App.S;
    ['أحمد سامي','منى فتحي','كريم فؤاد'].forEach(function(n,i){st.students.push({id:'s'+i,name:n});});
    App.save(); App.render(); return 1;})()`);

  /* دبل تاب: ضغطتين ورا بعض على الصف */
  await q(b, `location.hash='#/pay'`); await sleep(800);
  await q(b, `(()=>{const r=document.querySelector('[data-go^="#/pay?id="]');
    r.click(); setTimeout(function(){ const c=document.querySelector('[data-act="pay-change"]'); if(c)c.click(); }, 150);})()`);
  await sleep(900);
  const s1 = JSON.parse(await st(b));
  console.log('  بعد دبل تاب: ' + JSON.stringify(s1));
  ck('دبل تاب: الشاشة فضلت على الفورم', s1.form === true, JSON.stringify(s1));
  ck('دبل تاب: مارجعتش للقايمة', s1.list === false, JSON.stringify(s1));

  /* «غيّر» بعد ثانية بيشتغل عادي */
  await sleep(800);
  await q(b, `document.querySelector('[data-act="pay-change"]').click()`); await sleep(700);
  const s2 = JSON.parse(await st(b));
  ck('«غيّر» بعد ثانية بيرجع للقايمة', s2.list === true && s2.form === false, JSON.stringify(s2));

  /* البحث: بيفضل وهو بيكتب، ويتمسح لما يرجع للشاشة */
  await q(b, `(()=>{const i=document.getElementById('paySearch'); i.value='منى'; i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(500);
  const s3 = JSON.parse(await st(b));
  console.log('  بعد البحث: ' + JSON.stringify(s3));
  ck('البحث بيفلتر فعلاً', s3.rows === 1, JSON.stringify(s3));
  ck('فيه زرار «امسح البحث»', (await q(b, `!!document.querySelector('[data-act="pay-clear"]')`)) === true);
  await q(b, `document.querySelector('[data-go^="#/pay?id="]').click()`); await sleep(700);
  await q(b, `document.querySelector('[data-act="pay-change"]').click()`); await sleep(900);
  const s4 = JSON.parse(await st(b));
  console.log('  بعد الرجوع: ' + JSON.stringify(s4));
  ck('البحث اتمسح لما رجعت للشاشة', s4.search === '' , JSON.stringify(s4));
  ck('القايمة رجعت كاملة', s4.rows === 3, JSON.stringify(s4));

  await q(b, `(()=>{const i=document.getElementById('paySearch'); i.value='كريم'; i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(400);
  await q(b, `document.querySelector('[data-act="pay-clear"]').click()`); await sleep(500);
  const s5 = JSON.parse(await st(b));
  ck('زرار «امسح البحث» بيرجّع الكل', s5.rows === 3 && s5.search === '', JSON.stringify(s5));

  await b.shot('/tmp/qa/pay-search-390.png', false);
  await b.viewport(1440, 900, false); await sleep(400);
  ck('1440: مفيش قص أفقي', (await q(b, `document.documentElement.scrollWidth>document.documentElement.clientWidth+1`)) === false);
  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
