import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const course=readFileSync(new URL('../mova-spanish-course.mjs',import.meta.url),'utf8').replace(/\s+/g,'').replace(/\x22/g,String.fromCharCode(39)).replace(/,([)\]}])/g,'$1').replace(/;}/g,'}').replace(/\(([a-z])\)=>/g,'$1=>');
const store=readFileSync(new URL('../mova-learning-store.js',import.meta.url),'utf8');

test('Spanish course reloads saved answers from the current learner and course',()=>{
 assert.match(course,/readAll\('answers',\{userId:student\|\|uid,courseId:ES_COURSE,columns:'day,task,answer,correct',isCurrent:valid\}\)/);
 assert.match(course,/newMap\(a\.data\.map\(x=>\[x\.day\+':'\+x\.task,x\]\)\)/);
});

test('Spanish answers are upserted with user, course, day and task identity',()=>{
 assert.match(course,/user_id:uid,course_id:ES_COURSE,day:d,task:k,answer:value,correct,updated_at/);
 assert.match(course,/save\('answers',record\)/);
 assert.match(store,/answers:\{table:'mova_language_answers',conflict:'user_id,course_id,day,task',course:true/);
 assert.match(store,/upsert\(records,\{onConflict:s\.conflict/);
});

test('Spanish day switching preserves the same answer map and allows every day',()=>{
 assert.match(course,/functionchooseDay\(day\)\{if\(!valid\(\)\|\|!dayButtons\.has\(day\)\)return;/);
 assert.match(course,/item\.button\.disabled=false/);
 assert.match(course,/answers\.set\(d\+':'\+k,record\)/);
});
