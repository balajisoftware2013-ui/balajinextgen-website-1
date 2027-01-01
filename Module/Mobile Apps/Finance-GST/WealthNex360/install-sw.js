'use strict';
/* Private records, login sessions and the underlying app are never cached by this launcher. */
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
 const url=new URL(e.request.url);
 if(e.request.mode==='navigate' && url.origin===self.location.origin && url.pathname===new URL('install.html',self.registration.scope).pathname){
  e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Connection required</title><main style="font:16px system-ui;padding:24px"><h1>Connection required</h1><p>Reconnect and reopen your app launcher. No account data is stored offline.</p></main>',{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})));
 }
});
