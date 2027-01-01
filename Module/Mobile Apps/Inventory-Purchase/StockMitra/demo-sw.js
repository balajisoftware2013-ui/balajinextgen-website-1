'use strict';
// Demo preview only, no actual account login or client records.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname!==new URL('stockmitra-demo.html',self.registration.scope).pathname)return;
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>StockMitra Demo</title><h1>StockMitra Demo</h1><p>Reconnect to the internet and reopen the demo guide.</p><a href="stockmitra-demo.html">Try again</a>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
