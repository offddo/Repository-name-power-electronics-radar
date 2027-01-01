// node tests/ai-session.mjs — use the production client and Worker, with no external calls.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(read('worker.js')).toString('base64'));
const origin='https://offddo.github.io';
const url='https://github-trending.offddo.workers.dev';
const msgs=[{role:'user',content:'summary'}];
const env={DEEPSEEK_API_KEY:'fixture-value',TURNSTILE_SECRET:'local-session-fixture',
  AI_RATE_LIMITER:{limit:async()=>({success:true})}};
let checks=0, completions=0, rejectUpstream=0, reachable=true;
globalThis.fetch=async(address,init)=>{
  if(address==='https://challenges.cloudflare.com/turnstile/v0/siteverify'){
    checks++;
    assert.equal(new URLSearchParams(init.body).get('response'),'test-challenge');
    return Response.json({success:true,hostname:'offddo.github.io'});
  }
  assert.equal(address,'https://api.deepseek.com/chat/completions');
  const body=JSON.parse(init.body);
  assert.equal(body.model,'deepseek-flash');
  assert.equal(body.thinking.type,'disabled');
  completions++;
  if(rejectUpstream)return Response.json({error:{message:'private diagnostic'}},{status:rejectUpstream});
  return Response.json({choices:[{message:{content:'ok'}}]});
};
function call(address,init={},config=env){
  const req=new Request(address,{...init,headers:{Origin:origin,...init.headers}});
  return worker.fetch(req,config);
}
const status=await worker.fetch(new Request(url+'/health'),env);
assert.equal(status.status,200);
assert.equal((await status.json()).ready,true);
assert.equal((await call(url+'/health',{},{})).status,503);
assert.equal((await call(url,{method:'OPTIONS',headers:{Origin:'https://example.org'}})).status,403);
const pre=await call(url,{method:'OPTIONS'});
assert.equal(pre.status,204);
assert.match(pre.headers.get('Access-Control-Allow-Headers'),/Authorization/);
const post=payload=>({method:'POST',body:JSON.stringify(payload)});
assert.equal((await call(url+'/session',post({}))).status,403);
assert.equal((await call(url,post({messages:msgs}))).status,401);
assert.equal((await call(url,post(null))).status,400);
assert.equal((await call(url,post({text:'汉'.repeat(8100)}))).status,413);
assert.equal((await call(url,post({}),{...env,AI_RATE_LIMITER:{limit:async()=>({success:false})}})).status,429);
assert.equal(completions,0);
assert.equal((await call(url,post({messages:msgs,turnstileToken:'test-challenge'}))).status,200);
assert.equal(checks,1);
const storage=new Map();
const raw=read('ai-client.js');
const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const dialog={open:false,querySelector:()=>({})};
let prompts=0;
const turnstile={render:(el,opts)=>{prompts++;queueMicrotask(()=>opts.callback('test-challenge'));return 1;},remove(){}};
function tab(){
  const context=vm.createContext({window:{turnstile},document:{getElementById:()=>dialog},localStorage,
    URL,AbortController,setTimeout,clearTimeout,fetch:async(address,init)=>{
      if(!reachable)throw Error('offline');
      if(new URL(address).hostname==='legacy.example'){
        assert(!init.headers.Authorization);
        if(address.endsWith('/session'))return Response.json({error:'Invalid messages'},{status:400});
        assert.equal(JSON.parse(init.body).turnstileToken,'test-challenge');
        return Response.json({choices:[{message:{content:'legacy'}}]});
      }
      return call(address,init);
    }});
  return vm.runInContext(raw+'\nOffddoAI',context);
}
const a=tab(),b=tab();
assert.equal(a.defaultProxy,url);
assert.throws(()=>a.normalize('http://example.com'));
assert.throws(()=>a.normalize('https://example.com/?key=abc'));
await Promise.all([a.complete(url,msgs),a.complete(url+'/',msgs)]);
assert.equal(prompts,1);
assert.equal(checks,2);
assert.equal(await b.complete(url+'/session',msgs),'ok');
assert.equal(checks,2);
const cached=JSON.parse([...storage.values()][0]);
assert(Math.abs(cached.expiresAt-Date.now()-28800000)<5000);
rejectUpstream=401;
await assert.rejects(b.complete(url,msgs),/DeepSeek HTTP 401/);
assert.equal(prompts,1);
rejectUpstream=402;
await assert.rejects(b.complete(url,msgs),/余额/);
rejectUpstream=0;
assert.equal(await b.complete('https://legacy.example',msgs),'legacy');
assert.equal(prompts,2);
env.TURNSTILE_SECRET='rotated-test-setting';
assert.equal(await a.complete(url,msgs),'ok');
assert.equal(prompts,3);
assert.equal(await b.complete(url,msgs),'ok');
assert.equal(prompts,3);
reachable=false;
await assert.rejects(a.complete(url,msgs),/无法连接/);
assert.equal(prompts,3);
const html=read('index.html'),sw=read('sw.js');
for(const id of ['verify','turnstileWidget'])assert.ok(html.includes('id="'+id+'"'));
const entry=html.includes('scripts/project-radar.js')?'scripts/project-radar.js':'trending.js';
assert(html.indexOf('./ai-client.js')<html.indexOf('./'+entry));
for(const asset of ['ai-client.js',entry]){
  const path=html.slice(html.indexOf('./'+asset)).split('"')[0];
  assert(sw.includes(path));
}
console.log('AI contracts OK: readiness, CORS, limits, legacy, 8h reuse, parallel calls, expiry, provider failures, cache.');
