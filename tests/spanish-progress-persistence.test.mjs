import test from 'node:test';
import {universalTaskIdentity,spanishTaskIdentity} from '../mova-course-identity.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createSpanishAnswerStorage} from '../mova-spanish-answer-storage.mjs';

const course=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
const storage=readFileSync(new URL('../mova-spanish-answer-storage.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
const store=readFileSync(new URL('../mova-learning-store.js',import.meta.url),'utf8');

test('Spanish course reloads saved answers from the current learner and course',()=>{
 assert.match(course,/readAll\('answers',\{userId:student\|\|uid,courseId:ES_COURSE,columns:'day,task,answer,correct,updated_at',isCurrent:valid\}\)/);
 assert.match(course,/newMap\(a\.data\.map\(x=>\[x\.day\+':'\+x\.task,x\]\)\)/);
});

test('Spanish answers are upserted with user, course, day and task identity',async()=>{
 const window={};
 for(const name of ['mova-lesson-core.js','mova-learning-store.js'])runInNewContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),{window});
 const previous=globalThis.window;globalThis.window=window;
 try{
 const calls=[],answers=new Map();let refreshed=0;
 const submit=createSpanishAnswerStorage({spanishAnswerNormalizer:()=>v=>v.trim().toLowerCase(),personal:false,review:false,valid:()=>true,current:k=>answers.get('3:'+k),k:7,uid:'student',ES_COURSE:'course',d:3,preview:false,temp:new Map(),f:{},context:{client:{from:table=>({upsert:(rows,options)=>{calls.push({table,rows,options});return {error:null}}})}},answers,refresh:()=>refreshed++});
 assert.equal((await submit('Hola','hola')).status,'saved');
 assert.equal(calls.length,1);assert.equal(calls[0].table,'mova_language_answers');
 assert.equal(calls[0].options.onConflict,'user_id,course_id,day,task');
 const record=answers.get('3:7');
 assert.equal(record.user_id,'student');assert.equal(record.course_id,'course');assert.equal(record.day,3);assert.equal(record.task,7);assert.equal(record.answer,'Hola');assert.equal(record.correct,true);
 assert.ok(Number.isFinite(Date.parse(record.updated_at)));assert.equal(refreshed,1);
 assert.equal((await submit('wrong','hola')).status,'saved');assert.equal(calls.length,1);
 }finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous}
});

test('Spanish day switching preserves the same answer map and allows every day',()=>{
 assert.match(course,/functionchooseDay\(day\)\{if\(!valid\(\)\|\|!dayButtons\.has\(day\)\)return;/);
 assert.match(course,/item\.button\.disabled=false/);
 assert.match(storage,/answers\.set\(universalTaskIdentity\(d,k\),record\)/);
});

test('Shared identity preserves all legacy Spanish answer keys',()=>{for(let d=1;d<=30;d++)for(let k=0;k<68;k++)for(let j=0;j<(d===30?1:6);j++){const old=j===0?k:1000+k*6+j;assert.equal(universalTaskIdentity(d,spanishTaskIdentity(d,k,j)),d+':'+old);}});
