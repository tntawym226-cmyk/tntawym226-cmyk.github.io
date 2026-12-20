/* تحذير الاسترجاع: هل العميل بيعرف إن الكود والكلمات هيرجعوا للنسخة؟ (سنتر + دواجن) */
import { launch } from './cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
const ck = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } };

/* input بيتم عمله في الذاكرة ومش بيتحط في الصفحة — بنمسكه من createElement */
const CATCH_INPUT = `(()=>{if(window.__ci)return 1;const o=document.createElement.bind(document);
  document.createElement=function(t){const el=o(t); if(String(t).toLowerCase()==='input')window.__inp=el; return el;};
  window.__ci=1; return 1;})()`;
const FEED = (objExpr) => `(()=>{const inp=window.__inp; if(!inp)return 'no input';
  const dt=new DataTransfer();
  dt.items.add(new File([JSON.stringify(${objExpr})],'backup.json',{type:'application/json'}));
  inp.files=dt.files; inp.dispatchEvent(new Event('change')); return 'fed';})()`;

const b = await launch({ width: 390, height: 844, port: 9495, mobile: true });
try {
  /* ---------------- السنتر ---------------- */
  await b.goto(BASE + '/center/', 1600);
  await b.fill('#suName', 'سنتر الاسترجاع');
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
  await sleep(1200);
  ck('السنتر: البرنامج فتح', (await b.evalJS(`!!document.getElementById('gate').hidden`)) === true);

  await b.evalJS(`location.hash='#/settings'`); await sleep(800);
  await b.evalJS(CATCH_INPUT);
  await b.evalJS(`(()=>{const bk=JSON.parse(JSON.stringify(window.App.S));
    bk.students=[{id:'s1',name:'طالب من النسخة'}]; bk.payments=[{id:'p1'}];
    bk.settings=Object.assign({},bk.settings,{codeHash:'aa11',codeSalt:'s1',recoveryHash:'bb22',recoverySalt:'s2'});
    window.__bk=bk; return 1;})()`);
  await b.evalJS(`document.querySelector('[data-act="backup-import"]').click()`);
  await sleep(300);
  console.log('  تغذية الملف: ' + await b.evalJS(FEED('window.__bk')));
  await sleep(700);
  const cbody = await b.evalJS(`(()=>{const m=document.querySelector('#modalHost .modal-body');return m?m.textContent.replace(/\\s+/g,' ').trim():''})()`);
  console.log('  السنتر/تأكيد: ' + cbody);
  ck('السنتر: التأكيد بيقول إن الكود وكلمات الاسترجاع هيرجعوا للنسخة',
    /الكود وكلمات الاسترجاع هيرجعوا/.test(cbody), cbody);
  ck('السنتر: التأكيد بيقول هتحتاج النسخة تاني', /هتحتاج النسخة تاني/.test(cbody), cbody);
  await b.evalJS(`document.querySelector('#modalHost [data-yes]').click()`);
  await sleep(900);
  const ctoast = await b.evalJS(`(()=>{const t=[...document.querySelectorAll('#toastHost *, .toast')].map(x=>x.textContent).join(' ');return t.replace(/\\s+/g,' ').trim()})()`);
  console.log('  السنتر/توست: ' + ctoast.slice(0, 120));
  ck('السنتر: التوست بيقول الكود والكلمات بقوا بتوع النسخة',
    /بقوا بتوع النسخة/.test(ctoast) && /النسخة تاني/.test(ctoast), ctoast.slice(0, 120));
  await b.shot('/tmp/qa/restore-center-390.png', false);
  await b.close();

  /* ---------------- الدواجن ---------------- */
  const d = await launch({ width: 390, height: 844, port: 9496, mobile: true });
  await d.goto(BASE + '/broiler/', 1600);
  await d.fill('[name="name"]', 'مزرعة الاسترجاع');
  await d.fill('[name="c1"]', '123456');
  await d.fill('[name="c2"]', '123456');
  await d.submit('[data-form="setup"]');
  await sleep(900);
  await d.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(1200);
  await d.evalJS(`location.hash='#/settings'`); await sleep(700);
  await d.evalJS(CATCH_INPUT);
  await d.evalJS(`(()=>{const bk=JSON.parse(JSON.stringify(BR.core.S));
    bk.sec=Object.assign({},bk.sec,{hash:'aa11',salt:'s1',recHash:'bb22',recSalt:'s2'});
    window.__bk=bk; return 1;})()`);
  await d.evalJS(`document.querySelector('[data-act="set:import"]').click()`);
  await sleep(300);
  console.log('  تغذية الملف: ' + await d.evalJS(FEED('window.__bk')));
  await sleep(700);
  const dbody = await d.evalJS(`(()=>{const s=document.querySelector('.sheet .sheet-p');return s?s.textContent.replace(/\\s+/g,' ').trim():''})()`);
  console.log('  الدواجن/تأكيد: ' + dbody);
  ck('الدواجن: التأكيد بيقول إن الكود والكلمات هيرجعوا للنسخة',
    /الكود وكلمات الاسترجاع هيرجعوا/.test(dbody), dbody);
  ck('الدواجن: التأكيد بيقول هتحتاج النسخة تاني', /هتحتاج النسخة تاني/.test(dbody), dbody);
  await d.evalJS(`document.querySelector('.sheet [data-ok]').click()`);
  await sleep(900);
  const dtoast = await d.evalJS(`(()=>{const t=[...document.querySelectorAll('#toasts *, #toast-host *')].map(x=>x.textContent).join(' ');return t.replace(/\\s+/g,' ').trim()})()`);
  console.log('  الدواجن/توست: ' + dtoast.slice(0, 120));
  ck('الدواجن: التوست بيقول الكود والكلمات بقوا بتوع النسخة',
    /بقوا بتوع النسخة/.test(dtoast) && /النسخة تاني/.test(dtoast), dtoast.slice(0, 120));
  await d.shot('/tmp/qa/restore-broiler-390.png', false);
  await d.close();

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
} catch (e) { console.log('EXCEPTION ' + e.message); fails.push(e.message); }
process.exit(fails.length ? 1 : 0);
