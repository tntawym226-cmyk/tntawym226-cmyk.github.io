/* Shebin El Kom driving game v3 - offline cache */
const CACHE = 'shebin-game-202612272310-v110';
const ASSETS = [
  './', './index.html', './app.js', './cars.js', './world.js', './app.css', './three.module.min.js', './map.json',
  './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon-180.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {}); return res; }).catch(() => caches.match('./index.html')));
    return;
  }
  // Assets: cache first. Every build gets a new CACHE name and install() pre-caches the whole
  // set, so a stale file cannot survive an update - but a player on a slow connection stops
  // re-downloading 1.5 MB on every single visit, which is what network-first was doing.
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
    return res;
  })));
});
