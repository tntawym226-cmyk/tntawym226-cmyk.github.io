/* كشك (KOSHK) service worker — versioned cache so a new deploy lands.
   Bump CACHE_VERSION (and the ?v= in index.html) when you ship changes. */
var CACHE_VERSION = "koshk-v17";
var ASSETS = [
  "./", "./index.html", "./styles.css", "./brand.js", "./data.js", "./sim.js", "./street.js", "./app.js",
  "./logo.svg", "./manifest.webmanifest", "../../fonts.css"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE_VERSION).then(function (c) {
    return Promise.all(ASSETS.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === CACHE_VERSION ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // Network first, cache as the fallback (see the other games' workers).
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res && res.status === 200 && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); })
  );
});
