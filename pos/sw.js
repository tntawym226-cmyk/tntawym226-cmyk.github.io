/* TANTAWE POS — offline shell.
   The cashier has to open and sell with no internet at all, so this worker
   keeps its own copy of every file the screen needs. It answers from the
   cache first and quietly refreshes the copy in the background, so a new
   deploy lands on the next open instead of a stale one sticking forever.
   Scope is /pos/ only; the rest of the site is untouched. */
const CACHE = 'tantawe-pos-v1';
const ASSETS = [
  './', './index.html', './pos.css', './manifest.webmanifest',
  './pos.js', './util.js', './print.js', './views-sale.js', './views-rest.js', './acts.js', './app.js',
  '/fonts.css',
  '/fonts/cairo-arabic.woff2', '/fonts/cairo-latin.woff2',
  '/fonts/alexandria-arabic.woff2', '/fonts/alexandria-latin.woff2',
  '/favicon.svg', '/icon-192.png', '/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async (u) => {
      try { await c.add(new Request(u, { cache: 'reload' })); } catch (err) { /* one miss must not stop the install */ }
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('tantawe-pos-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) {
      // refresh in the background, answer from the copy straight away
      e.waitUntil((async () => {
        try {
          const fresh = await fetch(req, { cache: 'reload' });
          if (fresh && fresh.ok) await cache.put(req, fresh.clone());
        } catch (err) { /* offline: the copy stands */ }
      })());
      return hit;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok && (req.mode === 'navigate' || url.pathname.startsWith('/pos/') || url.pathname.startsWith('/fonts'))) {
        cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (err) {
      if (req.mode === 'navigate') {
        const shell = await cache.match('./index.html', { ignoreSearch: true });
        if (shell) return shell;
      }
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
