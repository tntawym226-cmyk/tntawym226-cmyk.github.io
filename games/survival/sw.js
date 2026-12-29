/* صمود (SUMUD) service worker — network first, cache as the offline fallback.
   A new deploy always lands; the cache only answers when the network is gone. */
var CACHE_VERSION = "survival-v12";
var ASSETS = [
  "./", "./index.html", "./brand.js?v=1", "./core.js?v=3", "./game.js?v=5", "./styles.css?v=07e62583",
  "./manifest.webmanifest", "./logo.svg", "./icon-192.png", "./icon-512.png",
  "/fonts.css", "/games/share.css?v=3",
  "/fonts/cairo-arabic.woff2?v=3358a198", "/fonts/plex-arabic-400.woff2?v=05118a2e",
  "/fonts/plex-arabic-600.woff2?v=2d124472", "/fonts/plex-arabic-700.woff2?v=fabdb56a",
  "/fonts/plex-latin-400.woff2?v=8cc8214f", "/fonts/plex-latin-600.woff2?v=aae8efc5",
  "/fonts/plex-latin-700.woff2?v=075f3e44", "/fonts/cairo-latin.woff2?v=9046ca93"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE_VERSION).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: "reload" })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k !== CACHE_VERSION && k.indexOf("survival-") === 0) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        return caches.match("./index.html");
      });
    })
  );
});
