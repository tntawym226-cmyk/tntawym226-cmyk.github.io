importScripts("./notify-core.js");
/* TANTAWE prayer times — offline worker for /mahrab/ only.
   Bump CACHE_VERSION when the page or its assets change. */
var CACHE_VERSION = "mahrab-v20";
var ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./mahrab.webmanifest",
  "./cairo-arabic.woff2",
  "./cairo-latin.woff2",
  "./amiri-arabic-400.woff2",
  "./amiri-arabic-700.woff2",
  "./alexandria-latin.woff2",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./quran-font.ttf",
  "./quran.json",
  "./cover.jpg",
  "./adhkar.json",
  "./adhkar-notes.json",
  "./names.json",
  "./notify-core.js",
  "./stories-index.json",
  "./stories-1.json",
  "./stories-2.json"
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
        if (k !== CACHE_VERSION && (k.indexOf("prayer-") === 0 || k.indexOf("mahrab-") === 0)) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/mahrab/") !== 0) return;
  /* a deep link or a reload with no network still opens the app itself */
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(function () {
        return caches.match("./index.html").then(function (hit) {
          return hit || caches.match("./");
        });
      })
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});

/* ================= الإشعارات ================= */
var IDB_NAME = "mahrab-notif", IDB_STORE = "state";
function idb() {
  return new Promise(function (res, rej) {
    var r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = function () { r.result.createObjectStore(IDB_STORE); };
    r.onsuccess = function () { res(r.result); };
    r.onerror = function () { rej(r.error); };
  });
}
function idbGet(k) {
  return idb().then(function (db) {
    return new Promise(function (res) {
      var q = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(k);
      q.onsuccess = function () { res(q.result); };
      q.onerror = function () { res(null); };
    });
  }).catch(function () { return null; });
}
function idbSet(k, v) {
  return idb().then(function (db) {
    return new Promise(function (res) {
      var q = db.transaction(IDB_STORE, "readwrite").objectStore(IDB_STORE).put(v, k);
      q.onsuccess = function () { res(true); };
      q.onerror = function () { res(false); };
    });
  }).catch(function () { return false; });
}
function show(title, body, url, tag) {
  return self.registration.showNotification(title, {
    body: body, icon: "./icon-192.png", badge: "./icon-192.png",
    tag: tag, renotify: false, data: { url: url || "./#adhkar" }
  });
}
self.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.type === "notify" && d.title) {
    e.waitUntil(show(d.title, d.body || "", d.url, d.tag || "adhkar"));
  }
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "./#adhkar";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if (cs[i].url.indexOf("/mahrab/") > -1) {
        cs[i].focus();
        if (cs[i].navigate) return cs[i].navigate(url);
        return;
      }
    }
    return self.clients.openWindow(url);
  }));
});
/* متابعة في الخلفية — بتشتغل على كروم/أندرويد لما التطبيق متثبت، وبتكون على فترات */
self.addEventListener("periodicsync", function (e) {
  if (e.tag !== "adhkar-check") return;
  e.waitUntil(checkDue());
});
self.addEventListener("sync", function (e) { if (e.tag === "adhkar-check") e.waitUntil(checkDue()); });
async function checkDue() {
  try {
    var st = await idbGet("sched");
    if (!st || !st.on) return;
    var shown = (await idbGet("shown")) || {};
    var now = Date.now(), WIN = 90 * 60 * 1000;
    var due = self.MahrabNotify.pickDue(st.slots, shown, now, WIN);
    if (!due) return;
    shown[due.at] = 1;
    await idbSet("shown", self.MahrabNotify.pruneShown(shown, now, 7 * 864e5));
    await show(self.MahrabNotify.label(due.kind), "من حصن المسلم — محراب", "./#adhkar", "adhkar-" + due.at);
  } catch (err) {}
}
