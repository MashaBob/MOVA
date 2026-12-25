import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {renderDialogueWorld} from '../mova-dialogue-world.mjs';

function fixture(){
 const observers=new Set(),window=new EventTarget();
 function node(tag){
  return {
   tag,style:{},dataset:{},children:[],textContent:'',isConnected:true,
   append(...children){this.children.push(...children)},
   detach(){this.isConnected=false;this.children.forEach(child=>child.detach())},
   replaceChildren(){this.children.forEach(child=>child.detach());this.children=[]},
   closest(){return this.hidden?this:null},
   setAttribute(key,value){this[key]=value},
   click(){if(!this.disabled)return this.onclick()},
   find(text){return this.children.find(n=>n.textContent===text)||this.children.map(n=>n.find(text)).find(Boolean)},
   querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tag===tag?[n]:[]),...n.querySelectorAll(tag)])}
  };
 }
 class MutationObserver{
  constructor(fn){this.fn=fn}
  observe(){observers.add(this.fn)}
  disconnect(){observers.delete(this.fn)}
 }
 const local=new Map(),storage={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)};
 const sandbox={window,document:{createElement:node,body:node('body')},MutationObserver,localStorage:storage};
 for(const file of ['mova-lesson-core.js','mova-special-exercises.js'])
  runInNewContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),sandbox);
 return {window,root:node('section'),special:window.MovaSpecialExercises,local,notify:()=>observers.forEach(fn=>fn())};
}

test('mission choices honor the authored index, serialize attempts and ignore detached controls',async()=>{
 const {special,root}=fixture();
 let release,writes=0,advances=0;
 const {submit}=special.missionChoices(root,{
  options:['a','a','b'],correct:1,shuffle:ids=>ids.reverse(),
  onSave:()=>{writes++;return new Promise(resolve=>{release=resolve})},
  onAdvance:()=>advances++
 });
 const buttons=root.querySelectorAll('button');
 await buttons[2].click();
 assert.equal(writes,0);
 const save=buttons[1].click();
 await submit(1);
 assert.equal(writes,1);
 assert.ok(buttons.every(b=>b.disabled));
 release(false);await save;
 assert.equal(advances,0);
 assert.ok(buttons.every(b=>!b.disabled));
 const retry=buttons[1].click();
 root.replaceChildren();
 release(true);await retry;await submit(1);
 assert.equal(writes,2);
 assert.equal(advances,0);
});

test('Russian World waits for Continue, persists the numbered step and supports replay',async()=>{
 const {special,root,local}=fixture();
 let done=0;
 const sc=['Кафе','☕','',[
  ['Что будете?','¿Qué desea?',['Чай','Улица'],0],
  ['Ещё?','¿Más?',['Улица','Нет'],1]
 ]];
 const key='mova-day22-world-0';
 special.worldScene(root,{sc,key,markDone:()=>done++});
 await root.find('Улица').click();
 assert.ok(root.find('Inténtalo otra vez'));
 await root.find('Чай').click();
 assert.equal(local.get(key),undefined);
 await root.find('Continuar →').click();
 assert.equal(local.get(key),'1');
 await root.find('Нет').click();
 await root.find('Continuar →').click();
 assert.equal(local.get(key),'2');assert.equal(done,1);
 root.find('Repetir').click();
 assert.equal(local.get(key),'0');assert.ok(root.find('Чай'));
});

test('dialogue checkpoints survive failed saves and final scores can retry separately',async t=>{
 const {window,root}=fixture();
 const previous=globalThis.window;
 globalThis.window=window;
 t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous});
 const snapshots=[];
 let scores=0,attempt=0;
 renderDialogueWorld(root,{
  dialogues:[['one','two','three','four'],['five','six']],
  title:'Test',audio(){},isCurrent:()=>true,
  save:p=>{if(!attempt++)throw Error('offline');snapshots.push({...p})},
  record:n=>{assert.equal(n,2);return ++scores>1}
 });
 await root.find('two').click();
 assert.equal(snapshots.length,0);
 await root.find('two').click();
 assert.deepEqual(snapshots,[{scene:0,turn:2}]);
 await root.find('four').click();
 await root.find('six').click();
 assert.deepEqual(snapshots.slice(1),[{scene:1,turn:0},{scene:2,turn:0}]);
 assert.equal(scores,1);
 assert.equal(root.find('Volver a empezar').disabled,true);
 await root.find('Reintentar guardar').click();
 assert.equal(scores,2);
 await root.find('Volver a empezar').click();
 assert.deepEqual(snapshots.at(-1),{scene:0,turn:0});
 assert.ok(root.find('two'));
});

test('speech controls cancel stale events across stop, navigation and account changes',()=>{
 const {window,root,special,notify}=fixture();
 let recognition,aborts=0;
 window.SpeechRecognition=class{
  start(){recognition=this}
  abort(){aborts++}
 };
 const results=[];
 special.speechControls(root,{locale:'es-MX',status:{},onResult:r=>results.push(r.transcript)});
 const start=root.find('🎙 Hablar');
 start.click();assert.equal(recognition.lang,'es-MX');
 const stale=recognition.onresult,event={results:[[{transcript:'hola'}]]};
 root.find('Detener').click();start.click();
 stale(event);
 assert.deepEqual(results,[]);
 recognition.onresult(event);
 assert.deepEqual(results,['hola']);
 start.click();root.hidden=true;notify();
 assert.equal(aborts,3);
 root.hidden=false;start.click();
 window.dispatchEvent(new Event('mova-nika-account-change'));
 assert.equal(aborts,4);
 assert.equal(start.disabled,false);
});

test('review and hidden NIKA missions cannot mark progress or start a stale session',()=>{
 const {window,root,special}=fixture();
 let controller,marks=0;
 window.MovaNikaVoice={mount:c=>{controller=c}};
 special.conversation(root,{readOnly:true,onComplete:()=>marks++});
 assert.equal(controller.readOnly,true);
 controller.onComplete();
 special.conversation(root,{minimumTurns:3,onComplete:()=>marks++});
 root.hidden=true;controller.onComplete();
 assert.equal(controller.isCurrent(),false);
 root.hidden=false;controller.onComplete();
 root.detach();controller.onComplete();
 assert.equal(marks,1);
});

test('the 38-question finals use per-question weighting and recheck all certificate conditions',()=>{
 const {window,special}=fixture();
 window.movaCertificateIdentity={id:'learner'};
 let written=0,oral=false,prior=true,current=true;
 const makeExam=readOnly=>special.finalExam({
  accountId:'learner',readOnly,
  blocks:()=>[12,10,8,8].map((total,i)=>({total,correct:i===3?written:total})),
  oralPassed:()=>oral,previousDaysComplete:()=>prior,isCurrent:()=>current
 });
 const exam=makeExam(false);
 assert.equal(exam.report().total,38);
 assert.equal(exam.report().percent,79);
 oral=true;assert.equal(exam.eligible(79),false);
 written=1;assert.equal(exam.report().percent,82);
 assert.ok(exam.eligible(82));
 assert.equal(makeExam(true).eligible(82),false);
 oral=false;assert.equal(exam.eligible(82),false);
 oral=true;prior=false;assert.equal(exam.eligible(82),false);
 prior=true;current=false;assert.equal(exam.eligible(82),false);
 current=true;written=2;assert.equal(exam.eligible(82),false);
 window.movaCertificateIdentity.id='other';
 assert.equal(exam.eligible(exam.report().percent),false);
 assert.equal(special.examScore([{total:0,correct:1}]).percent,0);
});

test('each Russian World conversation uses its own role, opening question and task ID',()=>{
 const {window,root}=fixture();
 const load=name=>runInNewContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),{window});
 load('mova-russian-lesson-setup.js');
 const {e,b}=window.MovaLessonCore;
 let mount,count=0;
 window.MovaNikaVoice={mount:options=>{mount=options}};
 for(const day of [22,23,24,25,26,28]){
  load('content/ru/day'+day+'.js');
  const {hotelScenes,tasks}=window.MovaRussianData[day];
  hotelScenes.forEach((scene,k)=>{
   const i=(day===28?1:31)+k*2,marks=[];
   assert.equal(tasks[i][1],'nika');
   window.MovaRussianLessonSetup.renderWorldNika({
    p:root,root,e,b,mark:index=>marks.push(index),i,scene,showHelp:day===28
   });
   assert.equal(mount.minimumTurns,3);
   assert.ok(mount.instructions.includes(scene[2]));
   assert.ok(mount.firstPrompt.includes(scene[3][0][0]));
   mount.onComplete();
   assert.deepEqual(marks,[i]);
   count++;
  });
 }
 assert.equal(count,22);
});
