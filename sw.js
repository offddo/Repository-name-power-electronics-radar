const CACHE_NAME="power-radar-shell-v1";
const BASE="./";
const SHELL=["./","./index.html","./assets/project-radar.css","./scripts/project-radar.js","./pwa.js","./manifest.webmanifest","./icons/icon.svg"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
const req=event.request;if(req.method!=="GET"||new URL(req.url).origin!==location.origin)return;
const url=new URL(req.url);
if(url.pathname.endsWith("/data.json")||url.pathname.endsWith("/latest.json")){
event.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy));}return res;}).catch(()=>caches.match(req).then(r=>r||caches.match(url.pathname.endsWith("/data.json")?"./data.json":"./data/projects/latest.json"))));return;
}
event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{if(res.ok&&res.type==="basic"){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy));}return res;})));
});
