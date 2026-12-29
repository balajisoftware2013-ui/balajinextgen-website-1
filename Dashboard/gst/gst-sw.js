// Balaji NextGen GST: the online shell is fetched from the server.
// Never cache GST client data, authentication responses, PDFs, or filings.
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// No response interception: browser networking and existing app storage remain unchanged.
