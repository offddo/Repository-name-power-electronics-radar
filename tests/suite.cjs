// Run from the repository root with node tests/suite.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(name,'utf8');
const html = read('index.html'), css = read('suite.css');
const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), m=>m[1]);
assert.equal(ids.length, new Set(ids).size);
assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
assert.equal((html.match(/name="theme-color"/g)||[]).length,2);
assert.ok(!ids.includes('themeToggle'));
for (const name of ['github-trending','Repository-name-power-electronics-radar']) {
  assert.ok(html.includes('https://offddo.github.io/'+name+'/'));
}
// A secondary link in the personal panel does not replace the global switcher.
const switcher = html.match(/<nav class="sites"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
assert.ok(switcher.includes('href="https://offddo.github.io/github-trending/"'));
assert.equal((switcher.match(/<a /g)||[]).length,2);
const mobile = read('assets/mobile.css');
assert.doesNotMatch(mobile,/\.sites(?:\s+a(?::not\(\[aria-current\]\))?)?\s*\{[^}]*display\s*:\s*none/i,
  'Mobile must keep both site links visible');
for (const file of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(\.\/[^"]+)"/g)) {
  assert.ok(read('sw.js').includes(file[1]),file[1]);
  const path=file[1].split('?')[0];
  assert.ok(fs.existsSync(path),path);
  if(path.endsWith('.css')){
    const styles = read(path);
    assert.equal(styles.split('{').length,styles.split('}').length,path);
  }
}
assert.ok(css.includes('prefers-color-scheme:dark'));
assert.ok(css.includes('--bg:#0d1117'));
const radar = ids.includes('projectRadarView');
const settings = new Map();
const ui=Object.fromEntries(ids.map(id=>[id,{
  showModal(){this.open=true},close(){this.open=false;this.onclose?.()},
  setAttribute(name,value){this[name]=value},focus(){this.focused=true},scrollIntoView(){}
}]));
const events={};
const fake = {
  localStorage:{getItem:k=>settings.get(k), setItem:(k,v)=>settings.set(k,v),removeItem:k=>settings.delete(k)},
  document:{getElementById:id=>ui[id],body:{dataset:{}},addEventListener(){}},
  window:{addEventListener:(k,h)=>events[k]=h,scrollY:0},
  OffddoAI:{defaultProxy:'https://example.org',normalize:v=>v,test:async()=>'ok'}
};
vm.runInNewContext(read('suite.js'),fake);
ui.settingsToggle.onclick();
assert.equal(ui.settingsPanel.open,true);
ui.proxyUrl.value='https://example.net';
ui.saveProxyBtn.onclick();
assert.equal(settings.get(radar?'project-radar-worker-url':'deepseek-proxy-url'),'https://example.net');
ui.clearKeyBtn.onclick();
assert.equal(ui.proxyUrl.value,'https://example.org');
ui.closeSettingsPanelBtn.onclick();
assert.equal(ui.settingsToggle['aria-expanded'],'false');
ui.findInList.onclick();
assert.ok(ui[radar?'projectSearch':'searchBox'].focused);
if(radar){
  ui.projectRadarView.hidden=true;
  ui.findInList.onclick();
  assert.ok(ui.q.focused);
}
fake.window.scrollY=800;
events.scroll();
assert.equal(ui[radar?'backToTop':'backTop'].hidden,false);
console.log('Suite controls, cache and theme checks passed.');

// An installed radar must revalidate HTML, including the URL used by Trending.
// Varying the URL must not turn off offline fallback or intercept the sibling app.
async function navigationChecks(){
  const listeners={}, scope='https://offddo.github.io/Repository-name-power-electronics-radar/';
  const self={registration:{scope},addEventListener:(k,f)=>listeners[k]=f};
  let offline=false;
  const fetch=async(req,options)=>{
    if(offline)throw Error('offline');
    return {ok:false, policy:options?.cache??req.cache};
  };
  const caches={match:async key=>key==='./index.html'?'offline-shell':undefined};
  vm.runInNewContext(read('sw.js'),{self,caches,fetch,location:new URL(scope),URL});
  const navigate=(url,cache='default')=>{
    let response;
    listeners.fetch({request:{url,method:'GET',mode:'navigate',cache},respondWith(p){response=p}});
    return response;
  };
  for(const path of ['', '?view=projects','?view=projects&tab=learn']){
    assert.equal((await navigate(scope+path)).policy,'no-cache','check the current site switcher on navigation');
  }
  assert.equal((await navigate(scope,'reload')).policy,'reload');
  assert.equal(navigate('https://offddo.github.io/github-trending/'),undefined);
  offline=true;
  assert.equal(await navigate(scope+'?view=projects'),'offline-shell');
}
navigationChecks().catch(e=>{console.error(e);process.exitCode=1});
