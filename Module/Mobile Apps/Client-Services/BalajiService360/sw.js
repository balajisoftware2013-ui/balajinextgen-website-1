// Balaji Service360 — service worker
// Minimal offline app-shell cache so Chrome/Edge treat this as installable
// on desktop and mobile. Data calls (fetch to your GAS Web App URL) always
// go to the network — only the app shell itself is cached.

const CACHE_NAME = 'bnx-grouped-service360-v1';
const APP_SHELL = [
  './balajiservice360.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("bnx-grouped-service360-") && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Never cache API calls — always hit the network for live data
  if (!APP_SHELL.some(path => new URL(path, self.location.href).pathname === url.pathname)) return;
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone));
        return res;
      }).catch(() => cached);
    })
  );
});
