const CACHE_NAME = 'medsession-tickets-v1';
const scopeUrl = self.registration.scope;
const shellUrl = (path) => new URL(path, scopeUrl).toString();
const APP_SHELL = [
  shellUrl('./'),
  shellUrl('index.html'),
  shellUrl('offline.html'),
  shellUrl('manifest.webmanifest'),
  shellUrl('icon.svg'),
  shellUrl('apple-touch-icon.svg')
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match(shellUrl('offline.html'));
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
    })
  );
});
