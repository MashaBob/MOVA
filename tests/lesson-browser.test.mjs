import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const root=new URL('../',import.meta.url);
const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/lib/chromium/chromium'].find(existsSync);

// Only static lesson code runs. No sign-in, external requests or persistent browser profile.
function page(){
 const scripts=new Set([
  'mova-account-storage.js','content/ru/day1.js','app-v41.js','mova-lesson-core.js','mova-special-exercises.js',
  'mova-lesson-ui.js','mova-lesson-editor.js','mova-learning-store.js','mova-universal-engine.js',
  'mova-russian-editor.js','mova-russian-render-dispatch.js','mova-russian-lesson-setup.js',
  'mova-nika-voice.js','mova-day1-expanded.js','content/ru/day2.js','mova-day2.js',
  'content/ru/day30.js','mova-day30.js'
 ]);
 const html=readFileSync(new URL('index.html',root),'utf8');
 const tags=[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)]
  .filter(([,src])=>scripts.delete(src.split('?')[0])).map(([tag])=>tag);
 assert.equal(scripts.size,0,'Missing lesson scripts '+[...scripts]);
 const ids='main-nav page-title back-courses mobile-menu course-grid card-russian card-spanish flash-count flash-next flash-prev flash-card stat-progress stat-streak home-progress lesson-level lesson-course-title lesson-course-description day-list';
 return '<!doctype html><meta charset="utf-8"><main class="main"><section id="home-view" class="view"></section>'+
  '<section id="lesson-view" class="view active"><article id="lesson-content"></article></section></main>'+
  ids.split(' ').map(id=>'<div id="'+id+'"></div>').join('')+
  '<output id="test-result">incomplete</output><output id="test-rows"></output><script>'+
  'window.movaReviewMode=true; window.errors=[]; window.movaTTS=()=>{}; window.MovaBackend={base:"/fixture",key:"test"};'+
  'window.addEventListener("error",e=>errors.push(e.error?.stack||e.message));'+
  'window.addEventListener("unhandledrejection",e=>errors.push(String(e.reason)));'+
  '</script>'+tags.join('')+'<script type="module" src="/tests/lesson-browser.fixture.mjs"></script>';
}

async function runProfiles(t,scenarios){
 let rows='';
 const html=page();
 if(!chrome&&!process.env.GITHUB_ACTIONS)return t.skip('Chrome is required on GitHub Actions');
 assert.ok(chrome,'Missing Chrome on CI runner');
 const server=createServer((req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src blob:");
  const path=req.url.split('?')[0];
  if(path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html.replace('<script>',()=>'<script>window.seedRows='+JSON.stringify(rows)+';'));return}
  if(/^\/(?:(?:mova-[\w-]+|app-v41)|content\/(?:ru|es)\/[\w-]+|tests\/lesson-browser\.fixture)\.m?js$/.test(path)){
   const file=new URL(path.slice(1),root);
   if(existsSync(file)){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(readFileSync(file));return}
  }
  res.writeHead(404).end();
 });
 try{
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  for(const name of scenarios){
   const profile=mkdtempSync(join(tmpdir(),'mova-lessons-'));
   try{
    const {stdout}=await promisify(execFile)(chrome,[
     '--headless','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking',
     '--no-first-run','--no-default-browser-check','--user-data-dir='+profile,
     name==='reader'?'--window-size=1366,900':'--window-size=390,844','--virtual-time-budget=5000',
     '--dump-dom','http://127.0.0.1:'+server.address().port+'/?scenario='+name
    ],{timeout:30000,maxBuffer:4*1024*1024});
    const result=stdout.match(/<output id="test-result">([\s\S]*?)<\/output>/)?.[1];
    assert.equal(result,'passed',name+' '+(result||'Browser scenario did not finish'));
    if(name==='writer'){
     // Transport only the simulated database. Local storage stays in the deleted profile.
     rows=stdout.match(/<output id="test-rows">([^<]+)<\/output>/)?.[1];
     assert.ok(rows&&JSON.parse(decodeURIComponent(rows)).mova_language_answers.length);
    }
   }finally{
    rmSync(profile,{recursive:true,force:true,maxRetries:3});
   }
  }
 }finally{server.close()}
}

test('Chrome exercises Russian, Spanish and Mexican Spanish lessons with isolated test data',
 t=>runProfiles(t,['practice']));
test('Chrome restores all three courses from simulated remote rows in a fresh profile',
 t=>runProfiles(t,['writer','reader']));
