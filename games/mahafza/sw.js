/* محافظة (MAHAFZA) service worker — versioned cache so a new deploy lands.
   Bump CACHE_VERSION (and the ?v= in index.html) when you ship changes. */
var CACHE_VERSION = "mahafza-v5";
var ASSETS = [
  "./", "./index.html", "./brand.js", "./data.js", "./sim.js", "./missions.js", "./weekly.js",
  "./game.js", "./styles.css", "./manifest.webmanifest", "./logo.svg",
  "./icon-192.png", "./icon-512.png", "../../fonts.css"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE_VERSION).then(function (c) {
      return Promise.all(ASSETS.map(function (u) {
        return c.add(new Request(u, { cache: "reload" })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE_VERSION && k.indexOf("mahafza-") === 0) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (r) {
        var copy = r.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        return r;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }
  // Network first, cache as the fallback: a file that changed on the server
  // reaches the player on this visit instead of waiting for a cache name to be
  // bumped by hand; a player with no connection still plays from the cache.
  e.respondWith(
    fetch(req).then(function (r) {
      if (r && r.status === 200 && r.type === "basic") {
        var copy = r.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
      }
      return r;
    }).catch(function () { return caches.match(req); })
  );
});
