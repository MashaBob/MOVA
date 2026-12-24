import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function fixture(options={}){
 let observer,timeout,ms,recorder;
 const calls={requests:0,stops:0,tracks:0,urls:0,revoked:[],blobs:[]};
 const window=new EventTarget();
 window.movaVoiceAccount=()=>window.account;
 window.account='qa';
 function node(tag){
  return {tagName:tag.toUpperCase(),children:[],isConnected:true,append(n){this.children.push(n)},
   removeAttribute(key){delete this[key]},setAttribute(k,v){this[k]=v},click(){if(!this.disabled)return this.onclick()}};
 }
 const mic={getTracks:()=>[{stop(){calls.tracks++}}]};
 class MediaRecorder{
  constructor(){recorder=this;this.mimeType='audio/mp4'}
  start(){this.state='recording'}
  stop(){
   calls.stops++;
   this.state='inactive';
   this.ondataavailable({data:new Blob([options.audio??'sample'])});
   queueMicrotask(this.onstop);
  }
 }
 const sandbox={
  window,Blob,MediaRecorder,document:{createElement:node,body:node('body')},
  navigator:{mediaDevices:{async getUserMedia(){calls.requests++;return options.permission?options.permission():mic}}},
  MutationObserver:class{constructor(f){observer=f}observe(){}disconnect(){}},
  URL:{createObjectURL:()=> 'blob:'+ ++calls.urls,revokeObjectURL:url=>calls.revoked.push(url)},
  setTimeout(fn,delay){timeout=fn;ms=delay;return 1},clearTimeout(){timeout=null}
 };
 for(const name of ['mova-lesson-core.js','mova-special-exercises.js'])
  runInNewContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),sandbox);
 const parent=node('section');
 window.MovaSpecialExercises.recording(parent,{
  download:true,filename:'mova-dia1',maxMs:options.maxMs,
  onComplete:async blob=>{calls.blobs.push(blob);return options.save?.(blob)},
  labels:{saved:'saved',error:'error',empty:'empty',denied:'denied'}
 });
 const [status,player,link,start,stop]=parent.children;
 return {window,calls,mic,status,player,link,start,stop,
  deadline:()=>ms,expire:()=>timeout(),error:()=>recorder.onerror(),
  unmount(){parent.isConnected=false;observer()}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('recording shares one start, stop and playback and preserves day one download settings',async()=>{
 const f=fixture({maxMs:120000});
 assert.ok(f.stop.disabled&&f.link.hidden);
 await Promise.all([f.start.click(),f.start.click()]);
 assert.equal(f.calls.requests,1);
 assert.equal(f.deadline(),120000);
 f.stop.click();f.stop.click();await tick();
 assert.equal(f.calls.stops,1);assert.equal(f.calls.tracks,1);
 assert.equal(f.calls.blobs.length,1);assert.equal(await f.calls.blobs[0].text(),'sample');
 assert.equal(f.player.src,f.link.href);assert.match(f.link.download,/^mova-dia1-\d+\.m4a$/);
 assert.ok(!f.start.disabled&&f.stop.disabled&&!f.link.hidden);
 await f.start.click();f.expire();await tick();
 assert.deepEqual(f.calls.revoked,['blob:1']);
 f.unmount();assert.deepEqual(f.calls.revoked,['blob:1','blob:2']);
});

test('recording does not mark empty input, recorder errors or denied permission as completed',async()=>{
 const empty=fixture({audio:''});
 await empty.start.click();empty.stop.click();await tick();
 assert.equal(empty.status.textContent,'empty');assert.equal(empty.calls.blobs.length,0);
 const denied=fixture({permission:async()=>{throw Error('denied')}});
 await denied.start.click();assert.equal(denied.status.textContent,'denied');assert.equal(denied.start.disabled,false);
 const broken=fixture();await broken.start.click();broken.error();await tick();
 assert.equal(broken.calls.tracks,1);assert.equal(broken.calls.blobs.length,0);assert.ok(!broken.start.disabled);
});

test('a late permission grant or account switch releases the microphone without saving',async()=>{
 let allow;
 const f=fixture({permission:()=>new Promise(resolve=>{allow=resolve})});
 const opening=f.start.click();
 f.unmount();allow(f.mic);await opening;
 assert.equal(f.calls.tracks,1);assert.equal(f.calls.blobs.length,0);
 for(const event of ['mova-nika-account-change','pagehide']){
  const g=fixture();await g.start.click();
  g.window.dispatchEvent(new Event(event));await tick();
  assert.equal(g.calls.tracks,1);assert.equal(g.calls.blobs.length,0);assert.equal(g.calls.urls,0);
 }
 const g=fixture();await g.start.click();g.window.account='other';g.stop.click();await tick();
 assert.equal(g.calls.blobs.length,0);
});

test('the recorder waits for persistence, then accepts another take after an upload error',async()=>{
 let rejectUpload;
 const f=fixture({save:()=>new Promise((resolve,reject)=>{rejectUpload=reject})});
 await f.start.click();assert.equal(f.deadline(),60000);
 f.stop.click();await tick();f.start.click();
 assert.equal(f.calls.requests,1);assert.ok(f.start.disabled&&f.stop.disabled);
 rejectUpload(Error('Network'));await tick();
 assert.equal(f.status.textContent,'error');assert.equal(f.start.disabled,false);
 const saved=fixture({save:async()=>true});
 await saved.start.click();saved.stop.click();await tick();
 assert.equal(saved.status.textContent,'saved');
});
