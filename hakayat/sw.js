const CACHE='hk-v15';
const ASSETS=["index.html", "css/style.css", "js/app.js", "js/data.js", "manifest.json", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "fonts/NotoNaskhArabic-Regular.ttf", "fonts/NotoNaskhArabic-Bold.ttf", "img/s1/00.webp", "img/s1/01.webp", "img/s1/02.webp", "img/s1/03.webp", "img/s1/04.webp", "img/s1/05.webp", "img/s1/06.webp", "img/s1/07.webp", "img/s1/08.webp", "img/s1/09.webp", "img/s1/10.webp", "img/s1/11.webp", "img/s1/12.webp", "img/s2/00.webp", "img/s2/01.webp", "img/s2/02.webp", "img/s2/03.webp", "img/s2/04.webp", "img/s2/05.webp", "img/s2/06.webp", "img/s2/07.webp", "img/s2/08.webp", "img/s2/09.webp", "img/s2/10.webp", "img/s2/11.webp", "img/s2/12.webp", "img/s3/00.webp", "img/s3/01.webp", "img/s3/02.webp", "img/s3/03.webp", "img/s3/04.webp", "img/s3/05.webp", "img/s3/06.webp", "img/s3/07.webp", "img/s3/08.webp", "img/s3/09.webp", "img/s3/10.webp", "img/s3/11.webp", "img/s3/12.webp", "img/s4/00.webp", "img/s4/01.webp", "img/s4/02.webp", "img/s4/03.webp", "img/s4/04.webp", "img/s4/05.webp", "img/s4/06.webp", "img/s4/07.webp", "img/s4/08.webp", "img/s4/09.webp", "img/s4/10.webp", "img/s4/11.webp", "img/s4/12.webp", "img/s5/00.webp", "img/s5/01.webp", "img/s5/02.webp", "img/s5/03.webp", "img/s5/04.webp", "img/s5/05.webp", "img/s5/06.webp", "img/s5/07.webp", "img/s5/08.webp", "img/s5/09.webp", "img/s5/10.webp", "img/s5/11.webp", "img/s5/12.webp", "img/s6/00.webp", "img/s6/01.webp", "img/s6/02.webp", "img/s6/03.webp", "img/s6/04.webp", "img/s6/05.webp", "img/s6/06.webp", "img/s6/07.webp", "img/s6/08.webp", "img/s6/09.webp", "img/s6/10.webp", "img/s6/11.webp", "icons/splash-750x1334.png", "icons/splash-1170x2532.png", "icons/splash-1284x2778.png", "img/s7/00.webp", "img/s7/01.webp", "img/s7/02.webp", "img/s7/03.webp", "img/s7/04.webp", "img/s7/05.webp", "img/s7/06.webp", "img/s7/07.webp", "img/s7/08.webp", "img/s7/09.webp", "img/s7/10.webp", "img/s7/11.webp", "img/s7/12.webp", "img/s8/00.webp", "img/s8/01.webp", "img/s8/02.webp", "img/s8/03.webp", "img/s8/04.webp", "img/s8/05.webp", "img/s8/06.webp", "img/s8/07.webp", "img/s8/08.webp", "img/s8/09.webp", "img/s8/10.webp", "img/s8/11.webp", "img/s8/12.webp", "img/s9/00.webp", "img/s9/01.webp", "img/s9/02.webp", "img/s9/03.webp", "img/s9/04.webp", "img/s9/05.webp", "img/s9/06.webp", "img/s9/07.webp", "img/s9/08.webp", "img/s9/09.webp", "img/s9/10.webp", "img/s9/11.webp", "img/s9/12.webp", "img/s10/00.webp", "img/s10/01.webp", "img/s10/02.webp", "img/s10/03.webp", "img/s10/04.webp", "img/s10/05.webp", "img/s10/06.webp", "img/s10/07.webp", "img/s10/08.webp", "img/s10/09.webp", "img/s10/10.webp", "img/s10/11.webp", "img/s10/12.webp", "img/s11/00.webp", "img/s11/01.webp", "img/s11/02.webp", "img/s11/03.webp", "img/s11/04.webp", "img/s11/05.webp", "img/s11/06.webp", "img/s11/07.webp", "img/s11/08.webp", "img/s11/09.webp", "img/s11/10.webp", "img/s11/11.webp", "img/s11/12.webp"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then(cs => { cs.forEach(c => {
      try {
        const u = new URL(c.url);
        if (!u.searchParams.get('s')) u.searchParams.set('swupd', '1');
        c.navigate(u.toString());
      } catch (err) {}
    }); }));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('index.html'));
    })
  );
});
