const scope=self.registration.scope;
const prefix='japan-trip:'+scope+':';
const version=prefix+'v27';
const tilesCache=prefix+'tiles';
const files=['our-song.bin','index.html','manifest.webmanifest','japan-torii-180.png','japan-torii-192.png','japan-torii-512.png'];
const imageHosts=['upload.wikimedia.org','tokyolocalguide.com'];
const MAX_TILES=800;

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(files.map(file=>new Request(new URL(file,scope),{cache:'reload'})));
 await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version&&k!==tilesCache).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));

async function trim(cache){const keys=await cache.keys();for(let i=0;i<keys.length-MAX_TILES;i++)await cache.delete(keys[i])}

self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url);
 // Page: network first so updates show up, cache when offline
 if(req.mode==='navigate'&&req.url.startsWith(scope)){
  event.respondWith((async()=>{const cache=await caches.open(version);const page=new URL('index.html',scope);
   try{const res=await fetch(req.url,{cache:'no-cache',credentials:'same-origin'});if(res.ok)await cache.put(page,res.clone());return res}
   catch{return await cache.match(page)||Response.error()}})());
  return;
 }
 if(req.url.startsWith(scope)){
  event.respondWith((async()=>{const cache=await caches.open(version);return await cache.match(req)||fetch(req)})());
  return;
 }
 // Map tiles: cache as you browse so viewed areas work offline
 if(url.hostname==='tile.openstreetmap.org'){
  event.respondWith((async()=>{const cache=await caches.open(tilesCache);const hit=await cache.match(req);
   const net=fetch(req).then(async res=>{if(res.ok||res.type==='opaque'){await cache.put(req,res.clone());trim(cache)}return res}).catch(()=>hit);
   return hit||net})());
  return;
 }
 if(req.destination==='image'&&imageHosts.includes(url.hostname)){
  event.respondWith((async()=>{const cache=await caches.open(version);const hit=await cache.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok||res.type==='opaque')await cache.put(req,res.clone());return res})());
 }
});
