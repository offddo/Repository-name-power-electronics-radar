// Run the production entry scripts with isolated, in-memory UI fixtures.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync('index.html','utf8');
const read = file => fs.readFileSync(file, 'utf8');
const storage = new Map([['power-radar-study-v1',JSON.stringify({stage:'grid',grid0:true})]]);
const el = (dataset={})=>({
  attributes:{}, dataset, style:{}, children:[], classList:{toggle(){}},
  focus(){}, scrollIntoView(){}, appendChild(node){this.children.push(node);},
  setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return this.attributes[k];},
  querySelector(k){return this[k] ||= el();}, querySelectorAll(){return [];}
});
const panels = [...html.matchAll(/data-lab="(\w+)"/g)].map(m=>el({lab:m[1]}));
const mobileTabs=['learn','repos','news','me'].map(screenLink=>el({screenLink}));
const viewport={matches:true,addEventListener(k,h){this.change=h}};
const tabs = ['power','projects'].map(radarView=>el({radarView}));
const ids=Object.fromEntries([...html.matchAll(/ id="(.*?)"/g)].map(m=>[m[1],el()]));
ids.studyGuide.querySelectorAll = name=>name==='[data-lab]'?panels:[];
const ctx=vm.createContext({
  document:{body:{dataset:{}},getElementById(id){assert.ok(ids[id],id);return ids[id];},createElement:()=>el(),
    querySelector:()=>null,querySelectorAll:s=>s==='[data-radar-view]'?tabs:s==='[data-screen-link]'?mobileTabs:[]},
  window:{scrollTo(){},scrollY:0,matchMedia:()=>viewport,addEventListener(){}},clearTimeout(){},setTimeout(){},history:{replaceState(){}},URL,URLSearchParams,console,
  location:{href:'https://example.com/?view=projects&panel=reading',search:'?view=projects&panel=reading'},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  fetch:async url=>({ok:true,json:async()=>JSON.parse(read(url.split('?')[0]))})
});
vm.runInContext(read('ai-client.js'),ctx);
for (const file of ['study','lab','project-radar'])vm.runInContext(read('scripts/'+file+'.js'),ctx);
vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);
setImmediate(()=>{
  assert.equal(ids.projectRadarView.hidden,false);
  assert.match(ids.projectGrid.innerHTML,/project-card/);
  assert.equal(ids.labReading.hidden,false);
  assert.equal(ids.studyProgress.value,1);
  assert.match(ids.labCommand.textContent,/grid/);
  assert.equal(ids.mitSpecs.children.length,5);
  const change=id=>ids.studyTabs.onclick({target:{closest:()=>el({stage:id})}});
  const input=ids.mitSpecs.children[0].input;
  input.value='0.43';input.oninput();
  assert.equal(ids.mitSpecs.children[0].output.textContent,'超限');
  panels.find(b=>b.dataset.lab==='sim').onclick();
  assert.equal(ids.labReading.hidden,true);
  for(const stage of ['buck','control','pwm','loss','llc','grid']){
    change(stage);
    assert.equal(ids.labSim.hidden,false);
    assert(fs.existsSync(ids.labFile.href));
    assert(ids.labSources.innerHTML.includes('https://'));
    assert.equal(ids.stageNotes.value,'');
    ids.stageNotes.oninput({target:{value:stage+' data'}});
  }
  change('control');
  assert.equal(ids.stageNotes.value,'control data');
  assert.equal(JSON.parse(storage.get('power-radar-notebook-v1')).values.dc,'0.43');
  assert.equal(JSON.parse(storage.get('power-radar-study-v1')).grid0,true);
  ids.projectSearch.value='buck';
  ids.projectSearch.oninput({target:ids.projectSearch});
  assert.equal(ids.clearProjectSearch.hidden,false);
  ids.clearProjectSearch.onclick();
  assert.equal(ids.projectSearch.value,'');
  assert.equal(ids.clearProjectSearch.hidden,true);
  assert.equal(ids.taskHeading.textContent,'验收清单');
  assert.equal(ctx.document.body.dataset.screen,'learn');
  ids.stageMenu.onclick();
  assert.equal(ids.stageMenu.attributes['aria-expanded'],'true');
  change('buck');
  assert.equal(ids.stageMenu.attributes['aria-expanded'],'false');
  assert.match(ids.studySteps.innerHTML,/equations/);
  assert.match(ids.stageName.textContent,/Buck/);
  assert.ok(ids.studyIntro.textContent.includes('330\u00a0μH'));
  assert.ok(ids.studyIntro.textContent.includes('100\u00a0μF'));
  assert.equal(ids.projectHeading.textContent,'开源项目');
  mobileTabs[1].onclick();
  assert.equal(ctx.document.body.dataset.screen,'repos');
  mobileTabs[2].onclick();
  assert.equal(ids.powerRadarView.hidden,false);
  assert.match(ids.allCount.textContent,/已显示/);
  ids.allFeed.onclick();
  assert.match(ids.all.innerHTML,/feed-details/);
  vm.runInContext("changeBookmark(String(DATA.events[0].link||DATA.events[0].id),{})",ctx);
  assert.match(ids.readingList.innerHTML,/later-item/);
  vm.runInContext("changeBookmark(bookmarks[0].key,{})",ctx);
  assert.equal(JSON.parse(storage.get('power-radar-later-v1')).length,0);
  mobileTabs[3].onclick();
  assert.equal(ctx.document.body.dataset.screen,'me');
  ids.openNotes.onclick();
  assert.equal(ids.labNotes.hidden,false);
  assert.equal(ctx.document.body.dataset.screen,'learn');
  assert.equal(ids.projectRadarView.hidden,false);
  viewport.matches=false;
  viewport.change();
  assert.equal(ids.projectHeading.textContent,'变换器与控制实验室');
  assert.equal(ctx.document.body.dataset.screen,undefined);
  tabs[0].onclick();
  assert.equal(tabs[0].attributes['aria-pressed'],'true');
  assert.equal(ids.projectRadarView.hidden,true);
  assert.equal(ids.powerRadarView.hidden,false);
  console.log('Verified all six labs, notes, numeric checks and module switching.');
});
