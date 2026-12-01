const CACHE_NAME="power-radar-shell-v16";
const SHELL=["./","./index.html","./assets/radar-polish.css?v=20261201-summarytop1","./assets/academic-radar.css?v=20261201-academic1","./scripts/academic-radar.js?v=20261201-academic1","./scripts/project-radar.js?v=20261201-layoutfix3","./pwa.js?v=20261201-layoutfix3","./manifest.webmanifest","./icons/icon.svg"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(req.method!=="GET"||new URL(req.url).origin!==location.origin)return;
 const url=new URL(req.url);
 const isData=url.pathname.endsWith("/data.json")||url.pathname.endsWith("/latest.json");
 const isNav=req.mode==="navigate";
 const isShell=url.pathname.endsWith(".css")||url.pathname.endsWith(".js")||url.pathname.endsWith(".html");
 if(isData){
  const canonical=new Request(url.origin+url.pathname);
  event.respondWith(fetch(req).then(res=>{if(res.ok)caches.open(CACHE_NAME).then(c=>c.put(canonical,res.clone()));return res;}).catch(()=>caches.match(canonical)));
  return;
 }
 if(isNav||isShell){
  event.respondWith(fetch(req).then(res=>{if(res.ok&&res.type==="basic")caches.open(CACHE_NAME).then(c=>c.put(req,res.clone()));return res;}).catch(()=>caches.match(req).then(c=>c||caches.match("./index.html"))));
  return;
 }
 event.respondWith(caches.match(req).then(c=>c||fetch(req).then(res=>{if(res.ok&&res.type==="basic")caches.open(CACHE_NAME).then(cache=>cache.put(req,res.clone()));return res;})));
});
