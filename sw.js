"use strict";
const CACHE="kanan-v31-sandbox-cache-6";
const ASSETS=["./index.html","./style.css","./calculator.js","./app.js","./manifest.json","./privacy.html","./icon-192.png","./icon-512.png","./cover-v31.png","./project-backup.js"];
const urls=ASSETS.map(path=>new URL(path,self.registration.scope).href);
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);await cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})));await self.skipWaiting()
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith("kanan-v31-sandbox-cache-")&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()
})()));
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url),scope=new URL(self.registration.scope);
 if(req.method!=="GET"||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 // Serve a consistent version of the app shell; unlisted paths use the network.
 if(req.mode==="navigate"){
  const target=url.pathname===scope.pathname?new URL("index.html",scope).href:url.origin+url.pathname;
  if(!urls.includes(target))return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(target)||fetch(req)})());return
 }
 const target=url.origin+url.pathname;
 if(urls.includes(target)){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(target)||fetch(req)})())}
});
