const CACHE_NAME = "blanco-block-cache-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./design.css",
  "./logic.js",
  "./manifest.json",
  "./sounds/place.wav",
  "./sounds/clear.wav",
  "./sounds/toggle.ogg",
  "./sounds/gameover.wav",
  "./sounds/bg_music.mp3",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

// Install event — cache everything
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

// Activate — remove old caches
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(k => k !== CACHE_NAME && caches.delete(k)))
    )
  );
});

// Fetch — serve from cache, fallback to network
self.addEventListener("fetch", event => {
  event.respondWith(
    caches.match(event.request).then(response =>
      response || fetch(event.request).catch(() => caches.match("./index.html"))
    )
  );
});
