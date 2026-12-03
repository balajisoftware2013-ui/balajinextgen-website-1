/* WhatsApp CRM service worker: makes the inbox installable and opens the inbox when a new-message alert is tapped.
   No caching of pages or API answers, so the inbox always shows live data. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { /* network only */ });
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if (/whatsapp-inbox\.html/.test(list[i].url)) return list[i].focus(); }
    return self.clients.openWindow('./whatsapp-inbox.html');
  }));
});
