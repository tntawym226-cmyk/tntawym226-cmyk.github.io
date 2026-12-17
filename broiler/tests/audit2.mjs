/* الجزء التاني من التيست: حالات حافة، إقفال متأخر، دورات كتير، والسجل. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const W = process.env.W ? +process.env.W : 1440;
const H = process.env.H ? +process.env.H : 900;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
function ck(n, c, x = '') { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } }
function addDays(iso, n) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10); }
const t = new Date();
const TODAY = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

async function fresh(b) {
  /* نلغي الـservice worker في التيست عشان منقيسش نسخة قديمة من الكاش */
  await b.evalJS(`navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).then(()=>caches&&caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))))`).catch(()=>{});
}
const b = await launch({ width: W, height: H, port: 9370 + (W === 390 ? 1 : 0), mobile: W === 390 });
const sheetOpen = () => b.evalJS(`!!document.querySelector('.sheet')`);
async function openAct(act) {
  if (await sheetOpen()) { await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(150); }
  await b.click(`[data-act="${act}"]`); await sleep(180);
  if (!(await sheetOpen())) throw new Error('الشيت مش فاتح: ' + act);
}
async function setFields(o) {
  await b.evalJS(`(()=>{const s=document.querySelector('.sheet');const o=${JSON.stringify(o)};
    for(const k in o){const e=s.querySelector('[name="'+k+'"]'); if(!e) continue; e.value=String(o[k]);
      e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
}
const okSheet = async () => { await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(180); };
const closeSheet = async () => { if (await sheetOpen()) { await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(180); } };
const errText = () => b.evalJS(`(()=>{const s=document.querySelector('.sheet'); if(!s) return 'NOSHEET'; const e=s.querySelector('.form-err'); return e && !e.hidden ? e.textContent : '';})()`);
const go = async h => { await b.evalJS(`location.hash='${h}'`); await sleep(400); };

try {
  await b.goto(BASE + '/broiler/', 1200);
  await fresh(b); await b.goto(BASE + '/broiler/', 1000);
  await b.fill('[name="name"]', 'عنبر التيست');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(700);
  await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(700);

  /* ---------- أ) إقفال متأخر ---------- */
  console.log('\n-- أ) دورة بياناتها بتخلص يوم ٣٥ والنهارده يوم ٤٠ --');
  await b.evalJS(`(()=>{
    const C=BR.calc, start='${addDays(TODAY, -39)}';
    const cy=BR.core.newCycle({name:'دورة قديمة', start:start, chicks:800, chickPrice:17, targetDays:35});
    for(let d=1;d<=35;d++){
      const perBird=14+5.4*(d-1); const feed=Math.round(perBird*0.8);
      cy.daily.push({id:'d'+d, date:C.addDays(start,d-1), dead:(d%8===0?2:0), cull:0,
        feed:{s:d<=11?feed:0,g:(d>11&&d<=24)?feed:0,f:d>24?feed:0}, water:feed*2, temp:27, note:''});
    }
    cy.weights.push({id:'w1',date:C.addDays(start,34),birds:50,totalKg:125,note:''});
    cy.feeds.push({id:'f1',date:start,phase:'s',bags:22,kgPerBag:50,pricePerTon:25500,note:''});
    cy.feeds.push({id:'f2',date:C.addDays(start,10),phase:'g',bags:32,kgPerBag:50,pricePerTon:25300,note:''});
    cy.feeds.push({id:'f3',date:C.addDays(start,24),phase:'f',bags:24,kgPerBag:50,pricePerTon:25200,note:''});
    cy.costs.push({id:'k1',date:start,cat:'med',amount:2500,note:''});
    BR.core.save(); return cy.id;})()`);
  await go('#/');
  await b.click('[data-act="cycle:close"]'); await sleep(250);
  const m1 = (await b.text('.sheet')).replace(/\s+/g, ' ');
  ck('الرسالة بتقول آخر يوم بيانات (٣٥) مش ٤٠', /يوم 35/.test(m1) && /مش 40/.test(m1), m1.slice(0, 110));
  await okSheet();
  const info = JSON.parse(await b.evalJS(`(()=>{const c=BR.core.S.cycles[0];const r=BR.calc.computeCycle(c,BR.core.S.std,BR.calc.todayISO());
    return JSON.stringify({closeDay:c.closeDay, day:r.day, eefAge:r.eefAge});})()`));
  ck('closeDay = 35', info.closeDay === 35, String(info.closeDay));
  ck('عمر الـEEF = 35', info.eefAge === 35, String(info.eefAge));
  ck('اليوم المعروض = 35 مش 40', info.day === 35, String(info.day));

  /* ---------- ب) حالات حافة ---------- */
  console.log('\n-- ب) حالات الحافة --');
  await go('#/cycle/new');
  await setFields({ name: 'دورة الحافة', start: addDays(TODAY, -9), chicks: 500, chickPrice: 18, targetDays: 35 });
  await okSheet(); await sleep(300);

  await go('#/log');
  await openAct('daily:add');
  await setFields({ date: addDays(TODAY, -9), dead: 2, fs: 10 });
  await okSheet();
  const c1 = await b.evalJS(`BR.core.S.cycles[1].daily.length`);
  await openAct('daily:add');
  await setFields({ date: addDays(TODAY, -9), dead: 5, fs: 12 });
  await okSheet();
  const c2 = await b.evalJS(`BR.core.S.cycles[1].daily.length`);
  const deadNow = await b.evalJS(`BR.core.S.cycles[1].daily[0].dead`);
  ck('نفس التاريخ بيسجل مرة واحدة (' + c1 + '→' + c2 + ')', c1 === 1 && c2 === 1, c1 + '/' + c2);
  ck('التعديل على نفس اليوم بيلغي القديم', deadNow === 5, String(deadNow));

  /* تاريخ بكرة */
  await openAct('daily:add');
  await setFields({ date: addDays(TODAY, 1), dead: 1 });
  await okSheet();
  const eFuture = await errText();
  ck('تاريخ بكرة مرفوض', !!eFuture && eFuture !== 'NOSHEET', 'err=' + eFuture);
  await closeSheet();

  /* بيع أكتر من الحي */
  await go('#/sales');
  await openAct('sale:add');
  await setFields({ date: TODAY, birds: 900, totalKg: 1800, price: 60 });
  await okSheet();
  const eOver = await errText();
  ck('بيع أكتر من الطيور الحية مرفوض', !!eOver && eOver !== 'NOSHEET', 'err=' + eOver);
  await closeSheet();

  /* مسح سطر وتغيير الأرقام */
  const before = await b.evalJS(`(()=>{const c=BR.core.S.cycles[1];const r=BR.calc.computeCycle(c,BR.core.S.std,BR.calc.todayISO());return r.deadTotal;})()`);
  await go('#/log');
  await b.click('[data-act="daily:del"]'); await sleep(200);
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(300);
  const after = await b.evalJS(`(()=>{const c=BR.core.S.cycles[1];const r=BR.calc.computeCycle(c,BR.core.S.std,BR.calc.todayISO());return r.deadTotal;})()`);
  ck('مسح سطر بيرجّع الأرقام (' + before + '→' + after + ')', after === 0, before + '→' + after);

  /* إقفال فيه طيور حية */
  await go('#/');
  await b.click('[data-act="cycle:close"]'); await sleep(250);
  const m2 = (await b.text('.sheet')).replace(/\s+/g, ' ');
  ck('رسالة الإقفال بتحذر من الطيور الحية', /طير حي/.test(m2), m2.slice(0, 120));
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(350);
  ck('الدورة اتقفلت رغم التحذير', await b.evalJS(`BR.core.S.cycles[1].closed === true`));

  /* إعادة فتح */
  await go('#/history');
  await b.click('[data-act="cycle:reopen"]'); await sleep(220);
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(300);
  ck('إعادة الفتح شغالة', await b.evalJS(`BR.core.S.cycles.some(c=>c.closed===false)`));

  /* مسح كل البيانات بكلمة غلط */
  await go('#/settings');
  await openAct('set:wipe');
  await setFields({ word: 'امسح' });
  await okSheet();
  const eWipe = await errText();
  ck('كلمة التأكيد الغلط بترفض المسح', !!eWipe && eWipe !== 'NOSHEET', 'err=' + eWipe);
  await closeSheet();
  ck('البيانات لسه موجودة', (await b.evalJS(`BR.core.S.cycles.length`)) >= 2);

  /* ---------- ج) دورات كتير + السجل ---------- */
  console.log('\n-- ج) ٨ دورات والسجل --');
  await b.evalJS(`(()=>{
    const C=BR.calc;
    for(let i=0;i<6;i++){
      const start=C.addDays('${TODAY}', -120+i*18);
      const cy=BR.core.newCycle({name:'دورة '+(i+3), start:start, chicks:600+i*100, chickPrice:17+i*0.5, targetDays:35});
      for(let d=1;d<=35;d++){
        const feed=Math.round((14+5.4*(d-1))*(0.6+i*0.02));
        cy.daily.push({id:'x'+i+'_'+d, date:C.addDays(start,d-1), dead:(d%9===0?3:0), cull:0,
          feed:{s:d<=11?feed:0,g:(d>11&&d<=24)?feed:0,f:d>24?feed:0}, water:feed*2, temp:27, note:''});
      }
      cy.weights.push({id:'wx'+i,date:C.addDays(start,34),birds:50,totalKg:+(50*(2.2+i*0.05)).toFixed(1),note:''});
      cy.feeds.push({id:'fx'+i,date:start,phase:'s',bags:18,kgPerBag:50,pricePerTon:25500,note:''});
      cy.feeds.push({id:'fy'+i,date:C.addDays(start,10),phase:'g',bags:28,kgPerBag:50,pricePerTon:25300,note:''});
      cy.feeds.push({id:'fz'+i,date:C.addDays(start,24),phase:'f',bags:22,kgPerBag:50,pricePerTon:25200,note:''});
      cy.costs.push({id:'kx'+i,date:start,cat:'lab',amount:3500+i*200,note:''});
      const live=cy.chicks-cy.daily.reduce((a,x)=>a+x.dead,0);
      cy.sales.push({id:'sx'+i,kind:'bird',date:C.addDays(start,34),birds:live,totalKg:+(live*(2.2+i*0.05)).toFixed(1),price:58+i,note:''});
      cy.closed=true; cy.closeDay=35;
    }
    BR.core.save(); return BR.core.S.cycles.length;})()`);
  const nCycles = await b.evalJS(`BR.core.S.cycles.length`);
  ck('عدد الدورات = 8', nCycles === 8, String(nCycles));
  const t0 = Date.now();
  await go('#/history');
  const renderMs = Date.now() - t0;
  const rows = await b.evalJS(`document.querySelectorAll('.tbl tbody tr').length`);
  ck('السجل بيعرض كل الدورات (' + rows + ')', rows === 8, String(rows));
  ck('السجل بيفتح بسرعة (' + renderMs + 'ms)', renderMs < 2500, renderMs + 'ms');
  const histTxt = (await b.text('.main')).replace(/\s+/g, ' ');
  ck('السجل فيه مقارنة FCR وEEF', /FCR/.test(histTxt) && /EEF/.test(histTxt));
  const cycNums = await b.evalJS(`(()=>{
    const rows=[...document.querySelectorAll('.tbl tbody tr')];
    const bad=[];
    BR.core.S.cycles.forEach(c=>{
      const r=BR.calc.computeCycle(c,BR.core.S.std,BR.calc.todayISO());
      const t=r.fcr?r.fcr.toFixed(3):'—';
      if(r.fcr && !rows.some(row=>row.innerText.includes(t))) bad.push(c.name+' fcr '+t);
    });
    return JSON.stringify(bad);})()`);
  ck('كل رقم FCR في السجل مطابق للحساب', cycNums === '[]', cycNums);


  /* مبدّل الدورات من الرئيسية */
  await go('#/');
  const chips = await b.evalJS(`document.querySelectorAll('.cycle-switch .chip').length`);
  ck('مبدّل الدورات ظاهر في الرئيسية (' + chips + ')', chips === 8, String(chips));
  const before2 = await b.evalJS(`BR.core.S.cur`);
  await b.evalJS(`(()=>{const cur=BR.core.S.cur;const chips=[...document.querySelectorAll('.cycle-switch .chip')];
    const other=chips.find(c=>c.getAttribute('data-id')!==cur); other.click();})()`); await sleep(400);
  const after2 = await b.evalJS(`BR.core.S.cur`);
  ck('التبديل بين الدورات شغال', before2 !== after2 && after2, before2 + '→' + after2);
  /* النسخ الاحتياطي والاسترجاع */
  await b.evalJS(`window.__dump = JSON.stringify(BR.core.S)`);
  const rt = await b.evalJS(`(()=>{const j=JSON.parse(window.__dump); const m=BR.core.migrate(j);
    return JSON.stringify({cycles:m.cycles.length, daily:m.cycles[0].daily.length, curve:m.std.curve.length});})()`);
  ck('النسخة بترجع زي ما هي', rt.includes('"cycles":8'), rt);

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
  await b.shot('/tmp/audit/audit2-' + W + '.png', false);
} catch (e) {
  console.log('EXCEPTION: ' + e.message);
  fails.push('exception: ' + e.message);
} finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
