/* BNX855: browser-native image loading; no service-worker interception of API or images. */
const CACHE='bnx-dashboard-v855';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys()) if(k.startsWith('bnx-dashboard-')&&k!==CACHE) await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();});
/* Deliberately no fetch handler: normal HTTP caching, no stale billing pages or shared response bodies. */
