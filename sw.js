// Lets the app open without a signal.
// It tries the internet first, so updates show up, and uses the saved copy
// if there is no answer within 3 seconds.
const cacheName = "grocery-list-v1";
const files = ["./", "index.html", "grocery-list.html", "manifest.webmanifest",
  "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(cacheName).then(function (cache) { return cache.addAll(files); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;

  const online = fetch(request).then(async function (response) {
    if (response.ok) {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
    }
    return response;
  });
  event.waitUntil(online.catch(function () {}));

  event.respondWith((async function () {
    const saved = await caches.match(request, { ignoreSearch: true });
    if (!saved) return online;
    const slow = new Promise(function (resolve) { setTimeout(resolve, 3000, saved); });
    return Promise.race([online.catch(function () { return saved; }), slow]);
  })());
});
