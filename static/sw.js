const CACHE_NAME = "startdev-app-v28";
const STATIC_ASSETS = [
  "/static/styles.css",
  "/static/style.css",
  "/static/study-tools.css",
  "/static/launch-screen.css",
  "/static/launch-screen.js",
  "/static/community.css",
  "/static/app.js",
  "/static/study-tools.js",
  "/static/learning-state.js",
  "/static/community.js",
  "/static/pwa.js",
  "/static/icons/logo.png",
  "/static/icons/icon-192.png",
  "/static/icons/icon-512.png",
  "/static/icons/icon-512-maskable.png",
  "/static/icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Arquivos estáticos: cache-first com atualização em segundo plano
  if (url.pathname.startsWith("/static/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        }).catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // Páginas HTML e rotas de sessão: network-first
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});







