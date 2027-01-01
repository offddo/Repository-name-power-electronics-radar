// Shared by the two Pages sites. Never forward a session to a different endpoint.
const OffddoAI = (()=>{
'use strict';
const defaultProxy='https://github-trending.offddo.workers.dev';
function normalize(value){
  let url;
  try { url=new URL(String(value||'').trim()); } catch { throw Error('请填写完整的 HTTPS Worker 地址。'); }
  if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash ||
    /your-worker|your-subdomain|workers\.dev\.example/i.test(url.hostname)){
    throw Error('请只填写可信的 HTTPS Worker 地址，不要包含密钥、参数或片段。');
  }
  return url.href.replace(/\/+$/,'').replace(/\/(?:session|health)$/,'');
}
let verifying=false;
function verification(){
  if(verifying)return Promise.reject(Error('已有验证进行中，请稍后重试。'));
  if(!window.turnstile)return Promise.reject(Error('验证组件未加载，请检查网络并重试。'));
  verifying=true;
  const dialog=document.getElementById('verify'),holder=document.getElementById('turnstileWidget');
  return new Promise((resolve,reject)=>{
    let widget,done=false;
    const finish=(token,reason)=>{
      if(done)return;
      done=true;
      clearTimeout(timer);
      dialog.oncancel=null;
      if(dialog.open)dialog.close();
      verifying=false;
      if(widget!=null)window.turnstile.remove(widget);
      if(token)resolve(token);else reject(Error(reason||'验证失败，请稍后重试。'));
      return true;
    };
    const timer=setTimeout(()=>finish(null,'验证超时，请重试。'),90000);
    dialog.oncancel=dialog.querySelector('button').onclick=()=>finish(null,'已取消验证');
    try{
      widget=window.turnstile.render(holder,{
        sitekey:'0x4AAAAAAGaCzIZvmxfeBgoW',
        appearance:'interaction-only',
        size:'flexible',
        'before-interactive-callback':()=>{if(!done&&!dialog.open)dialog.showModal()},
        callback:token=>finish(token),
        'expired-callback':()=>finish(),
        'error-callback':code=>finish(null,'人机验证失败（'+code+'），请检查网络并重试。')
      });
    }catch{finish(null,'无法启动人机验证，请刷新后重试。')}
  });
}
let scriptPending;
async function getToken(){
  if(!window.turnstile){
    if(!scriptPending)scriptPending=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      const timer=setTimeout(()=>script.onerror(),15000);
      script.onload=()=>{clearTimeout(timer);resolve()};
      script.onerror=()=>{
        clearTimeout(timer);
        script.remove();
        scriptPending=null;
        reject(Error('无法加载安全验证，请检查网络后重试。'));
      };
      document.head.append(script);
    });
    await scriptPending;
  }
  return verification();
}

const sessions=new Map(), pending=new Map();
const keyFor=endpoint=>'offddo-ai-session-v2:'+endpoint;
function current(endpoint){
  const key=keyFor(endpoint);
  let item=sessions.get(key);
  try { item=JSON.parse(localStorage.getItem(key)) || item; } catch {}
  if(typeof item?.token==='string' && item.token && item.expiresAt>Date.now()+5000)return item;
  return null;
}
function forget(endpoint,token){
  const key=keyFor(endpoint);
  if(sessions.get(key)?.token===token)sessions.delete(key);
  try {if(JSON.parse(localStorage.getItem(key))?.token===token)localStorage.removeItem(key);} catch {}
}
async function post(url,body,bearer,stage,timeout){
  const headers={'Content-Type':'application/json','Accept':'application/json'};
  if(bearer)headers.Authorization='Bearer '+bearer;
  let response,raw;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{
    response=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal:controller.signal,
      credentials:'omit',redirect:'error',cache:'no-store'});
    raw=await response.text();
  }catch(e){
    throw Error(stage+(e.name==='AbortError'?'超时，请重试。':'无法连接，请检查网络、Worker 地址及跨域配置。'));
  }finally{clearTimeout(timer);}
  let data;
  try{data=JSON.parse(raw);}catch{throw Error(stage+'返回非 JSON（HTTP '+response.status+'），请核对代理地址。');}
  if(!response.ok){
    const detail=data?.error?.message || data?.error;
    const message=typeof detail==='string'?detail.slice(0,300):'代理请求失败';
    const status=data?.upstreamStatus?'DeepSeek HTTP '+data.upstreamStatus:'HTTP '+response.status;
    throw Object.assign(Error(stage+'（'+status+'）'+message),{status:response.status,code:data?.code,detail:message});
  }
  return data;
}
async function establish(endpoint,show){
  const prior=current(endpoint);
  if(prior)return prior;
  show('首次使用或会话到期，正在进行安全验证…');
  const token=await getToken();
  show('验证通过，正在建立会话…');
  let data;
  try{
    data=await post(endpoint+'/session',{turnstileToken:token},null,'建立会话',20000);
  }catch(e){
    // The former Trending Worker checks messages before consuming the token.
    if(e.status===400 && e.detail==='Invalid messages')return {single:token};
    throw e;
  }
  if(typeof data?.sessionToken!=='string'||!data.sessionToken||!(Number(data.expiresAt)>Date.now())){
    throw Error('建立会话失败，Worker 未返回有效会话，请检查部署版本。');
  }
  const item={token:data.sessionToken,expiresAt:Math.min(Number(data.expiresAt),Date.now()+8*3600000)};
  sessions.set(keyFor(endpoint),item);
  try{localStorage.setItem(keyFor(endpoint),JSON.stringify(item));}catch{}
  return item;
}
async function acquire(endpoint,show){
  const existing=current(endpoint);
  if(existing)return existing;
  if(pending.has(endpoint)){
    const item=await pending.get(endpoint);
    if(item.single)throw Error('旧版代理只支持单次验证，请重新点击总结。');
    return item;
  }
  const begin=()=>establish(endpoint,show);
  const promise=globalThis.navigator?.locks?.request
    ? navigator.locks.request(keyFor(endpoint),begin) : begin();
  pending.set(endpoint,promise);
  try{return await promise;}finally{pending.delete(endpoint);}
}
async function complete(value,messages,show=()=>{}){
  const endpoint=normalize(value);
  for(let attempt=0;attempt<2;attempt++){
    const session=await acquire(endpoint,show);
    show(session.single?'代理仅支持单次验证，正在请求 AI…':'会话有效，正在请求 AI…');
    try{
      const body=session.single?{messages,turnstileToken:session.single}:{messages};
      const data=await post(endpoint,body,session.token,'生成总结',90000);
      const content=data?.choices?.[0]?.message?.content||data?.answer||data?.content||data?.result;
      if(typeof content!=='string'||!content.trim())throw Error('AI 返回的正文为空，请重试。');
      return content;
    }catch(e){
      if(session.token && e.status===401 && (e.code==='SESSION_EXPIRED'||e.detail.includes('会话已过期'))){
        forget(endpoint,session.token);
        if(!attempt)continue;
      }
      throw e;
    }
  }
}
async function test(value,show){
  const url=normalize(value);
  await complete(url,[{role:'user',content:'请仅回复连接成功'}],show);
  return current(url)?'连接成功，DeepSeek 已响应。验证会话最长 8 小时。':'连接成功，当前代理仅支持单次验证。';
}
return {defaultProxy,normalize,complete,test};
})();
