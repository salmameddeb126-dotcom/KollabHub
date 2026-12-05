const CACHE = "kollabhub-v11";

const PRECACHE = [
  "./",
  "./index.html",
  "./confidentialite.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/app.js",
  "./js/store.js",
  "./js/i18n.js",
  "./js/ui.js",
  "./js/nav.js",
  "./js/data.js",
  "./js/sheets.js",
  "./js/screens/auth.js",
  "./js/screens/feed.js",
  "./js/screens/reels.js",
  "./js/screens/explore.js",
  "./js/screens/profile.js",
  "./js/screens/offers.js",
  "./js/screens/calendar.js",
  "./js/screens/messages.js",
  "./js/screens/payments.js",
  "./js/screens/dashboard.js",
  "./js/screens/admin.js",
  "./js/screens/misc.js",
  "./assets/p1.png",
  "./assets/p2.png",
  "./assets/p3.png",
  "./assets/p4.png",
  "./assets/p5.png",
  "./assets/p6.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
