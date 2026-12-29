/* عدّاء (RUNNER) — كاش بإصدار، عشان أي تحديث يوصل. غيّر CACHE_VERSION مع أي نشر. */
var CACHE_VERSION = "runner-v16";
var ASSETS = [
  "./", "./index.html",
  "./brand.js?v=2", "./sim.js?v=1", "./levels.js?v=42a", "./game.js?v=42a", "./styles.css?v=runner16",
  "./manifest.webmanifest", "./logo.svg", "./icon-192.png", "./icon-512.png", "../../fonts.css",
  "../share.css?v=3", "../share.js?v=13",
  "/account-config.js?v=c783a273", "/account.js?v=885d9eef", "/assets/updater.js",
  "/fonts/plex-arabic-400.woff2?v=05118a2e", "/fonts/plex-latin-400.woff2?v=8cc8214f",
  "/fonts/plex-arabic-600.woff2?v=2d124472", "/fonts/plex-latin-600.woff2?v=aae8efc5",
  "/fonts/plex-arabic-700.woff2?v=fabdb56a", "/fonts/plex-latin-700.woff2?v=075f3e44",
  "/fonts/cairo-arabic.woff2?v=3358a198", "/fonts/cairo-latin.woff2?v=9046ca93"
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
      if (k !== CACHE_VERSION && k.indexOf("runner-") === 0) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match("./index.html").then(function (hit) { return hit || caches.match("./"); });
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () { return hit; });
  }));
});
