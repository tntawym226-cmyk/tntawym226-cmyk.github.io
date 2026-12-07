/* EGYPTIAN LEAGUE · الدوري المصري · offline cache.
   Network-first inside the game folder so a new build lands on the next load;
   the cache is the fallback when the phone is offline. */
var CACHE = 'eldawry-v42';
var ASSETS = [
  './', './index.html', './game.css', './data.js', './audio.js',
  './engine.js', './render.js', './coach.js', './ui.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './favicon.svg', './league-crest.svg',
  './audio/block-1a.mp3', './audio/commentary.json', './audio/corner-1a.mp3', './audio/foul-1a.mp3', './audio/goal-1a.mp3', './audio/goal-2a.mp3', './audio/goal-3a.mp3', './audio/half-1a.mp3', './audio/kickoff-1a.mp3', './audio/kickoff-2a.mp3', './audio/pen-1a.mp3', './audio/save-1a.mp3', './audio/save-2a.mp3'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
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
