/* Crete Guide Companion — scoped to /crete-app/ */
var CACHE = "crete-app-v6";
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
  "/crete-app/icons/apple-touch-icon.png",
  "/crete-app/photos/crete-agios-nikolaos-windmill.jpg",
  "/crete-app/photos/crete-beach-loungers.jpg",
  "/crete-app/photos/crete-clear-water-rocks.jpg",
  "/crete-app/photos/crete-coast-from-above.jpg",
  "/crete-app/photos/crete-coast-road-overlook.jpg",
  "/crete-app/photos/crete-coastal-town-view.jpg",
  "/crete-app/photos/crete-dourakis-winery-courtyard.jpg",
  "/crete-app/photos/crete-elounda-mirabello-bay.jpg",
  "/crete-app/photos/crete-green-hills.jpg",
  "/crete-app/photos/crete-grilled-fish-and-chips.jpg",
  "/crete-app/photos/crete-grilled-fish-plate.jpg",
  "/crete-app/photos/crete-harbour-aerial.jpg",
  "/crete-app/photos/crete-heraklion-harbour.jpg",
  "/crete-app/photos/crete-hills-to-the-sea.jpg",
  "/crete-app/photos/crete-knossos-ruins.jpg",
  "/crete-app/photos/crete-lake-voulismeni.jpg",
  "/crete-app/photos/crete-lone-tree-coast.jpg",
  "/crete-app/photos/crete-old-stone-street.jpg",
  "/crete-app/photos/crete-olive-groves-hills.jpg",
  "/crete-app/photos/crete-pebble-cove.jpg",
  "/crete-app/photos/crete-rethymno-fortezza.jpg",
  "/crete-app/photos/crete-rocky-shore.jpg",
  "/crete-app/photos/crete-spinalonga-bay.jpg",
  "/crete-app/photos/crete-spinalonga-from-the-water.jpg",
  "/crete-app/photos/crete-spinalonga-walls.jpg",
  "/crete-app/photos/crete-stone-arch-passage.jpg",
  "/crete-app/photos/crete-stone-archway.jpg",
  "/crete-app/photos/crete-stone-vaulted-room.jpg",
  "/crete-app/photos/crete-taverna-skillet.jpg",
  "/crete-app/photos/crete-village-bell-tower.jpg",
  "/crete-app/photos/crete-village-square-anchors.jpg",
  "/crete-app/photos/crete-window-to-the-sea.jpg"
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
