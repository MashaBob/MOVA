import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createSpanishNavigation } from '../mova-spanish-navigation.mjs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
function fixture(){
 const attrs=()=>new Map();
 function element(tag){
  return {tagName:tag.toUpperCase(),style:{},dataset:{},children:[],attributes:attrs(),isConnected:true,textContent:'',
   append(...children){for(const node of children){this.children.push(node);node.parentElement=this}},
   before(node){this.preceding=node},
   setAttribute(key,value){this.attributes.set(key,value)},
   getAttribute(key){return this.attributes.get(key)||null},
   querySelectorAll(){return this.children.filter(n=>n.tagName==='BUTTON')},
   classList:{add(){}}};
 }
 const doc={createElement:element};
 const window={addEventListener(){},removeEventListener(){}};
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 runInNewContext(read('mova-lesson-core.js'),{window,document:doc,localStorage:storage,console});
 return {core:window.MovaLessonCore,window,doc,storage,data,element};
}

test('section progress supports old numbered Russian/Spanish IDs and universal named groups without renumbering',()=>{
 const {core}=fixture();
 for(const keys of [[0,1,2],['grammar','exercises','audio']]){
  const state=core.createSectionProgress(()=>keys);
  state.merge([String(keys[0]),keys[0],null,false,'unknown',99]);
  assert.equal(state.snapshot().count,1);
  assert.equal(state.snapshot().total,3);
  assert.equal(state.mark(keys[1]),true);
  assert.equal(state.mark(keys[1]),false);
  assert.deepEqual(Array.from(state.values()),keys.slice(0,2));
  assert.equal(state.mark('missing'),false);
 }
});

test('one section meter and button contract renders correct states for all courses',()=>{
 const {core,element}=fixture();
 for(const [keys,heading,suffix] of [
  [[0,1],'Прогресс разделов · ',''],
  [[0,1],'Progreso de secciones · ',' vistas'],
  [['grammar','audio'],'Progreso de secciones · ',' vistas']
 ]){
  const progress=core.createSectionProgress(()=>keys),meter=core.createSectionMeter({heading,suffix});
  const first=element('button'),second=element('button');
  progress.mark(keys[0]);meter.update(progress);
  assert.equal(meter.label.textContent,heading+'1/2'+suffix);
  assert.equal(meter.root.children[1].children[0].style.width,'50%');
  core.renderSectionButton(first,{label:'First',viewed:progress.has(keys[0]),active:false});
  core.renderSectionButton(second,{label:'Next',viewed:progress.has(keys[1]),active:true});
  assert.equal(first.textContent,'✓ First');
  assert.equal(second.textContent,'○ Next');
  assert.equal(second.getAttribute('aria-current'),'step');
  assert.equal(first.getAttribute('aria-current'),'false');
  progress.mark(keys[1]);meter.update(progress);
  assert.equal(meter.root.children[1].children[0].style.width,'100%');
 }
});

test('section progress dynamically handles Russian sections appended after initial setup',()=>{
 const {core}=fixture(),keys=[];
 const state=core.createSectionProgress(()=>keys);
 assert.equal(state.snapshot().percent,0);
 keys.push(0,1);state.merge(['0','1','2']);
 assert.deepEqual(Array.from(state.values()),[0,1]);
 keys.push(2);assert.equal(state.snapshot().total,3);
 assert.equal(state.mark(2),true);assert.equal(state.snapshot().percent,100);
});

test('shared section database adapter preserves user/course/day and old section identity',async()=>{
 const {core}=fixture(),calls=[];
 const client={from(table){calls.push(['table',table]);return {
  select(column){calls.push(['select',column]);return this},
  eq(k,v){calls.push([k,v]);return this},
  upsert(row,options){calls.push(['upsert',row,options]);return Promise.resolve({error:null})}
 }}};
 for(const [courseId,key] of [['legacy-ru',3],['legacy-es',3],['mexico','exercises']]){
  calls.length=0;
  await core.readSectionViews(client,{userId:'learner',courseId,day:4});
  assert.deepEqual(calls,[['table','mova_section_progress'],['select','section_key'],['user_id','learner'],['course_id',courseId],['day',4]]);
  await core.saveSectionView(client,{userId:'learner',courseId,day:4,key});
  assert.equal(calls[5][1],'mova_section_progress');
  const [,row,options]=calls[6];
  assert.equal(row.user_id,'learner');assert.equal(row.course_id,courseId);assert.equal(row.day,4);
  assert.equal(row.section_key,String(key));assert.equal(options.onConflict,'user_id,course_id,day,section_key');
  assert.ok(Number.isFinite(Date.parse(row.viewed_at)));
 }
});

test('Spanish navigation uses the common controls, restores saved views, and ignores stale clicks',()=>{
 const f=fixture(),oldWindow=globalThis.window,oldStorage=globalThis.localStorage;
 globalThis.window=f.window;globalThis.localStorage=f.storage;
 try{
  f.storage.setItem('mova-section-progress:student:es:4',JSON.stringify({0:true,2:true,999:true}));
  const menu=f.element('nav'),pages=Array.from({length:4},()=>f.element('section'));let selected=0,live=true,starts=0;
  const page=createSpanishNavigation({pages,menu,button:(p,t,click)=>{const b=f.element('button');b.textContent=t;b.onclick=click;p.append(b);return b},day:4,review:false,isCurrent:()=>live,getSelectedPage:()=>selected,setSelectedPage:n=>selected=n,isPracticeReady:()=>true,startPractice:()=>starts++});
  assert.equal(menu.preceding.children[0].textContent,'Progreso de secciones · 2/4 vistas');
  page(3);
  assert.equal(selected,3);assert.equal(starts,1);assert.equal(pages[3].hidden,false);assert.equal(pages[0].hidden,true);
  assert.equal(menu.children[3].getAttribute('aria-current'),'step');
  assert.deepEqual(JSON.parse(f.storage.getItem('mova-section-progress:student:es:4')),{0:true,2:true,3:true});
  live=false;page(1);assert.equal(selected,3);
 }finally{globalThis.window=oldWindow;globalThis.localStorage=oldStorage}
});

test('all four runtime paths delegate section rendering and persistence to the common core',()=>{
 for(const path of ['mova-lesson-core.js','mova-day1-expanded.js','mova-spanish-navigation.mjs','mova-universal-courses.mjs']){
  const source=read(path);
  for(const name of ['createSectionProgress','createSectionMeter','renderSectionButton','readSectionViews','saveSectionView'])assert.ok(source.includes(name),path+' missing '+name);
  if(path!=='mova-lesson-core.js')assert.doesNotMatch(source,/\.from\(['"]mova_section_progress['"]\)/);
 }
 assert.match(read('mova-universal-courses.mjs'),/onGroupActivated\(group\)/);
 assert.match(read('mova-universal-courses.mjs'),/if\(personal\)\{\s*sectionProgress\.mark\(group\)/);
});
