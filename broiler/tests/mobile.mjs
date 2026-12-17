/* تيست الموبايل: التمدد، أحجام اللمس، خط الحقول، والشيت. */
import { launch } from './cdp.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
function ck(n, c, x = '') { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } }
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10); };
const t = new Date();
const TODAY = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

async function fresh(b) {
  /* نلغي الـservice worker في التيست عشان منقيسش نسخة قديمة من الكاش */
  await b.evalJS(`navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).then(()=>caches&&caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))))`).catch(()=>{});
}
const b = await launch({ width: 390, height: 844, port: 9380, mobile: true });
const go = async h => { await b.evalJS(`location.hash='${h}'`); await sleep(450); };

try {
  await b.goto(BASE + '/broiler/', 1300);
  await fresh(b); await b.goto(BASE + '/broiler/', 1000);
  /* اسم مزرعة طويل جداً + أرقام كبيرة: أسوأ حالة للتخطيط */
  await b.fill('[name="name"]', 'مزرعة النور للتسمين والدواجن — عنبر ١٢ الطريق الزراعي شبين الكوم المنوفية');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(700);
  await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(700);
  await b.evalJS(`(()=>{
    const C=BR.calc; const start=C.addDays('${TODAY}',-29);
    const cy=BR.core.newCycle({name:'دورة العنبر ١٢ — نوفمبر', start:start, chicks:12500, chickPrice:19.75, targetDays:38});
    for(let d=1;d<=30;d++){
      const feed=Math.round((14+5.4*(d-1))*12);
      cy.daily.push({id:'d'+d,date:C.addDays(start,d-1),dead:(d%5===0?9:3),cull:0,
        feed:{s:d<=11?feed:0,g:(d>11&&d<=24)?feed:0,f:d>24?feed:0},water:feed*2,temp:28,note:''});
    }
    cy.weights.push({id:'w1',date:C.addDays(start,28),birds:100,totalKg:219.4,note:''});
    cy.feeds.push({id:'f1',date:start,phase:'s',bags:220,kgPerBag:50,pricePerTon:25950,note:''});
    cy.feeds.push({id:'f2',date:C.addDays(start,10),phase:'g',bags:330,kgPerBag:50,pricePerTon:25800,note:''});
    cy.feeds.push({id:'f3',date:C.addDays(start,24),phase:'f',bags:240,kgPerBag:50,pricePerTon:25600,note:''});
    cy.costs.push({id:'k1',date:start,cat:'lab',amount:24500,note:'عاملين'});
    BR.core.save();})()`);
  await go('#/');
  await sleep(400);

  const routes = ['#/', '#/log', '#/weights', '#/feed', '#/vac', '#/cost', '#/sales', '#/history', '#/settings', '#/report'];
  for (const r of routes) {
    await go(r);
    const o = JSON.parse(await b.evalJS(`(()=>{const de=document.documentElement;
      return JSON.stringify({sw:de.scrollWidth, cw:de.clientWidth, w:innerWidth});})()`));
    ck('مفيش تمدد أفقي في ' + r + ' (' + o.sw + '/' + o.cw + ')', o.sw <= o.cw + 1, JSON.stringify(o));
  }

  /* أحجام اللمس */
  await go('#/');
  const taps = JSON.parse(await b.evalJS(`(()=>{
    const bad=[];
    document.querySelectorAll('.tabbar a, .tabbar button, .btn, .icon-btn, .nav a').forEach(e=>{
      const r=e.getBoundingClientRect();
      if(r.width===0&&r.height===0) return;
      if(r.height<38 || r.width<34) bad.push((e.className||e.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height));
    });
    return JSON.stringify(bad);})()`));
  ck('كل أزرار اللمس ٣٨ بكسل أو أكتر', taps.length === 0, taps.join(', '));

  /* خط الحقول ١٦ بكسل (آيفون بيعمل زووم لو أقل) */
  const fonts = JSON.parse(await b.evalJS(`(()=>{
    const bad=[];
    document.querySelectorAll('input,select,textarea').forEach(e=>{
      if(e.type==='checkbox'||e.type==='radio'||e.type==='range') return;
      const fs=parseFloat(getComputedStyle(e).fontSize);
      if(fs<16) bad.push((e.name||e.id||e.type)+':'+fs);
    });
    return JSON.stringify(bad.slice(0,8));})()`));
  ck('خط الحقول ١٦ بكسل أو أكتر', fonts.length === 0, fonts.join(', '));

  /* الشيت بيدخل الشاشة وزرار الحفظ ظاهر */
  await b.click('[data-act="daily:quick"]'); await sleep(300);
  const sh = JSON.parse(await b.evalJS(`(()=>{const s=document.querySelector('.sheet');const ok=s.querySelector('[data-ok]');
    const r=s.getBoundingClientRect(), o=ok.getBoundingClientRect();
    return JSON.stringify({top:Math.round(r.top), bottom:Math.round(r.bottom), okBottom:Math.round(o.bottom), vh:innerHeight,
      okW:Math.round(o.width), okH:Math.round(o.height)});})()`));
  ck('الشيت جوه الشاشة', sh.top >= 0 && sh.bottom <= sh.vh + 1, JSON.stringify(sh));
  ck('زرار الحفظ ظاهر وكبير', sh.okBottom <= sh.vh + 1 && sh.okH >= 38, JSON.stringify(sh));

  /* لوحة الأرقام: ما بتحجبش آخر حاجة في الصفحة */
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(250);
  await b.evalJS(`window.scrollTo(0, document.body.scrollHeight)`); await sleep(300);
  const last = JSON.parse(await b.evalJS(`(()=>{const tab=document.querySelector('.tabbar').getBoundingClientRect();
    const cards=[...document.querySelectorAll('.main .card, .main .kpi, .main .quick')];
    const lastCard=cards[cards.length-1].getBoundingClientRect();
    return JSON.stringify({tabTop:Math.round(tab.top), lastBottom:Math.round(lastCard.bottom)});})()`));
  ck('آخر كارت مش متغطي بالتاب بار', last.lastBottom <= last.tabTop + 2, JSON.stringify(last));

  /* الأرقام الكبيرة مش بتطلع برة الكروت */
  const overflowNums = JSON.parse(await b.evalJS(`(()=>{const bad=[];
    document.querySelectorAll('.kpi, .mini-kpis > div, .proj-grid > div').forEach(c=>{
      if(c.scrollWidth>c.clientWidth+1) bad.push((c.innerText||'').slice(0,24));
    }); return JSON.stringify(bad.slice(0,5));})()`));
  ck('الأرقام جوه الكروت', overflowNums.length === 0, overflowNums.join(' | '));

  /* اسم طويل مش بيكسر الهيدر */
  const head = JSON.parse(await b.evalJS(`(()=>{const h=document.querySelector('.top').getBoundingClientRect();
    return JSON.stringify({h:Math.round(h.height), sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth});})()`));
  ck('الهيدر بارتفاعه الطبيعي مع اسم طويل', head.h <= 70 && head.sw <= head.cw + 1, JSON.stringify(head));

  /* سرعة الرسم مع ٣٠ يوم */
  const t0 = Date.now(); await go('#/log'); const ms = Date.now() - t0;
  ck('اليوميات بتفتح بسرعة (' + ms + 'ms)', ms < 2500, ms + 'ms');

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
  await b.shot('/tmp/audit/mobile-home.png', false);
  await go('#/log'); await b.shot('/tmp/audit/mobile-log.png', false);
} catch (e) {
  console.log('EXCEPTION: ' + e.message); fails.push('exception: ' + e.message);
} finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
