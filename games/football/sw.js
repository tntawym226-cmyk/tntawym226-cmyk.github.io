/* EGYPTIAN LEAGUE · الدوري المصري · offline cache.
   Network-first inside the game folder so a new build lands on the next load;
   the cache is the fallback when the phone is offline. */
var CACHE = 'eldawry-v73';
var CORE = [
  './', './index.html', './game.css', './data.js', './audio.js', './engine.js', './render.js', './coach.js', './market.js', './ui.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './favicon.svg', './league-crest.svg'
];
/* The 233 voice clips add up to 7.0 MB. Precaching all of them at install kept the phone
   busy downloading for minutes right after the first visit - which is exactly when a player
   is in a match. Only the sounds of the first seconds of a match are precached (573 KB);
   every other clip is fetched the first time it is played and kept by the fetch handler
   below, so a second play of the same line still comes from the cache. */
var ESSENTIAL = [
  './audio/whistle-1a.mp3', './audio/kickoff-1a.mp3', './audio/kickoff-2a.mp3', './audio/pass-1a.mp3', './audio/pass-2a.mp3', './audio/tackle-1a.mp3', './audio/tackle-2a.mp3', './audio/block-1a.mp3', './audio/throw-1a.mp3', './audio/goal-1a.mp3', './audio/save-1a.mp3', './audio/crowd-ambience.mp3', './audio/crowd-roar.mp3'
];
var ASSETS = CORE.concat(ESSENTIAL);

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

/* the ?debug=1 readout asks how much the offline cache actually holds */
self.addEventListener('message', function (e) {
  if (e.data !== 'precache') return;
  var src = e.source, port = e.ports && e.ports[0];
  caches.open(CACHE).then(function (c) { return c.keys(); }).then(function (keys) {
    return Promise.all(keys.map(function (k) {
      return c.match(k).then(function (r) {
        if (!r) return 0;
        return r.clone().arrayBuffer().then(function (b) { return b.byteLength; }).catch(function () { return 0; });
      });
    }));
  }).then(function (sizes) {
    var msg = { precacheBytes: sizes.reduce(function (a, b) { return a + b; }, 0), precacheCount: sizes.length };
    if (src) src.postMessage(msg);
    if (port) port.postMessage(msg);
    /* also answer every open client: on a first visit the page may not be controlled yet,
       and then e.source is the only channel that exists */
    self.clients.matchAll({ includeUncontrolled: true }).then(function (cs) {
      cs.forEach(function (c) { try { c.postMessage(msg); } catch (err) {} });
    }).catch(function () {});
  });
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/games/football/') !== 0) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200 && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match('./index.html'); });
    })
  );
});
