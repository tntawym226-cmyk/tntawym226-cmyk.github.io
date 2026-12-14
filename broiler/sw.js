/* ============================================================
   عنبر — sw.js
   البرنامج بيفتح من غير إنترنت.

   1. صفحة البرنامج بتيجي من الشبكة الأول، والكاش بديل لما
      الشبكة تكون مقطوعة. تقديم الكاش قبل الشبكة هو اللي بيخلّي
      الزيارة التانية تعلق على نسخة قديمة.
   2. مفيش حاجة بتتقدم من الكاش غير رد كامل 200. الرد الناقص
      أو المحوّل بيتخطى.
   النطاق /broiler/ بس.
   ============================================================ */
var VERSION = 'anbar-v1';
var SHELL = [
  '/broiler/',
  '/broiler/index.html',
  '/broiler/broiler.css',
  '/broiler/calc.js',
  '/broiler/core.js',
  '/broiler/ui.js',
  '/broiler/views.js',
  '/broiler/views2.js',
  '/broiler/act.js',
  '/broiler/app.js',
  '/broiler/manifest.webmanifest',
  '/fonts.css',
  '/fonts/cairo-arabic.woff2',
  '/fonts/cairo-latin.woff2',
  '/fonts/plex-arabic-400.woff2',
  '/fonts/plex-arabic-600.woff2',
  '/fonts/plex-arabic-700.woff2',
  '/fonts/plex-latin-400.woff2',
  '/fonts/plex-latin-600.woff2',
  '/fonts/plex-latin-700.woff2'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === VERSION ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/broiler/') !== 0 && url.pathname !== '/fonts.css') return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put('/broiler/index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('/broiler/index.html').then(function (hit) {
          return hit || caches.match('/broiler/');
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.status === 200) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
