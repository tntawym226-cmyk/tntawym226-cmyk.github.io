/* ============================================================
   MADAR — sw.js
   Makes the program work with the network off. The whole app is a
   handful of small files, so every one of them is cached on install
   and served from the cache first; the network only refreshes the
   copy in the background. Scope is /center/, so nothing else on the
   site is touched.
   ============================================================ */
var VERSION = 'madar-v1';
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

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // a page load inside the program always gets the shell
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('/center/index.html').then(function (hit) {
        return hit || fetch(req).catch(function () { return caches.match('/center/index.html'); });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
