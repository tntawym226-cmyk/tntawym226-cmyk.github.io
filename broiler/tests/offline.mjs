import { launch } from '/tmp/hub/broiler/tests/cdp.mjs';
const b = await launch({ width: 390, height: 844, port: 9351, mobile: true });
const bad = [];
const ck = (n, c, x = '') => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : ' ' + x)); if (!c) bad.push(n); };
try {
  await b.goto('https://tantawe.pages.dev/broiler/', 3500);
  await b.fill('[name="name"]', 'عنبر');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await new Promise(r => setTimeout(r, 900));
  await b.evalJS(`BR.act.setDemo()`);
  await new Promise(r => setTimeout(r, 400));
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 1200));
  await b.evalJS(`navigator.serviceWorker.ready.then(()=>1)`);
  await new Promise(r => setTimeout(r, 1500));
  /* قطع الشبكة تماماً ثم إعادة تحميل */
  await b.send('Network.enable');
  await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await b.goto('https://tantawe.pages.dev/broiler/', 2500);
  ck('البرنامج فتح من غير إنترنت', await b.evalJS(`!!document.querySelector('[data-form="unlock"]') || !!document.getElementById('app') && !document.getElementById('app').hidden`));
  ck('البيانات لسه موجودة', await b.evalJS(`(BR.core.S.cycles||[]).length>0`));
  await b.shot('/tmp/shots/offline-390.png', false);
  await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
} catch (e) { console.log('EXCEPTION ' + e.message); bad.push(e.message); }
finally { await b.close(); }
console.log(bad.length ? '\nمشاكل: ' + bad.join(' | ') : '\nأوفلاين تمام');
process.exit(bad.length ? 1 : 0);
