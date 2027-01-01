'use strict';
// Intentionally no Cache Storage, offline database, or caching of photos/API.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||event.request.mode!=='navigate'||url.origin!==self.location.origin||!['/','/index.html'].includes(url.pathname))return;
  event.respondWith(fetch(event.request).catch(()=>new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>StockNextviq offline</title><body style="font:16px system-ui;max-width:34rem;margin:3rem auto;padding:1rem"><h1 style="color:#781c46">StockNextviq</h1><p>Connection unavailable. Reconnect to the internet or the secure StockNextviq server, then reload. Stock records and personal documents are not cached on this device.</p><a href="/">Try again</a></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
