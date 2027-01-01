// HappyServe isolated grouped PWA cache; never cache API or other applications.
const CACHE='bnx-grouped-happyserve-v1';
const files=['steward-mobile.html','manifest.json','icons/icon-192.png','icons/icon-512.png'];
const entry=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(files.map(entry));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('bnx-grouped-happyserve-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const key=entry(u.pathname.slice(scope.pathname.length));if(!files.some(p=>entry(p)===key))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);try{const r=await fetch(e.request);if(!r.ok)throw Error('HTTP');await c.put(key,r.clone());return r;}catch{return await c.match(key)||new Response('Reconnect to use HappyServe.',{status:503});}})());
});
