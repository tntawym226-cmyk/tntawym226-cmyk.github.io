/* مولّد كلمات الاسترجاع: ٢٠٠ مجموعة من الدالة الحقيقية في البرنامج، وعدد اللي فيها تكرار. */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };
const N = 200;

const draw = (b, expr) => b.evalJS(`(()=>{const sets=[];for(let i=0;i<${N};i++)sets.push(${expr}());
  let dup=0, ex=[];
  sets.forEach(s=>{ if(new Set(s).size!==s.length){dup++; if(ex.length<3)ex.push(s.join(' '));} });
  const lens=new Set(sets.map(s=>s.length));
  const words=new Set([].concat(...sets));
  return JSON.stringify({n:sets.length,dup:dup,ex:ex,lens:[...lens],uniqWords:words.size,first:sets[0].join(' ')});})()`);

const b = await launch({ width: 1200, height: 900, port: 9490 });
try {
  await b.goto(BASE + '/center/', 1600);
  const c = JSON.parse(await draw(b, 'window.App.makePhrase'));
  console.log('  السنتر: ' + JSON.stringify(c));
  ck('السنتر: ٢٠٠ مجموعة اتولدت', c.n === N, String(c.n));
  ck('السنتر: صفر مجموعة فيها تكرار', c.dup === 0, 'تكرار في ' + c.dup);
  ck('السنتر: كل مجموعة ١٢ كلمة', c.lens.length === 1 && c.lens[0] === 12, JSON.stringify(c.lens));

  await b.goto(BASE + '/pos/', 1600);
  const p = JSON.parse(await draw(b, 'function(){return POS.randomWords(12)}'));
  console.log('  الكاشير: ' + JSON.stringify(p));
  ck('الكاشير: ٢٠٠ مجموعة اتولدت', p.n === N, String(p.n));
  ck('الكاشير: صفر مجموعة فيها تكرار', p.dup === 0, 'تكرار في ' + p.dup);
  ck('الكاشير: كل مجموعة ١٢ كلمة', p.lens.length === 1 && p.lens[0] === 12, JSON.stringify(p.lens));

  /* نص السنتر بقى بنفس صراحة الدواجن */
  await b.goto(BASE + '/center/', 1200);
  await b.viewport(390, 844, true); await sleep(300);
  await b.fill('#suName', 'سنتر النص');
  await b.fill('#suCode', '1234');
  await b.fill('#suCode2', '1234');
  await b.submit('[data-mode="setup"]');
  await sleep(900);
  const p1 = await b.evalJS(`(()=>{const e=document.querySelector('.gate-card p');return e?e.textContent.replace(/\\s+/g,' ').trim():''})()`);
  console.log('  نص السنتر: ' + p1);
  ck('السنتر: بيقول أي حد يعرفهم يقدر يفتح البرنامج', /أي حد يعرفهم يقدر يفتح البرنامج/.test(p1), p1);
  ck('السنتر: بيقول يعمل كود دخول جديد', /كود دخول جديد/.test(p1), p1);
  ck('السنتر: بيقول لحد ما تعمل غيرهم', /لحد ما تعمل غيرهم/.test(p1), p1);
  ck('السنتر: لسه بيقول مفتاح دائم', /مفتاح دائم/.test(p1), p1);
  ck('السنتر 390: مفيش قص أفقي', (await b.evalJS(`document.documentElement.scrollWidth>document.documentElement.clientWidth+1`)) === false);
  await b.shot('/tmp/qa/phrase-center-390.png', false);

  /* دورة كاملة بالمولّد الجديد: نكتب اللي طلبوه ونرجع بالكلمات */
  const words = await b.evalJS(`[...document.querySelectorAll('.phrase span')].map(x=>x.textContent.replace(/^\\d+/,'').trim())`);
  console.log('  الكلمات المعروضة: ' + words.join(' '));
  ck('السنتر: ١٢ كلمة معروضة كلهم مختلفين', words.length === 12 && new Set(words).size === 12, String(words.length));
  await b.evalJS(`(()=>{document.getElementById('phWrote').click();document.querySelector('[data-act="phrase-next"]').click();})()`);
  await sleep(700);
  const asks = await b.evalJS(`[...document.querySelectorAll('[data-pos]')].map(i=>+i.getAttribute('data-pos'))`);
  console.log('  بيسأل عن: ' + JSON.stringify(asks));
  for (const pos of asks) {
    await b.fill('[data-pos="' + pos + '"]', words[pos]);
  }
  await b.submit('[data-mode="phrase-check"]');
  await sleep(1200);
  const started = await b.evalJS(`(()=>{const g=document.getElementById('gate');
    return JSON.stringify({gateHidden: !!(g&&g.hidden), hash: !!(window.App&&App.S&&App.S.settings&&App.S.settings.recoveryHash)});})()`);
  console.log('  بعد التأكيد: ' + started);
  const st = JSON.parse(started);
  ck('السنتر: الكلمات المقترحة اتحققت وفتحت البرنامج', st.gateHidden === true, started);
  ck('السنتر: هاش الاسترجاع اتسجل', st.hash === true, started);
  await b.viewport(1440, 900, false); await sleep(300);
  await b.shot('/tmp/qa/phrase-center-1440.png', false);
  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
