import { launch } from '/tmp/hub/broiler/tests/cdp.mjs';
const LIVE = 'https://tantawe.pages.dev/broiler/';
const b = await launch({ width: 1440, height: 900, port: 9349 });
const bad = [];
const ck = (n, c, x = '') => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : ' ' + x)); if (!c) bad.push(n); };
try {
  await b.goto(LIVE, 3200);
  ck('الصفحة فتحت على النت', await b.evalJS(`!!document.querySelector('[data-form="setup"]')`));
  ck('مفيش بيكن التحليلات', await b.evalJS(`document.documentElement.innerHTML.indexOf('cloudflareinsights')<0`));
  ck('noindex موجود', await b.evalJS(`(document.querySelector('meta[name="robots"]')||{}).content==='noindex,nofollow,noarchive,nosnippet,noimageindex'`));
  await b.fill('[name="name"]', 'عنبر ١ — شبين الكوم');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await new Promise(r => setTimeout(r, 900));
  await b.evalJS(`BR.act.setDemo()`);
  await new Promise(r => setTimeout(r, 400));
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 1200));
  const k = await b.text('.kpis');
  ck('الحساب شغال على النت', k.includes('983') && k.includes('1.054'), k.slice(0, 120));
  await b.shot('/tmp/shots/live-home-1440.png', false);
  await b.viewport(390, 844, true);
  await b.shot('/tmp/shots/live-home-390.png', false);
  ck('مفيش أخطاء JS على النت', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 2)));
  /* المانيفست والـ sw موجودين */
  const man = await b.evalJS(`fetch('/broiler/manifest.webmanifest').then(r=>r.status)`);
  ck('المانيفست موجود', man === 200, String(man));
  const swr = await b.evalJS(`navigator.serviceWorker.getRegistration().then(r=>r? r.scope : 'none')`);
  console.log('  sw scope: ' + swr);
} catch (e) { console.log('EXCEPTION ' + e.message); bad.push(e.message); }
finally { await b.close(); }
console.log(bad.length ? '\nمشاكل: ' + bad.join(' | ') : '\nالنسخة الحية تمام');
process.exit(bad.length ? 1 : 0);
