self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => new Response('<h2>No internet. Please connect and reopen.</h2>', {headers: {'Content-Type': 'text/html'}})));
});
