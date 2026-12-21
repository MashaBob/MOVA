import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgressService} from '../mova-progress-service.mjs';
test('offline game and checkpoint recover only for owning account',async()=>{
 const data=new Map(),writes=[];let offline=true;
 globalThis.localStorage={get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 globalThis.window={MovaLearningStore:{create:()=>({save:async(_,row)=>{if(offline)return {error:new Error('offline')};writes.push(row);return {error:null}}})}};
 const context={currentUser:'a'},service=createProgressService(context);
 const p={day:2,block:'exercises:5',saved_at:'2026-12-18T12:00:00Z'};
 await assert.rejects(service.save('a','course',p));
 await assert.rejects(service.saveDraft('a','course',2,'memory',{state:{matched:[1]},saved_at:p.saved_at},'game'));
 offline=false;context.currentUser='b';await createProgressService(context).recoverDrafts();assert.equal(writes.length,0);
 context.currentUser='a';await createProgressService(context).recoverDrafts();assert.equal(writes.length,2);assert.ok(writes.every(x=>x.user_id==='a'));assert.equal(writes.find(x=>x.kind==='resume').payload.block,p.block);
});
