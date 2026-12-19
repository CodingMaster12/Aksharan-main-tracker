const CACHE_NAME = "jarvis-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Network-first strategy for now; offline support comes in Phase 4
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
