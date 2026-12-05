import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
import {spawnSync} from 'node:child_process';
const window={};runInNewContext(readFileSync(new URL('../mova-lesson-core.js',import.meta.url),'utf8'),{window});
const core=window.MovaLessonCore;
test('answer normalization preserves accents and ignores punctuation',()=>{assert.equal(core.evaluateAnswer('  Hola! ','hola'),true);assert.equal(core.evaluateAnswer('si','sí'),false);assert.equal(core.evaluateAnswer('Привет!','привет'),true)});
test('progress tracks completed blocks',()=>{const done=new Set([0]);const p=core.createProgressState({count:3,isComplete:i=>done.has(i)});assert.equal(p.percent(),33);done.add(1);done.add(2);assert.equal(p.finished(),true)});
test('rounds require every correct answer',()=>{const answers=new Map([['0:0',{correct:true}]]);const p=core.roundState({count:1,rounds:2,key:(i,j)=>i+':'+j,read:k=>answers.get(k)});assert.equal(p.finished(),false);answers.set('0:1',{correct:true});assert.equal(p.finished(),true)});
test('submission retries after storage error',async()=>{let calls=0;const submit=core.createAnswerSubmission({write:async()=>{if(++calls===1)throw Error('network')}});assert.equal((await submit('hola','hola')).status,'error');assert.equal((await submit('hola','hola')).status,'saved')});
test('concurrent submission is ignored',async()=>{let release;const submit=core.createAnswerSubmission({write:()=>new Promise(r=>release=r)});const first=submit('a','a');assert.equal((await submit('a','a')).status,'ignored');release();assert.equal((await first).status,'saved')});
test('review cannot write',async()=>{const submit=core.createAnswerSubmission({readOnly:true,write:()=>assert.fail('read-only write')});assert.equal((await submit('a','a')).status,'ignored')});
test('stale session cannot report success',async()=>{let current=true;const submit=core.createAnswerSubmission({isCurrent:()=>current,write:()=>{current=false}});assert.equal((await submit('a','a')).status,'stale')});
test('inline browser scripts parse',()=>{const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(/\bsrc\s*=/.test(m[1])||/type\s*=\s*["']application\//.test(m[1]))continue;if(/\btype\s*=\s*["']module["']/i.test(m[1])){const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:m[2],encoding:'utf8'});assert.equal(result.status,0,result.stderr||String(result.error||''));}else new Script(m[2]);}});

test('Russian course preserves every legacy key and denominator',()=>{
 const totals=[17,17,17,17,25,30,28,28,26,30,30,30,30,30,30,30,30,30,68,30,30,38,34,34,34,34,56,20,16,5];
 const keys=totals.map((_,i)=>{const d=i+1;return d===5?'mova-day5-nominative-v4':'mova-day'+d+'-done'+(d>=8?'-v6':d>=6?'-v3':'')});
 assert.equal(JSON.stringify(core.russianTotals),JSON.stringify(totals));
 for(let i=0;i<30;i++)assert.equal(core.russianProgressKey(i+1),keys[i]);
 for(let seed=0;seed<=100;seed++){
 const values=totals.map((n,i)=>Array.from({length:Math.floor(n*seed/100)},(_,j)=>j));
 const data=new Map(keys.map((k,i)=>[k,JSON.stringify(values[i])]));
 const expected=Math.floor(100*values.reduce((a,b)=>a+b.length,0)/totals.reduce((a,b)=>a+b,0));
 assert.equal(core.russianCourseProgress(k=>data.get(k)).percent,expected);
 }
});
test('stale open lesson never overwrites newer completed blocks',()=>{
 const key=core.russianProgressKey(8),data=new Map([[key,'[0,1,2,3]']]);
 const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const done=new Set([0,4]);
 core.persistCompleted({done,count:28,storageKey:key,storage});
 assert.deepEqual([...JSON.parse(data.get(key))].sort((a,b)=>a-b),[0,1,2,3,4]);
 assert.equal(done.size,5);
});
test('invalid or duplicated legacy completion records are ignored',()=>{
 assert.equal(JSON.stringify(core.mergeCompleted(4,'[0,0,1,99,-1,"2"]',[2,3],'broken')),'[0,1,2,3]');
});
test('all Russian days retain shared answer and completion adapters',()=>{
 for(let d=1;d<=30;d++){
 const name=d===1?'mova-day1-expanded.js':'mova-day'+d+'.js';
 const source=readFileSync(new URL('../'+name,import.meta.url),'utf8');
 assert.ok(source.includes('MovaLessonCore.createAnswerChecker'),name);
 assert.ok(source.includes(d===1?'MovaLessonCore.persistCompleted':'MovaLessonCore.createLessonState'),name);
 assert.ok(source.includes(core.russianProgressKey(d)),name);
 }
});

const storeWindow={};
runInNewContext(readFileSync(new URL('../mova-learning-store.js',import.meta.url),'utf8'),{window:storeWindow});
const storeFactory=storeWindow.MovaLearningStore;
test('learning store retains append-only Russian progress and course-specific answer keys',async()=>{
 const calls=[];const store=storeFactory.create({from:table=>({upsert:(rows,options)=>{calls.push({table,rows,options});return {error:null}}})});
 await store.save('blocks',[{user_id:'student',day_number:1,block_number:0}]);
 await store.save('answers',{user_id:'student',course_id:'course',day:1,task:0,answer:'hola',correct:true});
 assert.equal(calls[0].table,'mova_completed_blocks');assert.equal(calls[0].options.ignoreDuplicates,true);
 assert.equal(calls[1].options.onConflict,'user_id,course_id,day,task');
 await assert.rejects(store.save('answers',{user_id:'student',day:1,task:0}),/identity/);
});
test('learning store paginates records with explicit account and course filters',async()=>{
 const calls=[];const store=storeFactory.create({from:table=>{const filters=[];const q={select:()=>q,eq:(k,v)=>{filters.push([k,v]);return q},order:()=>q,range:(a,b)=>{calls.push({table,filters,a,b});return {data:Array.from({length:a===0?500:3},(_,i)=>i+a),error:null}}};return q}});
 const result=await store.readAll('answers',{userId:'student',courseId:'course'});
 assert.equal(result.data.length,503);assert.equal(calls.length,2);assert.equal(JSON.stringify(calls[0].filters),JSON.stringify([['user_id','student'],['course_id','course']]));
 await assert.rejects(store.readAll('answers',{userId:'student'}),/scope/);
});
test('all 30 Russian lessons use the managed NIKA controller',()=>{
 for(let d=1;d<=30;d++){const name=d===1?'mova-day1-expanded.js':'mova-day'+d+'.js';const source=readFileSync(new URL('../'+name,import.meta.url),'utf8');assert.ok(source.includes('MovaNikaVoice.mount'),name);assert.ok(!source.includes('new RTCPeerConnection'),name);}
});

const universalWindow={};
runInNewContext(readFileSync(new URL('../mova-universal-engine.js',import.meta.url),'utf8'),{window:universalWindow});
const universal=universalWindow.MovaUniversalEngine;
const fixture=()=>({title:'Test',language:'es',total_days:2,lessons:[{title:'Saludos',format:universal.FORMAT,exercises:[{kind:'write',prompt:'Saluda',answer:'Hola'},{kind:'choice',prompt:'Traduce',answer:'Hola',options:['Hola','Adiós']}]},{title:'Despedidas',format:universal.FORMAT,exercises:[{kind:'order',prompt:'Ordena',answer:'Hasta mañana',words:['Hasta','mañana']}]}]});
test('universal course validates the versioned lesson package',()=>{const f=fixture();assert.equal(universal.validate(f),f);const rows=f.lessons.map((content,i)=>({day:i+1,content}));assert.equal(universal.validateRows(f,rows),rows);assert.throws(()=>universal.validateRows(f,[rows[1],rows[0]]),/numeración/);assert.throws(()=>universal.validateRows(f,[rows[0]]),/incompleto/)});
test('universal validation rejects malformed exercises and voice prompts',()=>{const f=fixture();f.lessons[0].exercises[1].options=['Hola'];assert.throws(()=>universal.validate(f),/Opciones/);const g=fixture();g.lessons[1].nika={instructions:'Practice'};assert.throws(()=>universal.validate(g),/NIKA/);const h=fixture();h.lessons[1].exercises[0].words.reverse();assert.throws(()=>universal.validate(h),/Orden/)});
test('universal progression locks unfinished lessons and preserves saved answers',()=>{const f=fixture(),rows=f.lessons.map((content,i)=>({day:i+1,content})),answers=new Map([['1:0',{correct:true}],['1:1',{correct:false}]]);assert.equal(universal.progress(rows,answers).percent,33);assert.equal(universal.canOpen(2,rows,answers),false);assert.equal(universal.canOpen(2,rows,answers,true),true);answers.set('1:1',{correct:true});assert.equal(universal.canOpen(2,rows,answers),true);answers.set('2:0',{correct:true});assert.equal(universal.progress(rows,answers).percent,100);assert.equal(universal.progress(rows,answers).finished,true)});

test('course import preview counts content without modifying the package',()=>{const p=fixture();const before=JSON.stringify(p);assert.equal(JSON.stringify(universal.summarize(p)),JSON.stringify({lessons:2,exercises:3,words:0,dialogues:0}));assert.equal(JSON.stringify(p),before)});
