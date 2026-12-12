import test from 'node:test';
import {universalTaskIdentity,spanishTaskIdentity} from '../mova-course-identity.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const course=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
const storage=readFileSync(new URL('../mova-spanish-answer-storage.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
const store=readFileSync(new URL('../mova-learning-store.js',import.meta.url),'utf8');

test('Spanish course reloads saved answers from the current learner and course',()=>{
 assert.match(course,/readAll\('answers',\{userId:student\|\|uid,courseId:ES_COURSE,columns:'day,task,answer,correct',isCurrent:valid\}\)/);
 assert.match(course,/newMap\(a\.data\.map\(x=>\[x\.day\+':'\+x\.task,x\]\)\)/);
});

test('Spanish answers are upserted with user, course, day and task identity',()=>{
 assert.match(course,/constsubmit=createSpanishAnswerStorage\(/);
 assert.match(storage,/user_id:uid,course_id:ES_COURSE,day:d,task:k,answer:value,correct,updated_at/);
 assert.match(storage,/save\('answers',record\)/);
 assert.match(store,/answers:\{table:'mova_language_answers',conflict:'user_id,course_id,day,task',course:true/);
 assert.match(store,/upsert\(records,\{onConflict:s\.conflict/);
});

test('Spanish day switching preserves the same answer map and allows every day',()=>{
 assert.match(course,/functionchooseDay\(day\)\{if\(!valid\(\)\|\|!dayButtons\.has\(day\)\)return;/);
 assert.match(course,/item\.button\.disabled=false/);
 assert.match(storage,/answers\.set\(universalTaskIdentity\(d,k\),record\)/);
});

test('Shared identity preserves all legacy Spanish answer keys',()=>{for(let d=1;d<=30;d++)for(let k=0;k<68;k++)for(let j=0;j<(d===30?1:6);j++){const old=j===0?k:1000+k*6+j;assert.equal(universalTaskIdentity(d,spanishTaskIdentity(d,k,j)),d+':'+old);}});
