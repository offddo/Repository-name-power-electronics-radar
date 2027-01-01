const CACHE_NAME="power-radar-shell-v23";
const SHELL=["./","./index.html","./assets/radar-polish.css?v=20270101-lab2","./assets/study.css?v=20270101-lab2","./scripts/study.js?v=20270101-lab2","./ai-client.js?v=20270102a","./scripts/project-radar.js?v=20270102a","./scripts/lab.js?v=20270101-lab2","./examples/buck_ccm.m","./examples/buck_feedback.m","./examples/buck_pwm.cir","./examples/power_studies.m","./pwa.js?v=20261201-layoutfix4","./manifest.webmanifest","./icons/icon.svg"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("power-radar-shell-")&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(!req.url.startsWith(self.registration.scope)||req.method!=="GET"||new URL(req.url).origin!==location.origin)return;
 const url=new URL(req.url);
 const isData=url.pathname.endsWith("/data.json")||url.pathname.endsWith("/latest.json");
 const isNav=req.mode==="navigate";
 const isShell=url.pathname.endsWith(".css")||url.pathname.endsWith(".js")||url.pathname.endsWith(".html");
 if(isData){
  const canonical=new Request(url.origin+url.pathname);
  event.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(canonical,copy));};return res;}).catch(()=>caches.match(canonical)));
  return;
 }
 if(isNav||isShell){
  event.respondWith(fetch(req).then(res=>{if(res.ok&&res.type==="basic"){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy));};return res;}).catch(()=>caches.match(req).then(c=>c||(isNav?caches.match("./index.html"):Response.error()))));
  return;
 }
 event.respondWith(caches.match(req).then(c=>c||fetch(req).then(res=>{if(res.ok&&res.type==="basic"){const copy=res.clone();caches.open(CACHE_NAME).then(cache=>cache.put(req,copy));};return res;})));
});
