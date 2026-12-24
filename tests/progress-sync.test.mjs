import test from 'node:test';
import assert from 'node:assert/strict';
import {applyAnswerUpdate,createProgressService} from '../mova-progress-service.mjs';
import {spanishProgress,isSpanishTask} from '../mova-spanish-lesson-state.mjs';
import {taskKey} from '../mova-spanish-lesson-rules.mjs';

const at=n=>new Date(1000*n).toISOString();
const pos=(n,day=1,block='exercises:1')=>({day,block,saved_at:at(n)});
const row=p=>({user_id:'qa',course_id:'mx',kind:'resume',item:'location',day:p.day,payload:p});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(t,save=async()=>({error:null})){
 const oldWindow=globalThis.window,oldStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const records=new Map(),calls=[];
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)}});
 globalThis.window={MovaLearningStore:{create:()=>({
  async save(kind,value){calls.push([kind,value]);return save(value)},
  async readAll(){return {error:Error('offline')}}
 })}};
 t.after(()=>{
  if(oldStorage)Object.defineProperty(globalThis,'localStorage',oldStorage);else delete globalThis.localStorage;
  if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;
 });
 const context={currentUser:'qa'};
 return {context,calls,service:createProgressService(context)};
}

test('resume picks the latest valid position for the learner and course without consulting local storage in review',async t=>{
 const {service}=fixture(t);
 service.cache('qa','mx',pos(4));
 const rows=[row(pos(3)),row(pos(6,72)),{...row(pos(9)),user_id:'other'},{...row(pos(9)),course_id:'other'},
  {...row(pos(9)),day:2},row({...pos(9),saved_at:'bad'}),{...row(pos(10)),kind:'draft'}];
 const accept=p=>p.day<=2;
 assert.deepEqual(service.resolve('qa','mx',rows,{accept}),pos(4));
 assert.deepEqual(service.resolve('qa','mx',rows,{accept,includeLocal:false}),pos(3));
 assert.deepEqual(service.resolve('qa','mx',[...rows,row(pos(7,2))],{accept}),pos(7,2));
 assert.deepEqual(await service.load('qa','mx'),pos(4));
 assert.equal(service.read('qa','es'),null);
 assert.equal(service.cache('qa','mx',pos(2)),false);
 assert.equal(service.read('qa','mx').saved_at,at(4));
});

test('rapid navigation writes in order and a slow completion cannot rewind the local position',async t=>{
 let release;
 const {service,calls}=fixture(t,record=>record.payload.saved_at===at(1)
  ?new Promise(resolve=>{release=resolve}):{error:null});
 const first=service.save('qa','mx',pos(1));
 await tick();
 const second=service.save('qa','mx',pos(2,2));
 const third=service.save('qa','mx',pos(3,3));
 assert.deepEqual(service.read('qa','mx'),pos(3,3));
 assert.equal(calls.length,1);
 release({error:null});
 await Promise.all([first,second,third]);
 assert.deepEqual(calls.map(([,r])=>r.day),[1,3]);
 const [kind,last]=calls.at(-1);
 assert.equal(kind,'artifacts');
 assert.equal(last.kind,'resume');assert.equal(last.item,'location');
 assert.deepEqual(last.payload,pos(3,3));
 assert.equal(await service.save('qa','mx',pos(2,2)),false);
 assert.equal(calls.length,2);
});

test('resume recovers after a write failure and excludes pending work from a previous account',async t=>{
 let fail=true;
 const {service,context,calls}=fixture(t,()=>({error:fail?Error('offline'):null}));
 await assert.rejects(service.save('qa','ru',pos(10,2,'4')),/offline/);
 assert.equal(service.read('qa','ru').block,'4');
 fail=false;
 assert.equal(await service.save('qa','ru',pos(11,3,null)),true);
 const pending=service.save('qa','es',pos(12,1,'page:7'));
 context.currentUser='other';
 assert.equal(await pending,false);
 assert.equal(service.read('qa','es'),null);
 assert.equal(calls.length,2);
});

test('server events respect course, identity, task range and answer ordering',()=>{
 const answers=new Map();
 const scope={userId:'qa',courseId:'es',accept:isSpanishTask};
 const update=(patch={})=>applyAnswerUpdate(answers,{user_id:'qa',course_id:'es',day:1,task:0,correct:false,updated_at:at(5),...patch},scope);
 for(const wrong of [{user_id:'other'},{course_id:'mx'},{task:17},{task:1000},{task:1006},{day:30,task:1001},{day:31},{correct:'true'}])assert.equal(update(wrong),false);
 assert.equal(update(),true);
 assert.equal(update({updated_at:at(4),correct:true}),false);
 assert.equal(update({updated_at:at(7),correct:true}),true);
 assert.equal(update({updated_at:at(8)}),false);
 assert.equal(answers.get('1:0').correct,true);
 assert.equal(update({task:1001,correct:true}),true);
});

test('course totals count actual Spanish rounds once and preserve the single-round exam',()=>{
 const answers=new Map([['1:1000',{correct:true}],['1:99999',{correct:true}],['30:1001',{correct:true}]]);
 for(let i=0;i<17;i++)for(let j=0;j<6;j++)answers.set('1:'+taskKey(1,i,j),{correct:true});
 answers.set('30:37',{correct:true});
 const state=spanishProgress(answers,[{day:1},{day:30}]);
 assert.equal(state.done,103);assert.equal(state.total,140);assert.equal(state.next,30);
 assert.equal(state.lessons.get(1).finished,true);
 assert.equal(state.lessons.get(30).done,1);
});
