import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {existsSync,mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {build} from '../staging/build.mjs';
import {deployment} from '../staging/environment.mjs';
import {installBilling} from '../mova-billing.mjs';

const preview={VERCEL:'1',VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'staging'};
const main={VERCEL:'1',VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'main'};
const url='https://aaaaaaaaaaaaaaaaaaaa.supabase.co';
const key='sb_publishable_'+('x'.repeat(30));
const configured={...preview,MOVA_STAGING_SUPABASE_URL:url+'/',MOVA_STAGING_SUPABASE_PUBLISHABLE_KEY:key};
const live=deployment(main);

function site(t,env,expected){
 const tmp=mkdtempSync(join(tmpdir(),'mova-build-'));
 t.after(()=>rmSync(tmp,{recursive:true,force:true,maxRetries:3}));
 const path=join(tmp,'site');
 assert.equal(build(path,env),expected);
 const read=file=>readFileSync(join(path,file),'utf8');
 const files=readdirSync(path,{recursive:true});
 for(const name of ['tests','scripts','supabase','.github','.env','staging/environment.mjs','staging/build.mjs']){
  assert.ok(!files.includes(name),name+' leaked into build');
 }
 if(expected!=='production')for(const file of files.filter(f=>/\.(?:m?js|html|css)$/.test(f))){
  const content=read(file);
  assert.ok(!content.includes(live.base)&&!content.includes(live.key),'Production setting in '+file);
 }
 return {tmp,path,read,files};
}

test('staging fails closed for mixed projects, credentials, branches and release modes',()=>{
 assert.deepEqual(deployment({}),{environment:'sandbox'});
 assert.deepEqual(deployment(preview),{environment:'sandbox'});
 assert.deepEqual(deployment(configured),{environment:'staging',base:url,key});
 for(const changes of [
  {MOVA_STAGING_SUPABASE_URL:live.base+'/'},{MOVA_STAGING_SUPABASE_PUBLISHABLE_KEY:live.key},
  {MOVA_STAGING_SUPABASE_URL:undefined},{MOVA_STAGING_SUPABASE_PUBLISHABLE_KEY:undefined},
  {MOVA_STAGING_SUPABASE_URL:url+'.invalid'},{MOVA_STAGING_SUPABASE_URL:url+'?project=bad'},
  {MOVA_STAGING_SUPABASE_PUBLISHABLE_KEY:'sb_secret_'+('x'.repeat(32))},
  {VERCEL_GIT_COMMIT_REF:'develop'},{VERCEL_GIT_COMMIT_REF:'main'},
  {VERCEL_ENV:'production'},{VERCEL_ENV:undefined}
 ])assert.throws(()=>deployment({...configured,...changes}));
 assert.throws(()=>deployment({...preview,VERCEL_ENV:'production'}));
 assert.equal(live.environment,'production');
});

test('default staging contains standalone lessons only and denies connections',t=>{
 const {read,files}=site(t,preview,'sandbox');
 assert.match(read('index.html'),/connect-src 'none'/);
 assert.match(read('index.html'),/noindex,nofollow/);
 assert.match(read('robots.txt'),/Disallow: \//);
 for(const file of ['mova-backend.js','mova-application.mjs','mova-billing.mjs','mova-nika-voice.js','verify-certificate.html']){
  assert.ok(!files.includes(file),'Unexpected '+file);
 }
 for(const file of ['mova-lesson-core.js','mova-spanish-course.mjs','mova-universal-courses.mjs','content/ru/day2.js']){
  assert.ok(files.includes(file),'Missing '+file);
 }
});

test('configured staging uses a dedicated Supabase and restricts every HTML entry point',t=>{
 const {read,files}=site(t,configured,'staging');
 assert.ok(read('mova-backend.js').includes(url)&&read('mova-backend.js').includes(key));
 assert.ok(!files.includes('staging/sandbox.mjs'));
 assert.ok(files.includes('verify-certificate.html'));
 for(const file of files.filter(f=>f.endsWith('.html'))){
  const html=read(file);
  const csp=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  assert.ok(csp&&csp.includes('connect-src')&&csp.includes(url)&&csp.includes(url.replace('https','wss')),file);
  assert.ok(html.indexOf('Content-Security-Policy')<html.indexOf('<script'),file);
  assert.match(html,/noindex,nofollow/);
 }
 assert.match(read('index.html'),/STAGING · Только тестовые аккаунты/);
});

test('a main production build retains the normal entry and excludes the staging shell',t=>{
 const {read,files}=site(t,main,'production');
 assert.ok(!files.includes('staging')&&!files.includes('robots.txt'));
 assert.ok(read('mova-backend.js').includes(live.base));
 assert.ok(read('index.html')===readFileSync(new URL('../index.html',import.meta.url),'utf8'));
});

test('staging never installs the live checkout listener',t=>{
 const plan={disabled:false},status={},listeners=[];
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 globalThis.document={
  getElementById:id=>id==='mova-pay-status'?status:{addEventListener(){}},
  querySelectorAll:()=>[plan],
  addEventListener:event=>listeners.push(event)
 };
 globalThis.window={MovaBackend:deployment(configured),addEventListener(){}};
 installBilling({});
 assert.ok(plan.disabled);
 assert.match(status.textContent,/Pagos desactivados/);
 assert.deepEqual(listeners,[]);
 window.MovaBackend=live;
 installBilling({});
 assert.deepEqual(listeners,['click']);
});

// Served as a same-origin test script so the real sandbox CSP stays in force.
function browserProbe(){
 const root=document.documentElement;
 const fail=reason=>root.dataset.failure??=String(reason).slice(0,320);
 window.addEventListener('error',event=>fail(event.error?.stack||event.message));
 window.addEventListener('unhandledrejection',event=>fail(event.reason?.stack||event.reason));
 document.addEventListener('securitypolicyviolation',event=>fail(event.violatedDirective+' '+event.blockedURI));
 const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
 window.addEventListener('load',async()=>{
  for(let n=0;n<40&&!root.dataset.ready;n++)await tick();
  const course=root.dataset.ready;
  const panel=document.querySelector('.view.active');
  const tabs=[...panel.querySelectorAll('.mova-lesson-tabs > button')];
  if(!document.querySelector('.qa nav [aria-current=page][data-course="'+course+'"]')||tabs.length<3)
   throw Error('Missing course or lesson navigation');
  if(course==='ru'){
   tabs[3].click();
   await tick();
   if(panel.querySelector('#d1stage').closest('[hidden]'))throw Error('Day 1 practice did not open');
   document.querySelector('#day-list [data-day="2"]').click();
   await tick();
   panel.querySelectorAll('.mova-lesson-tabs > button')[4].click();
   if(!panel.querySelector('[data-mova-result]')?.textContent.includes('/ 17'))throw Error('Missing day 2 results');
  }else if(course==='es'){
   tabs[3].click();
   [...panel.querySelectorAll('button')].find(b=>b.textContent==='Привет'&&!b.closest('[hidden]')).click();
  }else if(course==='mx'){
   tabs.find(b=>b.textContent.includes('Práctica')).click();
   const field=panel.querySelector('[data-mova-draft-task="0"] input');
   field.value='Hola!';
   field.dispatchEvent(new Event('input',{bubbles:true}));
   field.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  }else throw Error('Lesson failed to start');
  await tick();
  const data=JSON.parse(sessionStorage.getItem('mova-qa-v1:tables'));
  if(course!=='ru'&&!data?.mova_language_answers?.some(row=>row.task===0&&row.correct&&row.user_id==='sandbox'))
   throw Error('Practice answer was not saved to the tab');
  if(!data)throw Error('No tab progress');
  root.dataset.passed=course;
 });
}

test('Chrome opens built staging on mobile and exercises all three courses without a backend',async t=>{
 const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/lib/chromium/chromium'].find(existsSync);
 if(!chrome&&!process.env.GITHUB_ACTIONS)return t.skip('Chrome is required on GitHub Actions');
 assert.ok(chrome,'Missing Chrome on CI runner');
 const {tmp,path,read,files}=site(t,preview,'sandbox');
 const server=createServer((req,res)=>{
  const file=req.url.split('?')[0].slice(1);
  if(!file){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   return res.end(read('index.html').replace('<body>','<body><script src="/probe.js"></script>'));
  }
  if(file==='probe.js'){
   res.setHeader('Content-Type','text/javascript; charset=utf-8');
   return res.end('('+browserProbe.toString()+')()');
  }
  if(!files.includes(file)||!/[.](?:m?js|css|png)$/.test(file))return res.writeHead(404).end();
  res.setHeader('Content-Type',file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/javascript');
  res.end(readFileSync(join(path,file)));
 });
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 t.after(()=>server.close());
 const failures=[];
 for(const course of ['ru','es','mx']){
  const {stdout}=await promisify(execFile)(chrome,[
   '--headless','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking',
   '--no-first-run','--no-default-browser-check','--user-data-dir='+join(tmp,course),
   '--window-size=390,844','--virtual-time-budget=5000','--dump-dom',
   'http://127.0.0.1:'+server.address().port+'/?course='+course
  ],{timeout:30000,maxBuffer:4*1024*1024});
  const result=stdout.match(/<html [^>]+>/)?.[0]||'';
  if(result.includes('data-failure')||result.includes('data-error')||!result.includes('data-passed="'+course+'"')){
   failures.push(course+' '+result+' '+(stdout.match(/<p id="qa-status"[^>]*>([^<]*)/)?.[1]||''));
  }
 }
 assert.equal(failures.join('\n'),'');
});

test('portable review copy opens from disk without Vercel, a server or a Supabase account',async t=>{
 const {portable}=await import('../staging/portable.mjs');
 const {writeFileSync}=await import('node:fs');
 const {pathToFileURL}=await import('node:url');
 const tmp=mkdtempSync(join(tmpdir(),'mova-portable-'));
 t.after(()=>rmSync(tmp,{recursive:true,force:true,maxRetries:3}));
 const path=join(tmp,'MOVA-staging.html');
 const html=portable();
 assert.ok(html.includes("connect-src 'none'")&&html.includes('script-src data: \'sha256-'));
 assert.ok(!html.includes(live.base)&&!html.includes(live.key)&&!html.includes('mova-backend.js'));
 assert.ok(!/<script[^>]+ src=|<link rel="stylesheet"/.test(html));
 writeFileSync(path,html);
 const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/lib/chromium/chromium'].find(existsSync);
 if(!chrome&&!process.env.GITHUB_ACTIONS)return t.skip('Chrome is required on GitHub Actions');
 assert.ok(chrome,'Missing Chrome on CI runner');
 for(const course of ['ru','es','mx']){
  const {stdout}=await promisify(execFile)(chrome,[
   '--headless','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking',
   '--no-first-run','--no-default-browser-check','--user-data-dir='+join(tmp,course),
   '--window-size=1366,900','--virtual-time-budget=5000','--dump-dom',
   pathToFileURL(path).href+'?course='+course
  ],{timeout:30000,maxBuffer:12*1024*1024});
  const result=stdout.match(/<html [^>]+>/)?.[0]||'';
  assert.ok(result.includes('data-ready="'+course+'"')&&!result.includes('data-error'),course+' '+result);
 }
});
