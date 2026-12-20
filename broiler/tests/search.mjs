/* بحث الطلاب وبحث الدفع: زرار مسح ظاهر، والبحث بيتمسح لما تسيب الشاشة. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const q = (b, e) => b.evalJS(e);

/* الزرار لازم يكون ظاهر فعلاً: موجود في الشاشة، عنده مساحة، ومش مخفي بـCSS */
const visibleBtn = (b, act) => q(b, `(()=>{const e=document.querySelector('[data-act="${act}"]');
  if(!e) return 'missing';
  const r=e.getBoundingClientRect(), cs=getComputedStyle(e);
  if(r.width<10||r.height<10) return 'zero';
  if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return 'hidden';
  if(r.right<0||r.left>innerWidth) return 'offscreen';
  return 'visible';})()`);

const b = await launch({ width: 390, height: 844, port: 9503, mobile: true });
try {
  await b.goto(BASE + '/center/', 1600);
  await b.fill('#suName', 'سنتر البحث');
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
    ['زياد أحمد','منى فتحي','كريم فؤاد'].forEach(function(n,i){st.students.push({id:'s'+i,name:n});});
    App.save(); App.render(); return 1;})()`);

  /* ---------- بحث الطلاب ---------- */
  await q(b, `location.hash='#/students'`); await sleep(800);
  await q(b, `(()=>{const i=document.getElementById('stuSearch'); i.value='زياد'; i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(500);
  const rowsFiltered = await q(b, `document.querySelectorAll('tbody tr').length`);
  console.log('  صفوف بعد البحث: ' + rowsFiltered);
  ck('بحث الطلاب بيفلتر', rowsFiltered === 1, String(rowsFiltered));
  const v1 = await visibleBtn(b, 'stu-clear');
  console.log('  زرار مسح بحث الطلاب: ' + v1);
  ck('زرار «امسح البحث» ظاهر على شاشة الطلاب', v1 === 'visible', v1);
  await b.shot('/tmp/qa/stu-search-390.png', false);

  /* نسيب الشاشة ونرجع */
  await q(b, `location.hash='#/groups'`); await sleep(700);
  await q(b, `location.hash='#/students'`); await sleep(800);
  const after = JSON.parse(await q(b, `JSON.stringify({val:(document.getElementById('stuSearch')||{}).value,
    rows:document.querySelectorAll('tbody tr').length})`));
  console.log('  بعد الرجوع: ' + JSON.stringify(after));
  ck('بحث الطلاب اتمسح لما رجعت', after.val === '', JSON.stringify(after));
  ck('القايمة رجعت كاملة', after.rows === 3, JSON.stringify(after));

  /* ---------- بحث الدفع ---------- */
  await q(b, `location.hash='#/pay'`); await sleep(800);
  await q(b, `(()=>{const i=document.getElementById('paySearch'); i.value='منى'; i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(500);
  const v2 = await visibleBtn(b, 'pay-clear');
  console.log('  زرار مسح بحث الدفع: ' + v2);
  ck('زرار «امسح البحث» ظاهر على شاشة الدفع', v2 === 'visible', v2);
  await b.shot('/tmp/qa/pay-search2-390.png', false);
  await q(b, `location.hash='#/'`); await sleep(600);
  await q(b, `location.hash='#/pay'`); await sleep(800);
  const after2 = JSON.parse(await q(b, `JSON.stringify({val:(document.getElementById('paySearch')||{}).value,
    rows:document.querySelectorAll('[data-go^="#/pay?id="]').length})`));
  console.log('  بعد الرجوع للدفع: ' + JSON.stringify(after2));
  ck('بحث الدفع اتمسح لما رجعت', after2.val === '', JSON.stringify(after2));
  ck('قايمة الدفع كاملة', after2.rows === 3, JSON.stringify(after2));

  /* الزرار بيشتغل */
  await q(b, `(()=>{const i=document.getElementById('paySearch'); i.value='كريم'; i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(400);
  await q(b, `document.querySelector('[data-act="pay-clear"]').click()`); await sleep(500);
  ck('زرار المسح بيرجّع القايمة', (await q(b, `document.querySelectorAll('[data-go^="#/pay?id="]').length`)) === 3);

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
