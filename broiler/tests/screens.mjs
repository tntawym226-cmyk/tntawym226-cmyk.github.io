/* صور كل الشاشات على ١٤٤٠ و٣٩٠ + فحص التمدد الأفقي والأخطاء. */
import { launch } from './cdp.mjs';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const OUT = '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

const b = await launch({ width: 1440, height: 900, port: 9346 });
const bad = [];
try {
  await b.goto(BASE + '/broiler/', 900);
  await b.fill('[name="name"]', 'عنبر ١ — شبين الكوم');
  await b.fill('[name="c1"]', '123456');
  await b.fill('[name="c2"]', '123456');
  await b.submit('[data-form="setup"]');
  await new Promise(r => setTimeout(r, 800));
  await b.evalJS(`BR.act.setDemo()`);
  await new Promise(r => setTimeout(r, 400));
  await b.click('.sheet [data-ok]');
  await new Promise(r => setTimeout(r, 900));

  const routes = [
    ['#/', 'home'], ['#/log', 'log'], ['#/weights', 'weights'], ['#/feed', 'feed'],
    ['#/vac', 'vac'], ['#/cost', 'cost'], ['#/sales', 'sales'], ['#/history', 'history'],
    ['#/settings', 'settings'], ['#/report', 'report']
  ];

  for (const [w, h, tag] of [[1440, 900, '1440'], [390, 844, '390']]) {
    await b.viewport(w, h, w < 500);
    for (const [hash, name] of routes) {
      await b.evalJS(`location.hash='${hash}'`);
      await new Promise(r => setTimeout(r, 650));
      const chk = await b.evalJS(`(()=>{const de=document.documentElement;
        return JSON.stringify({sw:de.scrollWidth, cw:de.clientWidth,
          txt:(document.querySelector('.main')||{}).innerText.length||0});})()`);
      const o = JSON.parse(chk);
      if (o.sw > o.cw + 1) bad.push(name + '@' + tag + ' تمدد ' + o.sw + '>' + o.cw);
      if (o.txt < 40) bad.push(name + '@' + tag + ' صفحة فاضية');
      await b.shot(OUT + '/' + name + '-' + tag + '.png', true);
    }
  }
  if (b.errors.length) bad.push('JS: ' + b.errors.slice(0, 3).join(' | '));
  console.log(bad.length ? 'مشاكل:\n' + bad.join('\n') : 'كل الشاشات تمام');
} catch (e) {
  console.log('EXCEPTION ' + e.message);
  bad.push(e.message);
} finally { await b.close(); }
process.exit(bad.length ? 1 : 0);
