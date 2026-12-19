import test from 'node:test';
import assert from 'node:assert/strict';
import {adaptRussianLessons} from '../mova-russian-data-adapter.mjs';
function fixture(){return Object.fromEntries(Array.from({length:30},(_,i)=>[i+1,{words:[['слово','palabra']],dialogs:i===0?[[0,0,['dialogue']]]:[['dialogue']],tasks:[['prompt','write','answer'],['prompt2','choice',['a','b']]],grammarRows:[['rule']]}]));}
test('Russian migration preserves all 30 days and legacy task identities without changing source',()=>{
 const source=fixture(),before=JSON.stringify(source),lessons=adaptRussianLessons(source);
 assert.equal(lessons.length,30);
 for(const lesson of lessons){assert.deepEqual(lesson.original,source[lesson.day]);assert.equal(lesson.exercises[0].legacyId,lesson.day+':0');assert.equal(lesson.exercises[1].legacyId,lesson.day+':1');}
 lessons[0].original.words[0][0]='changed';
 assert.equal(JSON.stringify(source),before);
});
test('Russian migration rejects incomplete source rather than silently losing a lesson',()=>{
 const source=fixture();delete source[17];assert.throws(()=>adaptRussianLessons(source),/Missing Russian lesson 17/);
});
