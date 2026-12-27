/* مزرعة (MAZRAA) service worker — versioned cache so a new deploy lands.
   Bump CACHE_VERSION (and the ?v= in index.html) when you ship changes. */
var CACHE_VERSION = "mazraa-v21";
var ASSETS = [
  "./",
  "./index.html",
  "./brand.js?v=19",
  "./levels.js",
  "./yard.js?v=19",
  "./game.js?v=19",
  "./ui.js?v=19",
  "./app.js?v=19",
  "./data.js?v=19",
  "./art.js?v=19",
  "./styles.css?v=20",
  "./manifest.webmanifest",
  "./logo.svg",
  "./icon-192.png",
  "./icon-512.png",
  "../../fonts.css"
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
        if (k !== CACHE_VERSION && k.indexOf("mazraa-") === 0) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match("./index.html").then(function (hit) { return hit || caches.match("./"); });
      })
    );
    return;
  }

  // Network first, cache as the fallback: a game file that changed on the
  // server reaches the player on this visit instead of waiting for the cache
  // name to be bumped by hand, and a player with no connection still plays
  // from the copy the last visit left behind.
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () { return caches.match(req); })
  );
});
