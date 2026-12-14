/* اختبار الشاشة الحقيقية: أول تشغيل، دورة، إدخال، بيع، إعادة فتح، وقفل. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const OUT = '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

const problems = [];
function check(name, cond, extra = '') {
  if (cond) console.log('  ok   ' + name);
  else { console.log('  FAIL ' + name + ' ' + extra); problems.push(name + ' ' + extra); }
}

const b = await launch({ width: 1440, height: 900, port: 9341 });
try {
  await b.goto(BASE + '/broiler/', 900);

  /* ---- أول تشغيل ---- */
  const setup = await b.evalJS(`!!document.querySelector('[data-form="setup"]')`);
  check('شاشة أول تشغيل ظهرت', setup);
  await b.fill('[name="name"]', 'عنبر ١ — شبين الكوم');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await new Promise(r => setTimeout(r, 700));
  check('دخل البرنامج بعد الكود', await b.evalJS(`!document.getElementById('app').hidden`));
  check('شاشة الدورة الفاضية', (await b.text('.empty h3')).includes('مفيش دورة'));

  /* ---- دورة جديدة ---- */
  await b.evalJS(`location.hash='#/cycle/new'`);
  await new Promise(r => setTimeout(r, 600));
  check('شيت الدورة الجديدة فتح', await b.evalJS(`!!document.querySelector('[data-f="cy"]')`));
  await b.fill('[data-f="cy"] [name="name"]', 'دورة ديسمبر');
  await b.fill('[data-f="cy"] [name="start"]', '2026-12-01');
  await b.fill('[data-f="cy"] [name="chicks"]', '1000');
  await b.fill('[data-f="cy"] [name="chickPrice"]', '18');
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 700));
  const kpiLive = await b.text('.kpis');
  check('الطيور الحية = 1,000', kpiLive.includes('1,000'), kpiLive.slice(0, 60));

  /* ---- إدخال يومي ---- */
  await b.click('[data-act="daily:quick"]');
  check('شيت الإدخال فتح', await b.evalJS(`!!document.querySelector('[data-f="daily"]')`));
  await b.fill('[data-f="daily"] [name="date"]', '2026-12-02');
  await b.fill('[data-f="daily"] [name="dead"]', '4');
  await b.fill('[data-f="daily"] [name="cull"]', '1');
  await b.fill('[data-f="daily"] [name="fs"]', '14');
  await b.fill('[data-f="daily"] [name="water"]', '28');
  await b.fill('[data-f="daily"] [name="temp"]', '33');
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 500));
  check('الإدخال اتحفظ', (await b.text('.quick-note')).includes('يوم 2'), await b.text('.quick-note'));

  /* ---- وزنة ---- */
  await b.evalJS(`location.hash='#/weights'`);
  await new Promise(r => setTimeout(r, 500));
  await b.click('[data-act="w:add"]');
  await b.fill('[data-f="w"] [name="date"]', '2026-12-14');
  await b.fill('[data-f="w"] [name="birds"]', '20');
  await b.fill('[data-f="w"] [name="totalKg"]', '11.4');
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 500));
  check('الوزنة اتحفظت', (await b.text('.tbl')).includes('0.570'), await b.text('.tbl'));

  /* ---- توريد علف ---- */
  await b.evalJS(`location.hash='#/feed'`);
  await new Promise(r => setTimeout(r, 500));
  await b.click('[data-act="feed:add"]');
  await b.fill('[data-f="feed"] [name="date"]', '2026-12-01');
  await b.fill('[data-f="feed"] [name="phase"]', 's');
  await b.fill('[data-f="feed"] [name="bags"]', '20');
  await b.fill('[data-f="feed"] [name="pricePerTon"]', '25500');
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 500));
  const feedTxt = await b.text('.mini-kpis');
  check('توريد العلف اتحفظ (1000 كجم)', feedTxt.includes('1,000'), feedTxt.slice(0, 80));

  /* ---- مصروف ---- */
  await b.evalJS(`location.hash='#/cost'`);
  await new Promise(r => setTimeout(r, 500));
  await b.click('[data-act="cost:add"]');
  await b.fill('[data-f="cost"] [name="date"]', '2026-12-01');
  await b.fill('[data-f="cost"] [name="amount"]', '2000');
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 500));
  check('المصروف اتحفظ', (await b.text('.mini-kpis')).includes('2,000'));

  /* ---- الرئيسية: الأرقام ---- */
  await b.evalJS(`location.hash='#/'`);
  await new Promise(r => setTimeout(r, 600));
  const kpis = await b.text('.kpis');
  console.log('  --- KPIs ---\n' + kpis.replace(/\n/g, ' | '));
  check('نفوق 0.50%', kpis.includes('0.50%'), kpis);
  check('FCR ظهر', kpis.includes('التحويل FCR'), kpis);
  check('تكلفة الكيلو ظهرت', kpis.includes('تكلفة الكيلو'));

  /* ---- بيع ---- */
  await b.evalJS(`location.hash='#/sales'`);
  await new Promise(r => setTimeout(r, 500));
  await b.click('[data-act="sale:add"]');
  await b.fill('[data-f="sale"] [name="date"]', '2026-12-14');
  await b.fill('[data-f="sale"] [name="birds"]', '500');
  await b.fill('[data-f="sale"] [name="totalKg"]', '1200');
  await b.fill('[data-f="sale"] [name="price"]', '62');
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 500));
  check('البيعة اتحفظت', (await b.text('.pnl')).includes('74,400'), await b.text('.pnl'));

  /* ---- صور ---- */
  await b.evalJS(`location.hash='#/'`);
  await new Promise(r => setTimeout(r, 700));
  await b.shot(OUT + '/dash-1440.png', true);
  await b.viewport(390, 844, true);
  await b.shot(OUT + '/dash-390.png', true);
  await b.viewport(1440, 900, false);

  /* ---- القفل ثم الفتح ---- */
  await b.evalJS(`sessionStorage.clear(); localStorage.setItem('tantawe_broiler_tries','{"n":0,"t":0}')`);
  await b.goto(BASE + '/broiler/', 900);
  check('القفل ظهر بعد إعادة التحميل', await b.evalJS(`!!document.querySelector('[data-form="unlock"]')`));
  await b.shot(OUT + '/lock-1440.png');
  await b.fill('[name="c"]', '000000');
  await b.submit('[data-form="unlock"]');
  await new Promise(r => setTimeout(r, 700));
  check('الكود الغلط اترفض', await b.evalJS(`!document.querySelector('.form-err').hidden`));
  await b.fill('[name="c"]', '123456');
  await b.submit('[data-form="unlock"]');
  await new Promise(r => setTimeout(r, 900));
  check('الكود الصح فتح', await b.evalJS(`!document.getElementById('app').hidden`));
  check('الدورة محفوظة بعد إعادة التحميل', (await b.text('.kpis')).includes('495'), (await b.text('.kpis')).slice(0, 40));

  /* ---- التقرير ---- */
  await b.evalJS(`location.hash='#/report'`);
  await new Promise(r => setTimeout(r, 700));
  check('التقرير اتعرض', (await b.text('.report')).includes('تكلفة الكيلو'));
  await b.shot(OUT + '/report-1440.png', true);
  await b.viewport(390, 844, true);
  await b.shot(OUT + '/report-390.png', true);

  /* ---- أخطاء الجافاسكريبت ---- */
  check('مفيش أخطاء JS', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 3)));
  if (b.logs.length) console.log('  logs: ' + b.logs.slice(0, 5).join(' // '));
} catch (e) {
  console.log('EXCEPTION: ' + e.message);
  problems.push('exception: ' + e.message);
} finally {
  await b.close();
}
console.log('\n' + (problems.length ? 'مشاكل: ' + problems.length + '\n' + problems.join('\n') : 'كله تمام'));
process.exit(problems.length ? 1 : 0);
