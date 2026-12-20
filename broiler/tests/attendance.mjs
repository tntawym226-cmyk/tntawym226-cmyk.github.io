/* التحضير في يوم مش من مواعيد المجموعة: بيسأل الأول، و«لأ» مابتحفظش. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const att = b => b.evalJS(`window.App.S.attendance.length`);

const b = await launch({ width: 390, height: 844, port: 9500, mobile: true });
try {
  await b.goto(BASE + '/center/', 1600);
  await b.fill('#suName', 'سنتر التحضير');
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

  /* مجموعة يوم الأحد + طالب مشترك فيها — من الموديل مباشرة */
  const seeded = await b.evalJS(`(()=>{const st=App.S, C=window.CORE||window.MADAR;
    st.groups.push({id:'gr1',active:true,name:'مجموعة الأحد',priceP:20000,sessions:[{d:0,f:'16:00',t:'18:00'}],createdAt:new Date().toISOString()});
    st.students.push({id:'s1',name:'طالب التحضير'});
    st.enrollments.push({id:'en1',studentId:'s1',groupId:'gr1',fromMonth:'2026-12',toMonth:null,priceP:20000,priceChanges:[]});
    App.save(); App.render();
    return JSON.stringify({groups:st.groups.length,students:st.students.length});})()`);
  console.log('  تمهيد: ' + seeded);

  /* يوم مش من مواعيد المجموعة (الثلاثاء 2026-12-22) */
  await b.evalJS(`location.hash='#/attendance?g=gr1&d=2026-12-22'`); await sleep(900);
  const badge = await b.evalJS(`(()=>{const x=[...document.querySelectorAll('.badge')].map(e=>e.textContent.trim());return x.join('|')})()`);
  console.log('  الشارة: ' + badge);
  ck('الشارة بقت أهدى: «مش يوم المجموعة»', /مش يوم المجموعة/.test(badge) && !/مش بتجتمع/.test(badge), badge);

  await b.evalJS(`document.querySelector('[data-act="att-set"][data-v="present"]').click()`); await sleep(400);
  const before = await att(b);
  await b.evalJS(`document.querySelector('[data-act="att-save"]').click()`); await sleep(700);
  const conf = await b.evalJS(`(()=>{const h=document.querySelector('#modalHost .modal-head');const m=document.querySelector('#modalHost .modal-body');
    return ((h?h.textContent:'')+' | '+(m?m.textContent:'')).replace(/\\s+/g,' ').trim()})()`);
  console.log('  سؤال الحفظ: ' + conf);
  ck('بيسأل قبل الحفظ في يوم مش من مواعيد المجموعة', /مش يوم المجموعة/.test(conf) && /متأكد/.test(conf) && /مش بتجتمع/.test(conf), conf);
  ck('بيقول إن الحصة التعويضية مسموحة', /تعويضية/.test(conf), conf);
  ck('لسه مفيش حفظ قبل الموافقة', (await att(b)) === before, String(await att(b)));

  await b.evalJS(`document.querySelector('#modalHost [data-no]').click()`); await sleep(600);
  ck('«رجوع» مابتحفظش', (await att(b)) === before, String(await att(b)));

  await b.evalJS(`document.querySelector('[data-act="att-save"]').click()`); await sleep(600);
  await b.evalJS(`document.querySelector('#modalHost [data-yes]').click()`); await sleep(800);
  const after = await att(b);
  ck('«سجّل الحضور» بيحفظ', after === before + 1, before + ' -> ' + after);
  await b.shot('/tmp/qa/att-confirm-390.png', false);

  /* يوم من مواعيد المجموعة: يحفظ على طول بدون سؤال */
  await b.evalJS(`location.hash='#/attendance?g=gr1&d=2026-12-20'`); await sleep(900);
  await b.evalJS(`document.querySelector('[data-act="att-set"][data-v="present"]').click()`); await sleep(400);
  const b2 = await att(b);
  await b.evalJS(`document.querySelector('[data-act="att-save"]').click()`); await sleep(800);
  const modal = await b.evalJS(`!!document.querySelector('#modalHost .modal-body')`);
  ck('يوم الحصة: مفيش سؤال', modal === false);
  ck('يوم الحصة: اتحفظ على طول', (await att(b)) === b2 + 1, b2 + ' -> ' + await att(b));

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
