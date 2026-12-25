// Lets the app open without a signal.
// It tries the internet first, so updates show up, and uses the saved copy
// if there is no answer within 3 seconds.
const cacheName = "grocery-list-v2";
const files = ["./", "index.html", "grocery-list.html", "manifest.webmanifest",
  "buddy-180.png", "buddy-192.png", "buddy-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(cacheName).then(function (cache) { return cache.addAll(files); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  // Remove copies saved by older versions
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) {
      return name.startsWith("grocery-list-") && name !== cacheName;
    }).map(function (name) { return caches.delete(name); }));
  }).then(function () { return self.clients.claim(); }));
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
