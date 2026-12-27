/* Crete Guide Companion — scoped to /crete-app/ */
var CACHE = "crete-app-v2";
var PRECACHE = [
  "/crete-app/",
  "/crete-app/index.html",
  "/crete-app/manifest.webmanifest",
  "/crete-app/css/app.css",
  "/crete-app/js/app.js",
  "/crete-app/data/pins.json",
  "/crete-app/data/guides.json",
  "/crete-app/vendor/leaflet/leaflet.css",
  "/crete-app/vendor/leaflet/leaflet.js",
  "/crete-app/vendor/leaflet/images/layers.png",
  "/crete-app/vendor/leaflet/images/layers-2x.png",
  "/crete-app/vendor/leaflet/images/marker-icon.png",
  "/crete-app/vendor/leaflet/images/marker-icon-2x.png",
  "/crete-app/vendor/leaflet/images/marker-shadow.png",
  "/crete-app/icons/icon.svg",
  "/crete-app/icons/icon-192.png",
  "/crete-app/icons/icon-512.png",
  "/crete-app/icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf("crete-app-") === 0 && key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/crete-app/") !== 0 && url.pathname !== "/crete-app") return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.ok && response.type === "basic") {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () {
        if (request.mode === "navigate") {
          return caches.match("/crete-app/index.html");
        }
        return caches.match("/crete-app/");
      });
    })
  );
});
