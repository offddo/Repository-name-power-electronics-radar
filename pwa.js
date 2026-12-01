(function(){
"use strict";
var installButton=document.getElementById("pwaInstall"),promptEvent=null;
function syncThemeColor(){
 var meta=document.querySelector('meta[name="theme-color"]');
 if(!meta)return;
 var color=getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
 if(color)meta.setAttribute("content",color);
}
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();promptEvent=e;if(installButton){installButton.hidden=false;}});
if(installButton)installButton.addEventListener("click",async function(){if(!promptEvent)return;promptEvent.prompt();try{await promptEvent.userChoice;}finally{promptEvent=null;installButton.hidden=true;}});
window.addEventListener("appinstalled",function(){if(installButton)installButton.hidden=true;});
if("matchMedia" in window){
 var scheme=window.matchMedia("(prefers-color-scheme: dark)");
 if(scheme.addEventListener)scheme.addEventListener("change",syncThemeColor);
 else if(scheme.addListener)scheme.addListener(syncThemeColor);
}
if("MutationObserver" in window){
 new MutationObserver(syncThemeColor).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
}
syncThemeColor();
if("serviceWorker" in navigator && location.protocol.indexOf("http")===0){
 window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(err){console.warn("PWA service worker registration failed",err);});});
}
})();
