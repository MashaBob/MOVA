import test from 'node:test';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dialoguePractice, practiceOptions } from '../mova-universal-practice.mjs';
import { startSpanishListenGame } from '../mova-spanish-listen-game.mjs';
import { createLessonPlayback } from '../mova-universal-media.mjs';

const lesson=()=>({
 dialogues:[[['¿Cuándo llegas?','Когда приедешь?'],['Mañana.','Завтра.']]],
 exercises:[{kind:'write',prompt:'Responde',answer:'Mañana'}],
});
test('authored listening wins over repeated automatic audio without changing any task',()=>{
 const l=lesson();
 l.listening=[{transcript:['¿Cuándo llegas?', 'mañana!']}];
 const snapshot=structuredClone(l);
 assert.deepEqual(dialoguePractice(l,'es'),{replacement:'listening:0'});
 assert.deepEqual(l,snapshot);
 l.listening=[{audioText:'Otro diálogo.'}];
 assert.equal(dialoguePractice(l,'es').target,'Mañana.');
 l.exercises.push({kind:'dictation',stimulus:{kind:'tts',value:'¿Cuándo llegas? Mañana.'}});
 assert.deepEqual(dialoguePractice(l,'es'),{replacement:'exercises:1'});
 assert.equal(dialoguePractice(l,'ru'),null);
 l.exercises[1].stimulus.value='mañana!';
 const generated=dialoguePractice(l,'es');
 assert.equal(generated.dictate,false);
 assert.equal(generated.options.length,2);
 l.dialogues[0].shift();
 assert.deepEqual(dialoguePractice(l,'es'),{replacement:'exercises:1'});
 l.exercises.pop();
 assert.equal(dialoguePractice(l,'es').dictate,true);
});
test('mixed choices use the lesson vocabulary, with written fallback for a missing alternative',()=>{
 const q={options:['возможно','siempre','nunca'],answer:'возможно'};
 const vocab=[['quizá','возможно'],['hoy','сегодня']];
 assert.deepEqual(practiceOptions(q,{vocabulary:vocab},a=>a),['возможно','сегодня']);
 assert.deepEqual(practiceOptions(q,{},a=>a),['возможно']);
 assert.deepEqual(practiceOptions({options:['sí','no'],answer:'sí'},{},a=>a),['sí','no']);
});
test('a new audio source pauses other players, cancels speech and refuses hidden playback',async t=>{
 const old=globalThis.window;
 t.after(()=>{if(old===undefined)delete globalThis.window;else globalThis.window=old});
 const media=()=>({paused:false,hidden:false,matches:()=>true,closest(){return this.hidden},pause(){this.paused=true}});
 const a=media(),b=media();
 let play,stops=0,releases=[];
 const panel={
  querySelectorAll:()=>[a,b],
  addEventListener(event,fn,capture){assert.equal(event,'play');assert.ok(capture);play=fn},
  removeEventListener(event,fn){assert.equal(fn,play);play=null}
 };
 globalThis.window={MovaUniversalEngine:{locale:()=> 'es-MX'},movaTTSStop:()=>stops++,
  movaTTS:()=>new Promise(resolve=>releases.push(resolve))};
 const playback=createLessonPlayback(panel,'es',()=>true);
 play({target:a});
 assert.equal(b.paused,true);
 assert.equal(a.paused,false);
 const first=playback.speak('hola');
 assert.equal(a.paused,true);
 await playback.speak('hola');
 assert.equal(releases.length,1);
 playback.stop();
 const second=playback.speak('hola');
 releases[0]();
 await first;
 await playback.speak('hola');
 assert.equal(releases.length,2);
 releases[1]();
 await second;
 b.paused=false;b.hidden=true;
 play({target:b});
 assert.ok(b.paused);
 playback.dispose();
 assert.ok(stops>=2);
 assert.equal(play,null);
});

test('listening game cancels the last word on a wrong answer and on advancing',()=>{
 const buttons=new Map();
 let stops=0;
 const window={};
 runInNewContext(readFileSync(new URL('../mova-lesson-core.js',import.meta.url),'utf8'),{window});
 startSpanishListenGame({
  core:window.MovaLessonCore,
  gameStart(){},shuffle:a=>a,lesson:{v:[['hoy','сегодня'],['ayer','вчера']]},
  gameBody:{replaceChildren:()=>buttons.clear()},e:()=>({}),button:(_,name,fn)=>buttons.set(name,fn),
  audio(){},stopAudio:()=>stops++
 });
 buttons.get('🔊 Прослушать')();
 buttons.get('вчера')();
 buttons.get('🔊 Прослушать')();
 buttons.get('сегодня')();
 assert.equal(stops,2);
});

const root=new URL('../',import.meta.url);
test('Chrome checks real lesson controls, navigation, audio cancellation and replay without cloud access',async t=>{
 const chrome=[process.env.MOVA_TEST_CHROME,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/lib/chromium/chromium'].find(p=>p&&existsSync(p));
 if(!chrome&&!process.env.GITHUB_ACTIONS)return t.skip('Chrome is required on CI');
 assert.ok(chrome,'Missing Chrome on CI');
 const needed=new Set(['mova-tts.js','mova-lesson-core.js','mova-lesson-ui.js','mova-special-exercises.js','mova-learning-store.js','mova-universal-engine.js']);
 const index=readFileSync(new URL('index.html',root),'utf8');
 const tags=[...index.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)]
  .filter(([,src])=>needed.delete(src.split('?')[0])).map(([tag])=>tag);
 assert.equal(needed.size,0,'Missing lesson script: '+[...needed]);
 const html='<!doctype html><meta charset="utf-8"><main><section class="view" id="home-view"></section>'+
  '<section id="lesson-view"></section></main><output id="test-result">incomplete</output>'+
  '<script>window.renderCourses=()=>{};window.errors=[];window.onerror=m=>errors.push(m);'+
  'window.onunhandledrejection=e=>errors.push(String(e.reason))</script>'+tags.join('')+
  '<script type="module" src="/tests/universal-practice.fixture.mjs"></script>';
 const server=createServer((req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; media-src data: blob:; img-src data:");
  const path=req.url.split('?')[0];
  if(path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return}
  if(/^\/(?:mova-[\w-]+|content\/(?:ru|es)\/[\w-]+|tests\/universal-practice\.fixture)\.m?js$/.test(path)){
   const file=new URL(path.slice(1),root);
   if(existsSync(file)){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(readFileSync(file));return}
  }
  res.writeHead(404).end();
 });
 const profile=mkdtempSync(join(tmpdir(),'mova-universal-'));
 try{
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const {stdout}=await promisify(execFile)(chrome,[
   '--headless','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking',
   '--no-first-run','--no-default-browser-check','--user-data-dir='+profile,
   '--window-size=390,844','--virtual-time-budget=5000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'
  ],{timeout:30000,maxBuffer:4*1024*1024});
  const result=stdout.match(/<output id="test-result">([\s\S]*?)<\/output>/)?.[1];
  assert.equal(result,'passed',result||'Browser scenario did not finish');
 }finally{
  server.close();
  rmSync(profile,{recursive:true,force:true,maxRetries:3});
 }
});
