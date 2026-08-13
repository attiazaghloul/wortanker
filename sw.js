const CACHE = "wortanker-v2";
const SHELL = [
  "./",
  "./index.html",
  "./css/app.css",
  "./js/app.js",
  "./js/fsrs.js",
  "./js/store.js",
  "./js/speech.js",
  "./js/data.js",
  "./js/learn.js",
  "./manifest.json",
  "./assets/icons/icon.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const isShell = /\.(?:html|js|css)$/.test(url.pathname) || url.pathname.endsWith("/");
  event.respondWith(
    (async () => {
      if (isShell) {
        try {
          const fresh = await fetch(request);
          if (fresh.ok && url.origin === location.origin) {
            const cache = await caches.open(CACHE);
            cache.put(request, fresh.clone());
          }
          return fresh;
        } catch {
          return caches.match(request);
        }
      }
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && url.origin === location.origin) {
        const cache = await caches.open(CACHE);
        cache.put(request, response.clone());
      }
      return response;
    })()
  );
});
