const scope=self.registration.scope;
const prefix='japan-trip:'+scope+':';
const version=prefix+'v5';
const files=['index.html','manifest.webmanifest','japan-torii-180.png','japan-torii-192.png','japan-torii-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(files.map(file=>new Request(new URL(file,scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 if(req.url.startsWith(scope)){
 event.respondWith((async()=>{const cache=await caches.open(version);return await cache.match(req.mode==='navigate'?new URL('index.html',scope):req)||fetch(req)})());
 }else if(req.destination==='image'&&['upload.wikimedia.org','tokyolocalguide.com'].includes(new URL(req.url).hostname)){
 event.respondWith((async()=>{const cache=await caches.open(version);const hit=await cache.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok||res.type==='opaque')await cache.put(req,res.clone());return res})());
 }
});
