/* المجموعات: قفل بدل الحذف، حذف مرفوض لو فيها اشتراكات، والدفعات مابتتمسحش. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const q = (b, expr) => b.evalJS(expr);

const b = await launch({ width: 390, height: 844, port: 9501, mobile: true });
try {
  await b.goto(BASE + '/center/', 1600);
  await b.fill('#suName', 'سنتر المجموعات');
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

  const seed = await q(b, `(()=>{const st=App.S;
    st.groups.push({id:'grA',active:true,name:'مجموعة فيها طلاب',priceP:20000,sessions:[{d:0,f:'16:00',t:'18:00'}]});
    st.groups.push({id:'grB',active:true,name:'مجموعة فاضية',priceP:15000,sessions:[{d:2,f:'16:00',t:'18:00'}]});
    st.students.push({id:'s1',name:'طالب مشترك'});
    st.enrollments.push({id:'en1',studentId:'s1',groupId:'grA',fromMonth:'2026-12',toMonth:null,priceP:20000,priceChanges:[]});
    st.payments.push({id:'p1',studentId:'s1',amountP:20000,date:'2026-12-05',method:'cash',createdAt:new Date().toISOString()});
    App.save(); App.render();
    return JSON.stringify({g:st.groups.length,e:st.enrollments.length,p:st.payments.length});})()`);
  console.log('  تمهيد: ' + seed);

  /* ١) حذف مجموعة فيها اشتراكات = مرفوض برسالة */
  await q(b, `location.hash='#/group/grA'`); await sleep(800);
  const btns = await q(b, `[...document.querySelectorAll('[data-act^="group-"]')].map(x=>x.dataset.act).join(',')`);
  console.log('  أزرار المجموعة: ' + btns);
  ck('فيه زرار قفل وزرار حذف في صفحة المجموعة', /group-archive/.test(btns) && /group-del/.test(btns), btns);
  await q(b, `document.querySelector('[data-act="group-del"]').click()`); await sleep(700);
  const t1 = await q(b, `[...document.querySelectorAll('#toastHost *, .toast')].map(x=>x.textContent).join(' ').replace(/\\s+/g,' ').trim()`);
  console.log('  توست الحذف: ' + t1.slice(0, 90));
  ck('الحذف مرفوض برسالة «اقفلها بدل ما تحذفها»', /مشتركين/.test(t1) && /اقفلها بدل ما تحذفها/.test(t1), t1.slice(0, 90));
  ck('مفيش مودال تأكيد للحذف في الحالة دي', (await q(b, `!!document.querySelector('#modalHost .modal-body')`)) === false);
  ck('المجموعة لسه موجودة', (await q(b, `App.S.groups.length`)) === 2);

  /* ٢) القفل */
  await q(b, `document.querySelector('[data-act="group-archive"]').click()`); await sleep(600);
  const conf = await q(b, `(()=>{const h=document.querySelector('#modalHost .modal-head'),m=document.querySelector('#modalHost .modal-body');
    return ((h?h.textContent:'')+' | '+(m?m.textContent:'')).replace(/\\s+/g,' ').trim()})()`);
  console.log('  تأكيد القفل: ' + conf);
  ck('تأكيد القفل بيشرح إنها هتختفي من الاشتراكات وتفضل في الملفات', /قوايم الاشتراك/.test(conf) && /بتفضل زي ما هي/.test(conf), conf);
  await q(b, `document.querySelector('#modalHost [data-yes]').click()`); await sleep(900);
  const st2 = JSON.parse(await q(b, `JSON.stringify({active:App.S.groups.filter(g=>g.id==='grA')[0].active,
    pay:App.S.payments.length, enr:App.S.enrollments.length})`));
  console.log('  بعد القفل: ' + JSON.stringify(st2));
  ck('المجموعة اتقفلت', st2.active === false, JSON.stringify(st2));
  ck('الدفعات زي ما هي', st2.pay === 1, String(st2.pay));
  ck('الاشتراكات زي ما هي', st2.enr === 1, String(st2.enr));

  /* ٣) المقفولة مابتظهرش في اشتراك جديد */
  await q(b, `location.hash='#/student/s1'`); await sleep(800);
  await q(b, `(()=>{const bt=document.querySelector('[data-act="enroll-new"]'); if(bt)bt.click();})()`); await sleep(600);
  const opts = await q(b, `(()=>{const s=document.querySelector('[data-form="enroll"] select[name="groupId"]');
    return s?[...s.options].map(o=>o.textContent.trim()).join('|'):'no form'})()`);
  console.log('  اختيارات الاشتراك: ' + opts);
  ck('المجموعة المقفولة مش في اختيارات الاشتراك الجديد', opts !== 'no form' && !/فيها طلاب/.test(opts), opts);
  ck('المجموعة المفتوحة لسه موجودة', /مجموعة فاضية/.test(opts), opts);

  /* ٤) حذف المجموعة الفاضية بيمشي */
  await q(b, `location.hash='#/group/grB'`); await sleep(800);
  await q(b, `document.querySelector('[data-act="group-del"]').click()`); await sleep(600);
  const conf2 = await q(b, `(()=>{const m=document.querySelector('#modalHost .modal-body');return m?m.textContent.replace(/\\s+/g,' ').trim():''})()`);
  console.log('  تأكيد حذف الفاضية: ' + conf2);
  ck('التأكيد بيقول اسم المجموعة وعدد الطلاب', /مجموعة فاضية/.test(conf2) && /0 طالب|٠ طالب/.test(conf2), conf2);
  await q(b, `document.querySelector('#modalHost [data-yes]').click()`); await sleep(900);
  const st3 = JSON.parse(await q(b, `JSON.stringify({g:App.S.groups.map(x=>x.id), pay:App.S.payments.length})`));
  ck('المجموعة الفاضية اتحذفت', st3.g.length === 1 && st3.g[0] === 'grA', JSON.stringify(st3));
  ck('الدفعات لسه موجودة بعد الحذف', st3.pay === 1, String(st3.pay));

  await q(b, `location.hash='#/groups'`); await sleep(800);
  const badge = await q(b, `(()=>{const c=[...document.querySelectorAll('.card h3')].map(x=>x.textContent.replace(/\\s+/g,' ').trim());return c.join('|')})()`);
  console.log('  قايمة المجموعات: ' + badge);
  ck('القايمة بتبيّن إن المجموعة مقفولة', /مقفولة/.test(badge), badge);
  await b.shot('/tmp/qa/groups-390.png', false);
  await b.viewport(1440, 900, false); await sleep(400);
  await b.shot('/tmp/qa/groups-1440.png', false);
  ck('1440: مفيش قص أفقي', (await q(b, `document.documentElement.scrollWidth>document.documentElement.clientWidth+1`)) === false);

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
