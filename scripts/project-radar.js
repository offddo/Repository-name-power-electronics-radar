
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
var state={data:null,category:"all",query:"",sort:"study",favorites:(function(v){return Array.isArray(v)?v:[];})(store.get("project-radar-favorites",[])),statuses:(function(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};})(store.get("project-radar-statuses",{})),view:"all",activityFilter:"all",languageFilter:"all",starsMin:0,statusFilter:"all",pageSize:24,aiTarget:null,aiCard:null,aiHome:null,token:null,widget:null,sessionToken:(function(){try{var v=JSON.parse(localStorage.getItem("project-radar-ai-session")||"null");return v&&v.token&&v.expiresAt>Date.now()?v.token:null;}catch(e){return null;}})(),sessionExpiresAt:(function(){try{var v=JSON.parse(localStorage.getItem("project-radar-ai-session")||"null");return v&&v.expiresAt>Date.now()?v.expiresAt:0;}catch(e){return 0;}})(),summaryCache:store.get("project-radar-ai-cache",{})};
var esc=function(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var fmt=function(n){return Number(n||0).toLocaleString("zh-CN");};
var daysSince=function(v){if(!v)return null;var d=new Date(v);return isNaN(d.getTime())?null:Math.max(0,Math.floor((Date.now()-d.getTime())/86400000));};
var activity=function(r){var d=daysSince(r.pushed_at);if(r.archived)return "已归档";if(d===null)return "活跃度未知";if(d<=30)return "近期活跃";if(d<=180)return "持续维护";if(d<=365)return "更新较少";return "长期未更新";};
const guideKey = 'power-radar-study-v1';
const stored = store.get(guideKey, {});
const progress = stored && typeof stored==="object" && !Array.isArray(stored) ? stored : {};
let stage = Study.stages.find(s=>s.id===progress.stage) || Study.stages[0];
// Keep the existing progress keys separate from notes and numerical results.
const labKey='power-radar-notebook-v1';
const notebook=store.get(labKey,{});
const asRecord=v=>v && typeof v==='object' && !Array.isArray(v) ? v : {};
const notes=asRecord(notebook?.notes), values=asRecord(notebook?.values);
const params=new URLSearchParams(location.search);
const panels={reading:'labReading',sim:'labSim',mit:'labMit',notes:'labNotes'};
const guide=$('studyGuide');
const panelButtons=guide.querySelectorAll('[data-lab]');
function saveNotebook(){
  const serialized=JSON.stringify({notes,values});
  let message='已保存在当前浏览器';
  try {
    localStorage.setItem(labKey,serialized);
    if(localStorage.getItem(labKey)!==serialized) throw new Error();
  } catch { message='未能保存到本机，请在离开前导出报告。'; }
  guide.querySelectorAll('.save-hint').forEach(el=>el.textContent=message);
}
function download(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function showPanel(key,move=false){
  for(const button of panelButtons){
    const active=button.dataset.lab===key;
    button.setAttribute('aria-expanded',String(active));
    $(panels[button.dataset.lab]).hidden=!active;
    if(active && move) button.focus();
  }
  if(move)guide.querySelector('.lab-bar').scrollIntoView({block:'start'});
}
panelButtons.forEach(button=>button.onclick=()=>{
  showPanel(button.getAttribute('aria-expanded')==='true'?'':button.dataset.lab);
});
guide.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>showPanel(button.dataset.open,true));
guide.querySelectorAll('[data-report]').forEach(button=>button.onclick=()=>{
  download('power-lab-'+Study.day()+'.md',Lab.report(Study.stages,progress,notes,values),'text/markdown');
});
$('exportRis').onclick=()=>download('power-'+stage.id+'.ris',Lab.ris(stage.id),'application/x-research-info-systems');
$('stageNotes').oninput=e=>{notes[stage.id]=e.target.value;saveNotebook();};
$('mitNotes').value=notes.mit||'';
$('mitNotes').oninput=e=>{notes.mit=e.target.value;saveNotebook();};
for(const spec of Lab.specs){
  const [key,title,unit,limit,op]=spec;
  const row=document.createElement('div');
  row.className='spec-row';
  row.innerHTML=`<label for="num-${key}">${title}<small>${op} ${limit} ${unit}</small></label>
    <input type="text" inputmode="decimal" maxlength="14" id="num-${key}" placeholder="${unit}" autocomplete="off">
    <output for="num-${key}" aria-live="polite"></output>`;
  const input=row.querySelector('input'), result=row.querySelector('output');
  function refresh(){
    const status=Lab.judge(spec,input.value);
    result.textContent=status;
    result.dataset.result=status;
    input.setAttribute('aria-invalid',String(status==='检查输入'));
  }
  input.value=values[key]??'';
  input.oninput=()=>{values[key]=input.value;refresh();saveNotebook();};
  refresh();
  $('mitSpecs').appendChild(row);
}
function showLab(){
  const [keys,file,cmd,method,reference,deliverable]=Lab.work[stage.id];
  const first=Lab.library[keys[0]];
  $('firstRead').textContent=first[0].split(' · ')[0]+' · '+first[1]+' ↗';
  $('firstRead').href=first[3];
  $('readingTitle').textContent=stage.name+' · 阅读顺序';
  $('labSources').innerHTML=keys.map(key=>{
    const [author,title,kind,url,task]=Lab.library[key];
    return `<li><small>${esc(author)} · ${esc(kind)}</small>
      <a href="${esc(Study.link(url))}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>
      <p>${esc(task)}</p></li>`;
  }).join('');
  $('labName').textContent=stage.name+' · '+file;
  $('labFile').href='./examples/'+file;
  $('labCommand').textContent=cmd;
  $('labMethod').textContent=method;
  $('labReference').textContent=reference;
  $('labVersion').textContent=file.endsWith('.cir')?'参考环境 · LTspice 26.0.1':'参考环境 · MATLAB R2024b'+(stage.id==='control'?' + Simulink':'');
  $('labDeliverable').textContent='提交材料 · '+deliverable;
  $('notesTitle').textContent=stage.name+' · 实验记录';
  $('notesHint').textContent=deliverable;
  $('stageNotes').value=notes[stage.id]||'';

}
guide.querySelectorAll('.save-hint').forEach(el=>el.textContent='仅本机保存，可随时导出');
showPanel(params.get('panel'));

function saveGuide(){
  progress.stage = stage.id;
  store.set(guideKey,progress);
  const persisted = store.get(guideKey,null);
  $('studySave').textContent = JSON.stringify(persisted)===JSON.stringify(progress)
    ? '进度保存在本机' : '本地保存失败，仅本页有效';
}
function updateProgress(){
  const count = stage.steps.filter((_,i)=>progress[stage.id+i]===true).length;
  $('studyCount').textContent = count+' / '+stage.steps.length+' 项';
  $('studyProgress').value = count;
  const next=Study.stages.find(s=>s.steps.some((_,i)=>progress[s.id+i]!==true));
  $('nextStudy').hidden=!next || stage===next;
  if(next)$('nextStudy').textContent='继续学习 · '+next.name+' →';
  const total=Study.stages.flatMap(s=>s.steps.map((_,i)=>progress[s.id+i]===true));
  $('courseCount').textContent='总进度 '+total.filter(Boolean).length+' / '+total.length;
  $('nextStudy').onclick=()=>{if(next)chooseStage(next);};
}
function showGuide(){
  $('studyTabs').innerHTML = Study.stages.map((s,i)=>
    `<button type="button" data-stage="${s.id}" aria-pressed="${s===stage}"><span>0${i+1}</span>${s.name}</button>`
  ).join('');
  $('studyTitle').textContent=stage.title;
  $('studyIntro').textContent=stage.intro;
  $('studySteps').innerHTML=stage.steps.map((text,i)=>
    `<label><input type="checkbox" data-step="${i}" ${progress[stage.id+i]===true?'checked':''}><span>${text}</span></label>`
  ).join('');
  showLab();
  $('studyFocus').textContent=stage.name+' · 推荐项目';
  updateProgress();
}
$('studySteps').onchange=function(e){
  progress[stage.id+e.target.dataset.step]=e.target.checked;
  saveGuide();
  updateProgress();
};
$('studyTabs').onclick=function(e){
  const button=e.target.closest('[data-stage]');
  if(!button) return;
  chooseStage(Study.stages.find(s=>s.id===button.dataset.stage));
};
function chooseStage(target){
  if(!target)return;
  stage=target;
  saveGuide();
  showGuide();
  $('studyTabs').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  state.sort='study';
  $('projectSort').value='study';
  state.pageSize=24;
  renderProjects();
}
function match(r){return Study.fit(r,stage,state.statuses[r.id]);}
function studyOrder(a,b){
  const priority = r => {
    const rank=match(r).rank;
    const status=state.statuses[r.id];
    if(rank<0) return -10;
    if(status==='done') return -1;
    return rank+(rank>0 && status==='learning'?150:0);
  };
  return priority(b)-priority(a) || (b.discovery_score||0)-(a.discovery_score||0) || a.full_name.localeCompare(b.full_name);
}
function studyReason(r){
  const result=match(r);
  if(!result.reason) return '';
  const anchor=result.url ? ` <a href="${result.url}" target="_blank" rel="noopener noreferrer">${stage.entry} ↗</a>`:'';
  return `<div class="study-reason"><strong>${stage.name}</strong> · ${esc(result.reason)}${anchor}</div>`;
}
showGuide();

function current(){if(!state.data)return [];var list=(state.data.repositories||[]).filter(function(r){return state.category==="all"||r.category_id===state.category||(r.also_in_categories||[]).indexOf(state.category)>=0;});if(state.view==="favorites")list=list.filter(function(r){return state.favorites.indexOf(r.id)>=0;});if(state.view==="learning")list=list.filter(function(r){return ["learning","done"].indexOf(state.statuses[r.id])>=0;});if(state.query){var q=state.query.toLowerCase();list=list.filter(function(r){return [r.full_name,r.description,r.language,r.category_name].concat(r.topics||[]).filter(Boolean).join(" ").toLowerCase().indexOf(q)>=0;});}if(state.languageFilter!=="all")list=list.filter(function(r){return (r.language||"Unknown")===state.languageFilter;});if(state.statusFilter!=="all")list=list.filter(function(r){return (state.statuses[r.id]||"later")===state.statusFilter;});if(state.starsMin>0)list=list.filter(function(r){return Number(r.stars||0)>=state.starsMin;});if(state.activityFilter==="archived")list=list.filter(function(r){return !!r.archived;});else if(state.activityFilter!=="all")list=list.filter(function(r){if(r.archived)return false;var d=daysSince(r.pushed_at);if(d===null)return false;if(state.activityFilter==="recent")return d<=30;if(state.activityFilter==="active")return d<=180;if(state.activityFilter==="stale")return d>180;return true;});var sorters={study:studyOrder,discovery:function(a,b){return Number(b.category_priority||0)-Number(a.category_priority||0)||Number(b.discovery_score||0)-Number(a.discovery_score||0)||b.stars-a.stars;},growth:function(a,b){return (b.stars_gained_since_last_scan==null?-1:b.stars_gained_since_last_scan)-(a.stars_gained_since_last_scan==null?-1:a.stars_gained_since_last_scan)||b.stars-a.stars;},stars:function(a,b){return b.stars-a.stars;},updated:function(a,b){return String(b.pushed_at||"").localeCompare(String(a.pushed_at||""));},name:function(a,b){return a.full_name.localeCompare(b.full_name);}};return list.sort(sorters[state.sort]||sorters.growth);}
function renderCategories(){if(!state.data)return;var cats=state.data.categories||[];var html=[{id:"all",name:"全部领域"}].concat(cats).map(function(c){return '<button type="button" class="'+(state.category===c.id?"active":"")+'" data-category="'+esc(c.id)+'" aria-pressed="'+(state.category===c.id?"true":"false")+'">'+esc(c.name)+'</button>';}).join("");$("projectCategories").innerHTML=html;$("projectCategories").querySelectorAll("[data-category]").forEach(function(b){b.onclick=function(){state.category=b.dataset.category;state.pageSize=24;renderCategories();renderProjects();};});var langs=Array.from(new Set((state.data.repositories||[]).map(function(r){return r.language||"Unknown";}))).sort();$("projectLanguageFilter").innerHTML='<option value="all">所有语言</option>'+langs.map(function(x){return '<option value="'+esc(x)+'">'+esc(x)+'</option>';}).join("");$("projectLanguageFilter").value=state.languageFilter;}
function card(r){var fav=state.favorites.indexOf(r.id)>=0,status=state.statuses[r.id]||"later",score=Number(r.discovery_score||0),curated=r.curated_seed?'<span class="project-pill" title="人工精选候选，仍需自行验证">精选候选</span>':"",growth=r.stars_gained_since_last_scan==null?"首次采集":"+"+fmt(r.stars_gained_since_last_scan)+" Star",days=daysSince(r.pushed_at);return '<article class="project-card"><div class="project-meta"><span class="project-pill">'+esc(r.category_name||"未分类")+'</span><span>'+esc(r.language||"语言未标注")+'</span><span>'+esc(activity(r))+'</span><span class="project-pill" title="仅元数据启发式发现分，不代表质量认证">发现分 '+score+'</span>'+curated+'</div><h3><a href="'+esc(Study.link(r.html_url))+'" target="_blank" rel="noopener">'+esc(r.full_name)+'</a></h3>'+studyReason(r)+'<p>'+esc(r.description||"暂无项目简介")+'</p><div class="project-metrics"><span>★ <b>'+fmt(r.stars)+'</b></span><span>⑂ <b>'+fmt(r.forks)+'</b></span><span><b>'+growth+'</b></span><span>最近推送 <b>'+(days==null?"—":days+" 天前")+'</b></span></div><div class="project-labels">'+(r.topics||[]).slice(0,6).map(function(t){return '<span class="project-pill">'+esc(t)+'</span>';}).join("")+'<span class="project-pill">'+esc(r.license||"未标注 License")+'</span></div><div class="project-actions"><button type="button" aria-pressed="'+(fav?"true":"false")+'" data-fav="'+esc(r.id)+'">'+(fav?"★ 已收藏":"☆ 收藏")+'</button><button type="button" class="primary" data-ai="'+esc(r.id)+'" aria-label="AI 分析 '+esc(r.full_name)+'">中文总结</button><select aria-label="学习状态" data-status="'+esc(r.id)+'"><option value="later" '+(status==="later"?"selected":"")+'>待学习</option><option value="learning" '+(status==="learning"?"selected":"")+'>学习中</option><option value="done" '+(status==="done"?"selected":"")+'>已复现</option><option value="ignore" '+(status==="ignore"?"selected":"")+'>暂不关注</option></select></div><div class="project-ai-slot"></div></article>';}
function parkAI(){
  const panel=$("projectAI");
  if(state.aiHome && panel.parentNode!==state.aiHome){
    panel.hidden=true;
    state.aiHome.insertBefore(panel,$("studyGuide"));
    state.aiTarget=null;
    state.aiCard=null;
  }
}
function renderProjects(){
  if(!state.data)return;
  parkAI();
  $("studyFocus").textContent=state.view==="favorites"?"我的收藏":state.view==="learning"?"学习清单":state.sort==="study"?stage.name+" · 推荐项目":"发现的开源项目";
  var list=current(),visible=list.slice(0,state.pageSize);
  const matched=list.filter(r=>match(r).rank>0 && state.statuses[r.id]!=="done").length;
  const studying=state.sort==="study" && state.view==="all";
  $("studyNote").textContent=studying
    ? (matched ? "前 "+matched+" 个项目与本阶段相关，学习中的优先，其次是精选示例和关键词匹配。其余项目按发现分排列，已复现和暂不关注的靠后。" : "当前结果没有新的阶段匹配。可清除筛选，或浏览其他项目。")
    : "发现分依据仓库元数据估算。复现前请核对依赖、版本和许可证。";
  if(studying && !matched)$("studyFocus").textContent="全部筛选结果";
  $("projectGrid").innerHTML=visible.length?visible.map(card).join(""):'<div class="project-empty">当前没有匹配项目。可以更换领域、搜索词或收藏筛选。</div>';$("projectCount").textContent=fmt(list.length)+" 个项目"+(visible.length<list.length?" · 当前显示 "+visible.length:"");$("projectLoadMore").hidden=visible.length>=list.length;$("projectLoadMore").textContent="继续加载 · 剩余 "+fmt(list.length-visible.length);$("projectStats").innerHTML='<span class="project-stat"><b>'+fmt(state.data.repository_count||0)+'</b>候选仓库</span><span class="project-stat"><b>'+fmt(state.data.category_count||6)+'</b>技术领域</span><span class="project-stat"><b>'+esc(state.data.report_date||"等待采集")+'</b>最近采集日期</span><span class="project-stat"><b>'+fmt(state.favorites.length)+'</b>本地收藏</span>';$("projectGrid").querySelectorAll("[data-fav]").forEach(function(b){b.onclick=function(){var id=b.dataset.fav;state.favorites=state.favorites.indexOf(id)>=0?state.favorites.filter(function(x){return x!==id;}):state.favorites.concat([id]);store.set("project-radar-favorites",state.favorites);renderProjects();};});$("projectGrid").querySelectorAll("[data-status]").forEach(function(s){s.onchange=function(){state.statuses[s.dataset.status]=s.value;store.set("project-radar-statuses",state.statuses);if(state.view==="learning" || state.statusFilter!=="all")renderProjects();};});$("projectGrid").querySelectorAll("[data-ai]").forEach(function(b){b.onclick=function(){openAI(b.dataset.ai,b.closest(".project-card"));};});}
function syncViewButtons(){$("projectFavorites").classList.toggle("active",state.view==="favorites");$("projectFavorites").setAttribute("aria-pressed",state.view==="favorites"?"true":"false");$("projectLearning").classList.toggle("active",state.view==="learning");$("projectLearning").setAttribute("aria-pressed",state.view==="learning"?"true":"false");}function setView(v){if(v!=="power"&&v!=="projects")v="power";try{localStorage.setItem("power-radar-active-view",v);}catch(e){}var power=$("powerRadarView"),projects=$("projectRadarView"),header=document.querySelector(".top"),newsSearch=$("newsSearch"),aiConfig=document.querySelector(".ai-config-shell");power.hidden=v!=="power";projects.hidden=v!=="projects";power.style.display=v==="power"?"block":"none";projects.style.display=v==="projects"?"block":"none";if(header)header.dataset.radarMode=v;if(newsSearch)newsSearch.hidden=v!=="power";if(aiConfig)aiConfig.hidden=v!=="projects";document.querySelectorAll("[data-radar-view]").forEach(function(b){var active=b.dataset.radarView===v;b.classList.toggle("active",active);b.setAttribute("aria-selected",active?"true":"false");});if(v==="projects"&&!state.data)loadProjects();}async function loadProjects(){parkAI();$("projectGrid").innerHTML='<div class="project-empty">正在读取项目数据…</div>';try{var r=await fetch("./data/projects/latest.json?ts="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error("HTTP "+r.status);state.data=await r.json();renderCategories();renderProjects();$("projectScanTime").textContent=state.data.scanned_at?new Date(state.data.scanned_at).toLocaleString("zh-CN"):"等待首次自动采集";}catch(e){$("projectGrid").innerHTML='<div class="project-empty">项目数据读取失败：'+esc(e.message)+'</div>';}}
function mountTurnstile(){if(state.sessionToken&&state.sessionExpiresAt>Date.now())return;if(!window.turnstile)return;
if(state.widget!==null){if(!state.token && !state.busy)window.turnstile.reset(state.widget);return;}state.widget=window.turnstile.render("#projectTurnstile",{sitekey:"0x4AAAAAAGaCzIZvmxfeBgoW",callback:function(t){state.token=t;$("projectAIStatus").textContent="验证通过，正在建立安全会话并生成总结…";analyze();},"expired-callback":function(){state.token=null;$("projectAIStatus").textContent="验证已过期，请重新验证。";},"error-callback":function(){state.token=null;$("projectAIStatus").textContent="验证失败，请重试。";}});}
function sessionValid(){return !!(state.sessionToken&&state.sessionExpiresAt>Date.now());}
async function ensureSession(endpoint){if(sessionValid())return state.sessionToken;if(!state.token)throw new Error("请先完成人机验证");var response=await fetch(endpoint.replace(/\/+$/,"")+"/session",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({turnstileToken:state.token})});var data;try{data=await response.json();}catch(e){throw new Error("会话服务返回无效响应（HTTP "+response.status+"）");}if(!response.ok||!data.sessionToken)throw new Error(data.error||("会话建立失败（HTTP "+response.status+"）"));state.sessionToken=data.sessionToken;state.sessionExpiresAt=Number(data.expiresAt)||Date.now()+8*60*60*1000;try{localStorage.setItem("project-radar-ai-session",JSON.stringify({token:state.sessionToken,expiresAt:state.sessionExpiresAt}));}catch(e){}state.token=null;$("projectTurnstile").hidden=true;$("projectAIStatus").textContent="安全会话已建立，8小时内无需重复验证。";return state.sessionToken;}
async function getReadme(r){
var parts=String(r.full_name||"").split("/");
if(parts.length!==2)throw new Error("仓库地址格式无效");
var owner=encodeURIComponent(parts[0]),repo=encodeURIComponent(parts[1]),branch=encodeURIComponent(r.default_branch||"main");
var candidates=["README.md","readme.md","README","Readme.md","README.rst","README.txt"];
var errors=[];
for(var i=0;i<candidates.length;i++){
var controller=new AbortController(),timer=setTimeout(function(){controller.abort();},6000);
try{
var rawUrl="https://raw.githubusercontent.com/"+owner+"/"+repo+"/"+branch+"/"+candidates[i];
var response=await fetch(rawUrl,{signal:controller.signal,cache:"no-store"});
if(response.ok){var text=await response.text();if(text&&text.trim())return text.slice(0,6000);}
errors.push(candidates[i]+": HTTP "+response.status);
}catch(e){errors.push(candidates[i]+": "+(e.name==="AbortError"?"超时":e.message));}
finally{clearTimeout(timer);}
}
var controller=new AbortController(),timer=setTimeout(function(){controller.abort();},12000);
try{
var apiUrl="https://api.github.com/repos/"+owner+"/"+repo+"/readme";
var response=await fetch(apiUrl,{headers:{Accept:"application/vnd.github.raw+json"},signal:controller.signal});
if(!response.ok)throw new Error("GitHub API HTTP "+response.status);
var text=await response.text();
try{var payload=JSON.parse(text);if(payload&&payload.content){var binary=atob(payload.content.replace(/\s/g,""));var bytes=Uint8Array.from(binary,function(ch){return ch.charCodeAt(0);});text=new TextDecoder("utf-8").decode(bytes);}}catch(e){}
if(!text||!text.trim())throw new Error("README 内容为空");
return text.slice(0,6000);
}catch(e){if(e.name==="AbortError")throw new Error("README 请求超时。");throw new Error("README 获取失败：Raw 文件路径未命中，GitHub API "+e.message+"。请检查仓库是否公开及 README 文件是否存在。");}
finally{clearTimeout(timer);}
}
var prompts={summary:"请按固定结构用中文总结 README，使用 Markdown 标题和短列表，避免长段堆叠。结构：## 项目定位（一句话）；## 核心功能（3-6条）；## 技术栈与架构（README有依据才写）；## 典型应用；## 代码目录（仅README提供时）；## 复现入口（文件、依赖、版本与验证方法，逐项标明未知）；## 适合谁；## 结论（学习/使用价值及限制）。事实只来自README；未知写“README未说明。”"};
async function openAI(id,card){var r=(state.data.repositories||[]).find(function(x){return x.id===id;});if(!r)return;if(state.busy){$("summaryBusy").textContent="正在生成上一份总结，请稍后再试。";return;}state.aiTarget=r;state.aiCard=card;state.aiHome=state.aiHome||$("projectAI").parentNode;var slot=card&&card.querySelector(".project-ai-slot");if(slot)slot.appendChild($("projectAI"));$("projectAIHeading").textContent="中文总结 · "+r.full_name;$("projectAI").hidden=false;var cached=state.summaryCache[r.full_name];if(cached&&cached.content){$("projectAIResult").innerHTML=renderMarkdown(cached.content);$("projectAIStatus").textContent="已使用本地缓存总结，不需要再次验证或调用 AI。";$("projectGenerateSummary").disabled=true;}else{$("projectAIResult").textContent="将依据 README 总结，未说明的依赖与版本会单独标注。";if(!$("projectWorkerUrl").value.trim()){$("projectAIStatus").textContent="请在页面顶部展开 AI 配置并保存 Worker 地址，再点击中文总结。";$("projectGenerateSummary").disabled=true;$("projectTurnstile").hidden=true;return;}if(sessionValid()){$("projectTurnstile").hidden=true;$("projectAIStatus").textContent="安全会话有效，剩余约 "+Math.max(1,Math.ceil((state.sessionExpiresAt-Date.now())/3600000))+" 小时，无需重复验证。";}else{$("projectTurnstile").hidden=false;$("projectAIStatus").textContent="首次使用需要安全验证；验证后8小时内无需重复验证。";if(window.turnstile)mountTurnstile();else $("projectAIStatus").textContent="正在加载安全验证…";}$("projectGenerateSummary").disabled=!sessionValid()&&!state.token;if(sessionValid()||state.token)analyze();}$("projectAI").scrollIntoView({behavior:"smooth",block:"nearest"});}function renderMarkdown(text){
var raw=String(text||"").replace(/\r/g,""),lines=raw.split("\n"),out=[],paragraph=[],list="",code=false,codeLines=[],fence=String.fromCharCode(96,96,96);
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function inline(s){var safe=esc(s);safe=safe.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');safe=safe.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/\*([^*]+)\*/g,"<em>$1</em>").replace(/~~([^~]+)~~/g,"<del>$1</del>");return safe;}
function flushP(){if(paragraph.length){out.push("<p>"+inline(paragraph.join(" "))+"</p>");paragraph=[];}}
function closeList(){if(list){out.push("</"+list+">");list="";}}
function isSep(line){return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);}
for(var i=0;i<lines.length;i++){var line=lines[i];
if(line.trim().indexOf("~~~")===0||line.trim().indexOf(fence)===0){flushP();closeList();if(code){out.push("<pre><code>"+codeLines.map(esc).join("\n")+"</code></pre>");codeLines=[];code=false;}else code=true;continue;}
if(code){codeLines.push(line);continue;}
if(!line.trim()){flushP();closeList();continue;}
if(i+1<lines.length&&line.trim().startsWith("|")&&isSep(lines[i+1])){flushP();closeList();var heads=line.split("|").slice(1,-1).map(x=>x.trim()),rows=[];i+=2;while(i<lines.length&&lines[i].trim().startsWith("|")){rows.push(lines[i].split("|").slice(1,-1).map(x=>x.trim()));i++;}i--;out.push('<div class="md-table-wrap"><table><thead><tr>'+heads.map(x=>"<th>"+inline(x)+"</th>").join("")+"</tr></thead><tbody>"+rows.map(row=>"<tr>"+heads.map((_,k)=>"<td>"+inline(row[k]||"")+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>");continue;}
var h=line.match(/^(#{1,4})\s+(.+)$/);if(h){flushP();closeList();var level=Math.min(h[1].length,4);out.push("<h"+level+">"+inline(h[2])+"</h"+level+">");continue;}
if(/^\s*([-*_])\1{2,}\s*$/.test(line)){flushP();closeList();out.push("<hr>");continue;}
var ol=line.match(/^\s*\d+[.)]\s+(.+)$/),ul=line.match(/^\s*[-*+]\s+(.+)$/);if(ol||ul){flushP();var type=ol?"ol":"ul";if(list!==type){closeList();list=type;out.push("<"+type+">");}out.push("<li>"+inline((ol||ul)[1])+"</li>");continue;}
if(/^>\s?/.test(line)){flushP();closeList();out.push("<blockquote><p>"+inline(line.replace(/^>\s?/,""))+"</p></blockquote>");continue;}
closeList();paragraph.push(line.trim());
}
flushP();closeList();if(code)out.push("<pre><code>"+codeLines.map(esc).join("\n")+"</code></pre>");
return out.join("");
}
async function analyze(){var r=state.aiTarget;if(!r||state.busy||state.summaryCache[r.full_name]?.content)return;var savedEndpoint="";try{savedEndpoint=localStorage.getItem("project-radar-worker-url")||"";}catch(e){}var endpoint=($("projectWorkerUrl").value||savedEndpoint||"").trim();if(!endpoint){$("projectAIStatus").textContent="请先填写 Cloudflare Worker 地址。";return;}try{var endpointUrl=new URL(endpoint);if(endpointUrl.protocol!=="https:")throw new Error("Worker 地址必须使用 HTTPS");}catch(e){$("projectAIStatus").textContent="Worker 地址无效，请输入完整 HTTPS URL。";return;}if(!sessionValid()&&!state.token){$("projectAIStatus").textContent="请先完成人机验证。";return;}var button=$("projectGenerateSummary");state.busy=true;button.disabled=true;button.textContent="生成中…";$("projectAIResult").textContent="正在读取 README 并请求 AI…";var timeout;try{var readme=await getReadme(r);var sessionToken=await ensureSession(endpoint);var meta={name:r.full_name,description:r.description,language:r.language,topics:r.topics,stars:r.stars,forks:r.forks,pushed_at:r.pushed_at,updated_at:r.updated_at,license:r.license,archived:r.archived};var prompt=prompts.summary+"\n\n项目元数据：\n"+JSON.stringify(meta)+"\n\nREADME：\n"+readme+"\n\n请中文总结，事实仅依据 README；未知请标明。";var controller=new AbortController();timeout=setTimeout(function(){controller.abort();},45000);var response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json","Authorization":"Bearer "+sessionToken},signal:controller.signal,body:JSON.stringify({messages:[{role:"system",content:"你是严谨的开源项目 README 中文总结助手。只总结 README 事实，不臆造。使用短标题、列表，避免冗长重复。缺失信息标注 README 未说明。"} ,{role:"user",content:prompt}]})});var responseText=await response.text(),data;try{data=JSON.parse(responseText);}catch(e){throw new Error("Worker 返回非 JSON（HTTP "+response.status+"）");}if(!response.ok){if(response.status===401||response.status===403){state.sessionToken=null;state.sessionExpiresAt=0;try{localStorage.removeItem("project-radar-ai-session");}catch(e){}$("projectTurnstile").hidden=false;if(window.turnstile&&state.widget!==null)window.turnstile.reset(state.widget);}throw new Error(data.error||("Worker HTTP "+response.status));}var answer=(data.choices&&data.choices[0]&&data.choices[0].message&&data.choices[0].message.content)||data.answer||data.content||data.result;if(!answer)throw new Error("AI 未返回有效内容");$("projectAIResult").innerHTML=renderMarkdown(answer);$("projectAIStatus").textContent="中文总结完成，已缓存到本机。";state.summaryCache[r.full_name]={content:answer,saved_at:new Date().toISOString()};var cacheKeys=Object.keys(state.summaryCache);if(cacheKeys.length>100){cacheKeys.slice(0,cacheKeys.length-100).forEach(function(k){delete state.summaryCache[k];});}store.set("project-radar-ai-cache",state.summaryCache);}catch(e){if(e.name==="AbortError")e=new Error("请求超时，请检查 Worker 网络。");$("projectAIResult").textContent="总结失败："+e.message;$("projectAIStatus").textContent="检查 Worker、安全验证或网络连接。";}finally{$("summaryBusy").textContent="";state.busy=false;clearTimeout(timeout);button.disabled=!!state.summaryCache[r.full_name]?.content||(!sessionValid()&&!state.token);button.textContent="生成中文总结";}}
document.querySelectorAll("[data-radar-view]").forEach(function(b){b.onclick=function(){setView(b.dataset.radarView);
const link=new URL(location.href);
if(link.searchParams.has('view')){
  link.searchParams.set('view',b.dataset.radarView);
  history.replaceState(null,"",link);
}};});var searchToggle=$("toggleProjectSearch"),searchControls=$("projectSearchControls");if(searchToggle&&searchControls){searchToggle.onclick=function(){var hidden=searchControls.hidden;searchControls.hidden=!hidden;searchToggle.setAttribute("aria-expanded",hidden?"true":"false");searchToggle.textContent=hidden?"收起筛选":"搜索与筛选";};}
$("projectSearch").oninput=function(e){state.query=e.target.value.trim();state.pageSize=24;renderProjects();};
$("projectSort").onchange=function(e){state.sort=e.target.value;renderProjects();};
$("projectFavorites").onclick=function(){state.view=state.view==="favorites"?"all":"favorites";syncViewButtons();renderProjects();};
$("projectLearning").onclick=function(){state.view=state.view==="learning"?"all":"learning";syncViewButtons();renderProjects();};
$("projectReload").onclick=loadProjects;
$("projectSaveWorker").onclick=function(){var u=$("projectWorkerUrl").value.trim();try{if(u){var parsed=new URL(u);if(parsed.protocol!=="https:"||parsed.username||parsed.password){throw new Error("Worker 地址必须是无凭据的 HTTPS URL");}localStorage.setItem("project-radar-worker-url",parsed.href.replace(/\/$/,""));}else{localStorage.removeItem("project-radar-worker-url");}$("projectAIStatus").textContent=u?"本项目专用 Worker 地址已保存，不会读取其他网站 AI 配置。":"已清除本项目专用 Worker 地址。";}catch(e){$("projectAIStatus").textContent=e.message||"浏览器禁止本地存储，Worker 地址仅在本次页面使用。";}};
$("projectCloseAI").onclick=function(){$("projectAI").hidden=true;parkAI();state.aiTarget=null;state.aiCard=null;};
$("projectGenerateSummary").onclick=function(){analyze();};
try{$("projectWorkerUrl").value=localStorage.getItem("project-radar-worker-url")||"";}catch(e){$("projectAIStatus").textContent="本地存储不可用，请手动输入本项目的 Worker 地址。";}
var turnstileScript=document.querySelector('script[src*="turnstile"]');if(turnstileScript)turnstileScript.addEventListener("load",function(){if(!$("projectAI").hidden && state.aiTarget && !state.summaryCache[state.aiTarget.full_name]?.content)mountTurnstile();});
$("projectLanguageFilter").onchange=function(e){state.languageFilter=e.target.value;state.pageSize=24;renderProjects();};$("projectActivityFilter").onchange=function(e){state.activityFilter=e.target.value;state.pageSize=24;renderProjects();};$("projectStarsFilter").onchange=function(e){state.starsMin=Number(e.target.value)||0;state.pageSize=24;renderProjects();};$("projectStatusFilter").onchange=function(e){state.statusFilter=e.target.value;state.pageSize=24;renderProjects();};$("projectClearFilters").onclick=function(){state.category="all";state.query="";state.languageFilter="all";state.activityFilter="all";state.starsMin=0;state.statusFilter="all";state.view="all";state.sort="study";state.pageSize=24;$("projectSearch").value="";$("projectLanguageFilter").value="all";$("projectActivityFilter").value="all";$("projectStarsFilter").value="0";$("projectStatusFilter").value="all";$("projectSort").value="study";syncViewButtons();renderCategories();renderProjects();};$("projectLoadMore").onclick=function(){state.pageSize+=24;renderProjects();};$("studyJump").onclick=function(){$("projectClearFilters").click();};
var topButton=$("backToTop");function updateTopButton(){topButton.classList.toggle("visible",window.scrollY>420);}window.addEventListener("scroll",updateTopButton,{passive:true});topButton.onclick=function(){window.scrollTo({top:0,behavior:"smooth"});};updateTopButton();var savedRadar="projects";try{var storedRadar=localStorage.getItem("power-radar-active-view");if(storedRadar==="projects"||storedRadar==="power")savedRadar=storedRadar;}catch(e){}const requested=params.get('view');
setView(["power","projects"].includes(requested)?requested:savedRadar);
})();
