/* BNX838 HappyServe: scoped, network-first shell; no transaction caching. */
const CACHE = 'bnx-happyserve-shell-v8491';
const ROOT = new URL(self.registration.scope);
const PAGE = new URL('steward-mobile.html', ROOT).href;
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil((async()=>{
 for(const k of await caches.keys()) if(k.startsWith('bnx-happyserve-shell-') && k!==CACHE) await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==ROOT.origin||r.mode!=='navigate'||u.pathname!==new URL(PAGE).pathname)return;
 e.respondWith(fetch(r,{cache:'no-store'}).catch(()=>new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>HappyServe offline</title><h2>Connection unavailable</h2><p>Reconnect before opening orders or billing.</p><button onclick="location.reload()">Retry</button>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}})));
});
