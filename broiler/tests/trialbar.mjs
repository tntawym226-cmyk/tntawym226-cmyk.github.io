/* شريط الترخيص على ٣٩٠ و٣٦٠: النص مقروء والزرار جوه ومش طافي. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const b = await launch({ width: 390, height: 844, port: 9460, mobile: true });

const info = () => b.evalJS(`(()=>{const bar=document.querySelector('.lic-bar'); if(!bar) return 'null';
  const r=bar.getBoundingClientRect(), tx=bar.querySelector('.lic-tx'), btn=bar.querySelector('.btn');
  const rb=btn.getBoundingClientRect(), rt=tx.getBoundingClientRect();
  const cs=getComputedStyle(bar);
  return JSON.stringify({h:Math.round(r.height), w:Math.round(r.width), dir:cs.flexDirection,
    txLines:Math.round(rt.height/ (parseFloat(getComputedStyle(tx).lineHeight)||16)),
    btnW:Math.round(rb.width), btnH:Math.round(rb.height), btnInside: rb.left>=r.left-1 && rb.right<=r.right+1,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth+1,
    btnLeft:Math.round(rb.left-bar.getBoundingClientRect().left)});})()`);

try {
  await b.goto(BASE + '/broiler/', 1500);
  if (await b.evalJS(`!!document.querySelector('[data-form="setup"]')`)) {
    await b.fill('[name="name"]', 'مزرعة الموبايل');
    await b.fill('[name="c1"]', '123456');
    await b.fill('[name="c2"]', '123456');
    await b.submit('[data-form="setup"]');
    await sleep(700);
    await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
    await sleep(1200);
  }
  for (const w of [390, 360]) {
    await b.viewport(w, 844, true);
    await b.evalJS(`location.hash='#/'`); await sleep(600);
    const i = JSON.parse(await info());
    console.log('  ' + w + 'px: ' + JSON.stringify(i));
    ck(w + ': الشريط مش بيطلع برة الشاشة', i.overflow === false);
    ck(w + ': النص فوق والزرار تحت', i.dir === 'column', i.dir);
    ck(w + ': الزرار بعرض الشريط', i.btnW >= i.w - 30, i.btnW + '/' + i.w);
    ck(w + ': الزرار جوه الشريط', i.btnInside === true);
    ck(w + ': الزرار بارتفاع لمس', i.btnH >= 38, String(i.btnH));
    ck(w + ': النص مش أكتر من ٣ سطور', i.txLines <= 3, String(i.txLines));
    ck(w + ': الشريط مش طويل', i.h <= 130, String(i.h));
    await b.shot('/tmp/qa/trialbar-' + w + '.png', false);
  }
  /* وضع القراءة */
  await b.evalJS(`(async()=>{const open=()=>new Promise(r=>{const q=indexedDB.open('tantawe-license-broiler',1);
    q.onupgradeneeded=()=>{try{q.result.createObjectStore('kv')}catch(e){}};q.onsuccess=()=>r(q.result);q.onerror=()=>r(null);});
    const db=await open();
    const get=k=>new Promise(r=>{const t=db.transaction('kv','readonly').objectStore('kv').get(k);t.onsuccess=()=>r(t.result);t.onerror=()=>r(null);});
    const put=(k,v)=>new Promise(r=>{const t=db.transaction('kv','readwrite').objectStore('kv').put(v,k);t.onsuccess=()=>r(1);t.onerror=()=>r(0);});
    const rec=(await get('rec'))||{};
    const d=new Date(); d.setDate(d.getDate()-20);
    const next={start:d.toISOString().slice(0,10),last:new Date().toISOString().slice(0,10),lic:rec.lic||''};
    localStorage.setItem('tantawe-license-broiler.state',JSON.stringify(next)); await put('rec',next); return 'ok';})()`);
  await b.goto(BASE + '/broiler/', 1500);
  await b.viewport(360, 844, true); await sleep(500);
  const ro = JSON.parse(await info());
  console.log('  قراءة 360px: ' + JSON.stringify(ro));
  const roTx = await b.text('.lic-bar');
  ck('وضع القراءة: النص الصح', /وضع القراءة/.test(roTx) && !/تجربة/.test(roTx), roTx.slice(0,60));
  ck('وضع القراءة: مش بيطلع برة', ro.overflow === false);
  ck('وضع القراءة: النص فوق والزرار تحت', ro.dir === 'column');
  ck('وضع القراءة: الزرار جوه', ro.btnInside === true && ro.btnH >= 38);
  await b.shot('/tmp/qa/readonlybar-360.png', false);
  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
