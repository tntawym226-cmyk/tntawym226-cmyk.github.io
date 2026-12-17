import { launch } from '/tmp/hub/broiler/tests/cdp.mjs';
const LIVE = 'https://tantawe.pages.dev/broiler/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await launch({ width: 390, height: 844, port: 9390, mobile: true });
const out = [];
const ck = (n, c, x = '') => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : ' :: ' + x)); if (!c) out.push(n); };
try {
  await b.goto(LIVE, 3000);
  await b.fill('[name="name"]', 'عنبر النت');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(900);
  await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(700);
  const t = new Date();
  const TODAY = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  await b.evalJS(`(()=>{const C=BR.calc; const start=C.addDays('${TODAY}',-39);
    const cy=BR.core.newCycle({name:'دورة النت', start:start, chicks:800, chickPrice:17, targetDays:35});
    for(let d=1;d<=35;d++){const f=Math.round((14+5.4*(d-1))*0.8);
      cy.daily.push({id:'d'+d,date:C.addDays(start,d-1),dead:(d%8===0?2:0),cull:0,
      feed:{s:d<=11?f:0,g:(d>11&&d<=24)?f:0,f:d>24?f:0},water:f*2,temp:27,note:''});}
    cy.weights.push({id:'w1',date:C.addDays(start,34),birds:50,totalKg:125,note:''});
    cy.feeds.push({id:'f1',date:start,phase:'s',bags:22,kgPerBag:50,pricePerTon:25500,note:''});
    BR.core.save();})()`);
  await b.evalJS(`location.hash='#/'`); await sleep(600);
  await b.click('[data-act="cycle:close"]'); await sleep(300);
  const msg = (await b.text('.sheet')).replace(/\s+/g, ' ');
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(500);
  const info = JSON.parse(await b.evalJS(`(()=>{const c=BR.core.S.cycles[0];const r=BR.calc.computeCycle(c,BR.core.S.std,BR.calc.todayISO());
    return JSON.stringify({closeDay:c.closeDay,day:r.day});})()`));
  ck('الإقفال على آخر يوم بيانات (٣٥) مش ٤٠', info.closeDay === 35 && info.day === 35, JSON.stringify(info));
  ck('الرسالة بتوضح الفرق', /مش 40/.test(msg), msg.slice(0, 80));
  const fs = await b.evalJS(`parseFloat(getComputedStyle(document.querySelector('.top .btn')||document.body).fontSize)`);
  const tap = await b.evalJS(`Math.round(document.querySelector('.top .icon-btn').getBoundingClientRect().height)`);
  ck('أزرار اللمس ٤٠ بكسل على النت', tap >= 40, String(tap));
  const inp = await b.evalJS(`(()=>{const e=document.querySelector('.gate input'); return e?parseFloat(getComputedStyle(e).fontSize):16;})()`);
  ck('خط الحقول ١٦ على النت', inp >= 16, String(inp));
  ck('مفيش أخطاء JS', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 2)));
  await b.shot('/tmp/audit/live-390.png', false);
} catch (e) { console.log('EXCEPTION ' + e.message); out.push(e.message); }
finally { await b.close(); }
console.log(out.length ? 'مشاكل: ' + out.join(' | ') : 'النسخة الحية فيها الإصلاحات');
process.exit(out.length ? 1 : 0);
