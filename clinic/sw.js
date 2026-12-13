/* ============================================================
   نبض — sw.js
   Makes the program open with the network off. The whole app is a
   handful of small files, so every one of them is cached on install
   and served from the cache first; the network only refreshes the
   copy in the background. Scope is /clinic/, so nothing else on the
   site is touched.
   ============================================================ */
var VERSION = 'nabd-v1';
var SHELL = [
  '/clinic/',
  '/clinic/index.html',
  '/clinic/clinic.css',
  '/clinic/core.js',
  '/clinic/ui.js',
  '/clinic/print.js',
  '/clinic/views.js',
  '/clinic/views-admin.js',
  '/clinic/modals.js',
  '/clinic/app.js',
  '/fonts.css',
  '/fonts/plex-arabic-400.woff2',
  '/fonts/plex-latin-400.woff2',
  '/fonts/plex-arabic-600.woff2',
  '/fonts/plex-latin-600.woff2',
  '/fonts/plex-arabic-700.woff2',
  '/fonts/plex-latin-700.woff2',
  '/favicon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(SHELL).catch(function () {
        // one missing file must not stop the install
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
        if (k !== VERSION) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

var OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>نبض</title><body style="margin:0;padding:26px;' +
  'font:16px/1.8 \'IBM Plex Sans Arabic\',system-ui,sans-serif;color:#0b2226;background:#eef3f4">' +
  '<h1 style="font-size:1.15rem;margin:0 0 10px">نبض مش قادر يفتح دلوقتي</h1>' +
  '<p style="margin:0 0 14px">النت واقع والنسخة المحفوظة على الجهاز مش موجودة. ' +
  'البيانات اللي سجلتها قبل كده محفوظة على الجهاز ومش هتتأثر.</p>' +
  '<p style="margin:0"><a href="/clinic/" style="color:#0a7d74">جرّب تاني</a></p></body></html>';

function offlinePage() {
  return new Response(OFFLINE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function anyShell() {
  return caches.match('/clinic/index.html').then(function (hit) {
    return hit || caches.match('/clinic/');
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
      caches.match('/clinic/index.html').then(function (hit) {
        return hit || fetch(req);
      }).catch(function () {
        return anyShell();
      }).then(function (res) {
        return res || anyShell();
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
