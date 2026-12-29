/* ============================================================
   نبض — sw.js
   Makes the program open with the network off.

   Two rules learned the hard way:
   1. A page load goes to the network first. Only when the network
      is gone does the cached copy answer. Serving the cached shell
      ahead of the network is what made a second visit fail.
   2. Nothing is ever served from the cache unless it is a real,
      complete 200 answer. A redirect or a partial body is skipped,
      because handing one of those to the browser kills the page.
   Scope is /clinic/, so nothing else on the site is touched.
   ============================================================ */
var VERSION = 'nabd-v7';
var SHELL = [
  '/clinic/',
  '/clinic/index.html',
  '/clinic/clinic.css',
  '/clinic/core.js',
  '/clinic/ui.js',
  '/clinic/print.js',
  '/clinic/picker.js',
  '/clinic/views.js',
  '/clinic/views-admin.js',
  '/clinic/modals.js',
  '/clinic/demo.js',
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

// A response worth handing to the page: complete, 200, not a redirect.
function good(res) {
  return !!res && res.status === 200 && res.ok && res.type !== 'opaqueredirect' && !res.redirected;
}

function offlinePage() {
  var html = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>نبض</title><body style="margin:0;padding:26px;' +
    'font:16px/1.8 \'IBM Plex Sans Arabic\',system-ui,sans-serif;color:#0b2226;background:#eef3f4">' +
    '<h1 style="font-size:1.15rem;margin:0 0 10px">نبض مش قادر يفتح دلوقتي</h1>' +
    '<p style="margin:0 0 14px">النت واقع والنسخة المحفوظة على الجهاز مش موجودة. ' +
    'البيانات اللي سجلتها قبل كده محفوظة على الجهاز ومش هتتأثر.</p>' +
    '<p style="margin:0"><a href="/clinic/" style="color:#0a7d74">جرّب تاني</a></p></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// The shell the browser gets when the network is down.
function cachedShell() {
  return caches.match('/clinic/index.html').then(function (hit) {
    return good(hit) ? hit : caches.match('/clinic/');
  }).then(function (hit) {
    return good(hit) ? hit : null;
  }).catch(function () { return null; });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // A page load: the network decides, the cache is the safety net.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        if (good(res)) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put('/clinic/index.html', copy); }).catch(function () { });
        }
        return res;
      }).catch(function () {
        return cachedShell().then(function (hit) { return hit || offlinePage(); });
      })
    );
    return;
  }

  // Everything else: the cache first, then the network.
  event.respondWith(
    caches.match(req).then(function (hit) {
      if (good(hit)) return hit;
      return fetch(req).then(function (res) {
        if (good(res)) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); }).catch(function () { });
        }
        return res;
      });
    }).catch(function () {
      return new Response('', { status: 504, statusText: 'Offline' });
    })
  );
});
