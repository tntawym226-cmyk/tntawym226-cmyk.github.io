/* TANTAWE — service worker for the site itself.
 *
 * It caches nothing on purpose: every request goes to the network exactly as it
 * would with no worker at all, so no page can ever come back stale. Its only
 * job is to make the site installable, which is what gives it a real app icon
 * on a phone. That icon opens the site's own start page (start_url "./" in
 * site.webmanifest), instead of a shortcut to whatever page happened to be open
 * when it was added.
 *
 * Games are not affected: a worker only answers requests inside its own scope,
 * and /shebin-game/, /games/football/ and /games/candy/ register their own
 * workers, which take precedence there.
 */
self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request));
});
