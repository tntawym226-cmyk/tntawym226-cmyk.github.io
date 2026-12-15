/* ============================================================
   MADAR — sw.js
   Makes the program work with the network off. The whole app is a
   handful of small files, so every one of them is cached on install
   and served from the cache first; the network only refreshes the
   copy in the background. Scope is /center/, so nothing else on the
   site is touched.
   ============================================================ */
var VERSION = 'madar-v10';
var SHELL = [
  '/center/',
  '/center/index.html',
  '/center/center.css',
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

// The last resort: a plain page in the owner's language instead of the
// browser's error page, so a bad line never looks like a broken program.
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

// The shell, then any cached page of the program, then the plain message.
// Never nothing: an empty answer is what the browser turns into an error page.
function anyShell() {
  return caches.match('/center/index.html').then(function (hit) {
    return hit || caches.match('/center/');
  }).then(function (hit) {
    return hit || caches.match('/');
  }).then(function (hit) {
    return hit || offlinePage();
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // a page load inside the program gets the shell; if the cache has no shell,
  // the network gets the chance to answer before anything else does
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('/center/index.html').then(function (hit) {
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
