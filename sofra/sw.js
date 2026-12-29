/* سُفرة — offline app cache, adapted from the Hakayat service worker. */
var CACHE = "sofra-v1";
var ASSETS = ["./cover.jpg",

  "./",
  "./index.html",
  "./manifest.json",
  "./assets/app.js",
  "./assets/data-extra.js",
  "./assets/data.js",
  "./assets/fonts/cairo-arabic.woff2",
  "./assets/fonts/cairo-latin.woff2",
  "./assets/styles.css",
  "./images/atayef-gabna.webp",
  "./images/balah-elsham.webp",
  "./images/bamia.webp",
  "./images/basbousa.webp",
  "./images/baskoteet-goz-hend.webp",
  "./images/baskoteet-nashader.webp",
  "./images/bechamel.webp",
  "./images/beid-basturma.webp",
  "./images/betty-fours.webp",
  "./images/cookies-chocolate.webp",
  "./images/cordon-bleu.webp",
  "./images/cover.webp",
  "./images/egga-khodar.webp",
  "./images/eish-elsaraya.webp",
  "./images/farakh-mashwi.webp",
  "./images/fatir-belahma.webp",
  "./images/fatir-belasl.webp",
  "./images/fatir-mesheltet.webp",
  "./images/fattah.webp",
  "./images/felfel-mahshi.webp",
  "./images/ful.webp",
  "./images/gambari-tom.webp",
  "./images/ghorayeba.webp",
  "./images/halawet-elgebn.webp",
  "./images/hamam-mahshi.webp",
  "./images/hawawshi.webp",
  "./images/icon-192.png?v=be6da3c6",
  "./images/icon-512.png",
  "./images/icon-96.png?v=6655372b",
  "./images/kabab-halla.webp",
  "./images/kahk-el-eid.webp",
  "./images/kebda.webp",
  "./images/kofta-mashwiya.webp",
  "./images/konafa.webp",
  "./images/kosa-mahshiya.webp",
  "./images/koshari.webp",
  "./images/kromb-mahshi.webp",
  "./images/lokmet-elkady.webp",
  "./images/macarona-belaban.webp",
  "./images/macarona-belahma.webp",
  "./images/macarona-negresco.webp",
  "./images/mahalabeya.webp",
  "./images/mahshi.webp",
  "./images/mesaaa.webp",
  "./images/meshbek.webp",
  "./images/molokhia.webp",
  "./images/mombar.webp",
  "./images/omali.webp",
  "./images/panee.webp",
  "./images/pizza.webp",
  "./images/roqaq.webp",
  "./images/roz-bel-laban.webp",
  "./images/roz-moammar.webp",
  "./images/saneyet-batates-farakh.webp",
  "./images/sawabe3-zeinab.webp",
  "./images/sayadiya.webp",
  "./images/shakshuka.webp",
  "./images/shish-tawook.webp",
  "./images/shorbet-ads.webp",
  "./images/shorbet-lesan-asfour.webp",
  "./images/sogok-iskandarani.webp",
  "./images/taameya.webp",
  "./images/tagen-kofta-batates.webp",
  "./images/tagen-samak.webp"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ASSETS);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k !== CACHE && k.indexOf("sofra-") === 0) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  var scope = new URL(self.registration.scope);
  if (url.origin !== self.location.origin || url.pathname.indexOf(scope.pathname) !== 0) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        if (req.mode === "navigate") {
          return caches.open(CACHE).then(function (cache) {
            return cache.match("./index.html").then(function (hit) { return hit || Response.error(); });
          });
        }
        return Response.error();
      });
    });
  }));
});
