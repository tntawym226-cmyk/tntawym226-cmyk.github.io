/* ترخيص: تجربة بتنتهي، قراءة بعدها، كود غلط، كود صح، ونقل لجهاز تاني. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let pass = 0;
function ck(n, c, x = '') { if (c) { pass++; console.log('  ok   ' + n); } else { fails.push(n + ' :: ' + x); console.log('  FAIL ' + n + ' :: ' + x); } }

const b = await launch({ width: 1440, height: 900, port: 9420 });
async function fresh() {
  await b.evalJS(`navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).then(()=>caches&&caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))))`).catch(() => { });
}
const go = async h => { await b.evalJS(`location.hash='${h}'`); await sleep(400); };
const lic = () => b.evalJS(`JSON.stringify({mode:BR.lic.last().mode, left:BR.lic.last().trial&&BR.lic.last().trial.left, dev:BR.lic.last().deviceKey, canWrite:BR.lic.canWrite()})`);
const setFields = o => b.evalJS(`(()=>{const s=document.querySelector('.sheet');const o=${JSON.stringify(o)};
  for(const k in o){const e=s.querySelector('[name="'+k+'"]'); if(!e) continue; e.value=String(o[k]);
  e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
const errText = () => b.evalJS(`(()=>{const s=document.querySelector('.sheet'); if(!s) return 'NOSHEET'; const e=s.querySelector('.form-err'); return e && !e.hidden ? e.textContent : '';})()`);

try {
  await b.goto(BASE + '/broiler/', 1400);
  await fresh();
  await b.goto(BASE + '/broiler/', 1200);
  await b.fill('[name="name"]', 'مزرعة الترخيص');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await sleep(700);
  await b.evalJS(`(()=>{const a=document.getElementById('recAck'); if(a){a.click(); document.getElementById('recGo').click();}})()`);
  await sleep(800);

  /* ---------- ١) التجربة ---------- */
  console.log('\n-- التجربة --');
  let L = JSON.parse(await lic());
  ck('أول تشغيل = تجربة', L.mode === 'trial', L.mode);
  ck('فاضل ١٥ يوم', L.left === 15, String(L.left));
  ck('الكتابة مفتوحة', L.canWrite === true);
  ck('فيه كود جهاز', /^[0-9A-F]{16}$/.test(L.dev || ''), L.dev);
  const price = await b.evalJS(`BR.lic.priceLine()`);
  ck('السعر بيقول «لسه ما اتحددش»', price === 'السعر لسه ما اتحددش', price);

  /* دورة عشان نتأكد إن البيانات بتفضل */
  await go('#/cycle/new');
  await setFields({ name: 'دورة الترخيص', start: '2026-12-01', chicks: 1000, chickPrice: 18 });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(500);
  const cyc = await b.evalJS(`BR.core.S.cycles.length`);
  ck('دورة اتعملت في التجربة', cyc === 1);

  /* ---------- ٢) التجربة خلصت ---------- */
  console.log('\n-- التجربة خلصت --');
  await b.evalJS(`(()=>{const S=BR.core.S; const d=new Date(); d.setDate(d.getDate()-20);
    S.lic.install = d.toISOString().slice(0,10); BR.core.save();})()`);
  await b.goto(BASE + '/broiler/', 1400);
  L = JSON.parse(await lic());
  ck('بقى وضع قراءة', L.mode === 'readonly', L.mode);
  ck('الكتابة اتقفلت', L.canWrite === false);
  ck('البيانات لسه بتفتح', (await b.evalJS(`document.querySelectorAll('.kpi').length`)) > 0);
  ck('شريط وضع القراءة ظاهر', (await b.text('.lic-bar')).includes('وضع القراءة'), await b.text('.lic-bar'));
  const kpiTxt = await b.text('.kpis');
  ck('الأرقام بتتحسب عادي', /طيور حية/.test(kpiTxt) && /\d/.test(kpiTxt));

  /* الكتابة ممنوعة */
  await go('#/log');
  await b.evalJS(`document.querySelector('[data-act="daily:add"]').click()`); await sleep(400);
  const ended = await b.text('.sheet');
  ck('محاولة التسجيل بتطلع شاشة «التجربة خلصت»', /التجربة خلصت/.test(ended), ended.slice(0, 80));
  ck('الشاشة فيها السعر وكود الجهاز', /السعر/.test(ended) && /كود الجهاز/.test(ended));
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(300);

  /* التصدير والطباعة شغالين */
  await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: '/tmp/audit' });
  await go('#/settings');
  await b.click('[data-act="set:export"]'); await sleep(900);
  const files = fs.readdirSync('/tmp/audit').filter(f => f.startsWith('anbar-backup'));
  ck('النسخة الاحتياطية شغالة في وضع القراءة', files.length > 0, files.join(','));
  await go('#/report');
  const pdf = await b.send('Page.printToPDF', { printBackground: true });
  ck('الطباعة شغالة في وضع القراءة', Buffer.from(pdf.data, 'base64').length > 8000);

  /* إعدادات ممنوعة */
  await go('#/settings');
  const blocked = await b.evalJS(`(()=>{const f=document.querySelector('[data-form="farm"]');
    if(!f) return 'nof'; f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); return 'sent';})()`);
  await sleep(400);
  ck('حفظ الإعدادات ممنوع في وضع القراءة', /التجربة خلصت/.test(await b.text('.sheet')));
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(250);

  /* ---------- ٣) كود غلط ثم كود صح ---------- */
  console.log('\n-- التفعيل --');
  const dev = L.dev;
  await b.evalJS(`document.querySelector('[data-act="lic:enter"]').click()`); await sleep(400);
  await setFields({ code: 'AAAA-BBBB-CCCC-DDDD-EEEE' });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(700);
  const e1 = await errText();
  ck('كود غلط مرفوض', !!e1 && e1 !== 'NOSHEET', 'err=' + e1);
  ck('لسه وضع قراءة بعد الكود الغلط', JSON.parse(await lic()).mode === 'readonly');

  /* الكود الصح: بيتحسب بنفس خوارزمية أداة محمد */
  const good = await b.evalJS(`BR.lic.expectedFor('${dev}').then(c=>BR.lic.fmtCode(c))`);
  await setFields({ code: good });
  await b.evalJS(`document.querySelector('.sheet [data-ok]').click()`); await sleep(900);
  L = JSON.parse(await lic());
  ck('الكود الصح فعّل البرنامج', L.mode === 'licensed', L.mode);
  ck('الكتابة رجعت', L.canWrite === true);
  ck('الدورة لسه موجودة', (await b.evalJS(`BR.core.S.cycles.length`)) === 1);
  const stored = await b.evalJS(`localStorage.getItem('tantawe_broiler_v1')`);
  ck('كود التفعيل متخزن كـhash مش نص', stored.indexOf(good.replace(/-/g, '')) < 0);
  /* كتابة جديدة بعد التفعيل */
  await go('#/');
  await b.evalJS(`document.querySelector('[data-act="daily:quick"]').click()`); await sleep(350);
  ck('التسجيل فتح تاني', await b.evalJS(`!!document.querySelector('[data-f="daily"]')`));
  await b.evalJS(`document.querySelector('.sheet [data-x]').click()`); await sleep(250);

  /* ---------- ٤) نقل الجهاز ---------- */
  console.log('\n-- الجهاز اتغير --');
  const dump = await b.evalJS(`localStorage.getItem('tantawe_broiler_v1')`);
  /* جهاز تاني: بصمة مختلفة (نظام ولغة وتوقيت) */
  await b.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (X11; Linux armv8l) AppleWebKit/537.36 Chrome/120 Safari/537.36', platform: 'Linux armv8l' });
  await b.send('Emulation.setTimezoneOverride', { timezoneId: 'America/New_York' });
  await b.evalJS(`localStorage.setItem('tantawe_broiler_v1', ${JSON.stringify(dump)})`);
  await b.goto(BASE + '/broiler/', 1500);
  L = JSON.parse(await lic());
  ck('النسخة على جهاز تاني بترجع قراءة بس', L.mode === 'readonly', L.mode);
  ck('والبيانات موجودة', (await b.evalJS(`BR.core.S.cycles.length`)) === 1);
  ck('وبتفتح وتتعرض', (await b.evalJS(`document.querySelectorAll('.kpi').length`)) > 0);

  console.log('\n== ' + pass + ' نجح، ' + fails.length + ' فشل ==');
  if (fails.length) console.log(fails.join('\n'));
  await b.shot('/tmp/audit/lic-readonly.png', false);
} catch (e) {
  console.log('EXCEPTION: ' + e.message);
  fails.push('exception: ' + e.message);
} finally { await b.close(); }
process.exit(fails.length ? 1 : 0);
