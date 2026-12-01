(function(){
"use strict";
var installButton=document.getElementById("pwaInstall"),promptEvent=null,themeButton=document.getElementById("themeToggle");
var themeModes=["system","dark","light"],themeLabels={system:"系统",dark:"深色",light:"浅色"};
function syncThemeColor(){
 var meta=document.querySelector('meta[name="theme-color"]');
 if(!meta)return;
 var color=getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
 if(color)meta.setAttribute("content",color);
}
function applyTheme(mode){
 if(themeModes.indexOf(mode)<0)mode="system";
 if(mode==="system")document.documentElement.removeAttribute("data-theme");
 else document.documentElement.setAttribute("data-theme",mode);
 if(themeButton){themeButton.textContent="主题："+themeLabels[mode];themeButton.setAttribute("aria-label","当前主题："+themeLabels[mode]+"，点击切换");}
 try{localStorage.setItem("power-radar-theme",mode);}catch(e){}
 syncThemeColor();
}
var initial="system";
try{var saved=localStorage.getItem("power-radar-theme");if(themeModes.indexOf(saved)>=0)initial=saved;}catch(e){}
applyTheme(initial);
if(themeButton)themeButton.addEventListener("click",function(){
 var current="system";try{current=localStorage.getItem("power-radar-theme")||"system";}catch(e){}
 applyTheme(themeModes[(themeModes.indexOf(current)+1)%themeModes.length]);
});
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
if("serviceWorker" in navigator && location.protocol.indexOf("http")===0){
 window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(err){console.warn("PWA service worker registration failed",err);});});
}
})();
