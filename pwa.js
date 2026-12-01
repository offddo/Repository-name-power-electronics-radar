(function(){
"use strict";
var installButton=document.getElementById("pwaInstall"),promptEvent=null;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();promptEvent=e;if(installButton){installButton.hidden=false;}});
if(installButton)installButton.addEventListener("click",async function(){if(!promptEvent)return;promptEvent.prompt();try{await promptEvent.userChoice;}finally{promptEvent=null;installButton.hidden=true;}});
window.addEventListener("appinstalled",function(){if(installButton)installButton.hidden=true;});
if("serviceWorker" in navigator && location.protocol.indexOf("http")===0){
window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(err){console.warn("PWA service worker registration failed",err);});});
}
})();