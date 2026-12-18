/* Service ONE app shell cache. Never touches the live data server (script.google.com). */
var V = 'service-one-v4', SHELL = ['./service-one.html', './service-one.webmanifest', './bnx-icon-192.png', './bnx-icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n !== V; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;           /* data calls and other sites go straight to the network */
  if (r.mode === 'navigate') {                                              /* pages: newest first, saved copy when offline */
    e.respondWith(fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match('./service-one.html'); }); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (m) { var n = fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return m; }); return m || n; }));
});
