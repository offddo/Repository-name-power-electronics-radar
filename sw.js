const CACHE_NAME="power-radar-shell-v28";
const SHELL=[
  "./",
  "./index.html",
  "./manifest.webmanifest?v=20270102-ui1",
  "./icons/icon.svg?v=20270102-ui1",
  "./icons/app-192.png?v=20270102-ui1",
  "./assets/radar-polish.css?v=20270102-ui1",
  "./assets/study.css?v=20270102-ui1",
  "./assets/mobile.css?v=20270102-m3",
  "./suite.css?v=20270102-ui1",
  "./suite.js?v=20270102-m1",
  "./scripts/study.js?v=20270101-lab2",
  "./scripts/lab.js?v=20270101-lab2",
  "./ai-client.js?v=20270102a",
  "./scripts/project-radar.js?v=20270102-m2",
  "./pwa.js?v=20270102-ui1",
  "./icons/app-512.png?v=20270102-ui1",
  "./examples/buck_ccm.m",
  "./examples/buck_feedback.m",
  "./examples/buck_pwm.cir",
  "./examples/power_studies.m"
];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL.map(url=>new Request(url,{cache:"reload"})))).then(()=>self.skipWaiting()));});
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
  // Revalidate the unversioned entry page even when the browser has fresh HTML.
  // Preserve explicit reload/no-store policies and the existing offline fallback.
  const html=isNav||url.pathname.endsWith(".html");
  const online=html && req.cache==="default" ? fetch(req,{cache:"no-cache"}) : fetch(req);
  event.respondWith(online.then(res=>{if(res.ok&&res.type==="basic"){const copy=res.clone();caches.open(CACHE_NAME).then(c=>c.put(req,copy));};return res;}).catch(()=>caches.match(req).then(c=>c||(isNav?caches.match("./index.html"):Response.error()))));
  return;
 }
 event.respondWith(caches.match(req).then(c=>c||fetch(req).then(res=>{if(res.ok&&res.type==="basic"){const copy=res.clone();caches.open(CACHE_NAME).then(cache=>cache.put(req,copy));};return res;})));
});
