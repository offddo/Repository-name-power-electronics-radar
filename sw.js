const CACHE_NAME="power-radar-shell-v10";
const SHELL=["./","./index.html","./assets/project-radar.css","./assets/radar-polish.css","./scripts/project-radar.js","./pwa.js","./manifest.webmanifest","./icons/icon.svg"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
const req=event.request;if(req.method!=="GET"||new URL(req.url).origin!==location.origin)return;
const url=new URL(req.url);
const isRadarData=url.pathname.endsWith("/data.json")||url.pathname.endsWith("/latest.json");
if(isRadarData){
const canonical=new Request(url.origin+url.pathname);
event.respondWith(fetch(req).then(res=>{if(res.ok){caches.open(CACHE_NAME).then(c=>c.put(canonical,res.clone()));}return res;}).catch(()=>caches.match(canonical)));
return;
}
event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{if(res.ok&&res.type==="basic"){caches.open(CACHE_NAME).then(c=>c.put(req,res.clone()));}return res;})));
});
