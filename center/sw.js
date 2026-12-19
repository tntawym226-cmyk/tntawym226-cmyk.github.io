/* ============================================================
   MADAR — sw.js
   Makes the program work with the network off. The whole app is a
   handful of small files, so every one of them is cached on install.

   Navigation is network first: a page load asks the network and only
   falls back to the saved shell when the network is gone. Serving the
   cached shell first is what kept showing an old build after a deploy.

   Scope is /center/, so nothing else on the site is touched.
   ============================================================ */
var VERSION = 'madar-v11';
var PREVIOUS = 'madar-v10';   /* الكاش اللي قبله بيفضل لحد الدورة الجاية */
var SHELL = [
  '/center/',
  '/center/index.html',
  '/center/center.css',
  '/center/demo.js',
  '/center/license.js',
  '/center/core.js',
  '/center/ui.js',
  '/center/views-main.js',
  '/center/views-ops.js',
  '/center/views-admin.js',
  '/center/app.js',
  '/fonts.css',
  '/fonts/cairo-arabic.woff2',
  '/fonts/cairo-latin.woff2',
  '/fonts/alexandria-arabic.woff2',
  '/fonts/alexandria-latin.woff2',
  '/favicon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(SHELL).catch(function () {
        /* ملف ناقص مش لازم يوقف التنصيب */
        return Promise.all(SHELL.map(function (u) {
          return cache.add(u).catch(function () { });
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        /* الكاش القديم بيتشال بعد دورة إصدار كاملة، مش وفي إيد عميل
           لسه شغال عليه — عشان مايتكسرش تاب مفتوح */
        if (k === VERSION || k === PREVIOUS) return;
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

var OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>مدار</title><body style="margin:0;padding:28px;' +
  'font:16px/1.8 system-ui,-apple-system,\'Segoe UI\',sans-serif;color:#1d1b16;background:#f4f1ea">' +
  '<h1 style="font-size:1.15rem;margin:0 0 10px">مدار مش قادر يفتح دلوقتي</h1>' +
  '<p style="margin:0 0 14px">النت واقع والنسخة المحفوظة على الجهاز مش موجودة. ' +
  'البيانات اللي سجلتها قبل كده محفوظة على الجهاز ومش هتتأثر.</p>' +
  '<p style="margin:0"><a href="/center/" style="color:#5b4bd6">جرّب تاني</a></p></body></html>';

function offlinePage() {
  return new Response(OFFLINE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

/* الشبكة الأول، وبعدين الهيكل المحفوظ، وبعدين صفحة الأوفلاين —
   عمرو ما بيرجع رد فاضي */
function anyShell() {
  return caches.match('/center/index.html').then(function (hit) {
    return hit || caches.match('/center/');
  }).then(function (hit) {
    return hit || offlinePage();
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put('/center/index.html', copy); }).catch(function () { });
        }
        return res;
      }).catch(function () { return anyShell(); })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); }).catch(function () { });
        }
        return res;
      });
    })
  );
});
