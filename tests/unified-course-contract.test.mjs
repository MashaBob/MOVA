import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {validateRussianMigration,adaptRussianLessons} from '../mova-russian-data-adapter.mjs';
const sandbox={window:{}};
vm.runInNewContext(readFileSync(new URL('../mova-universal-engine.js',import.meta.url),'utf8'),sandbox);
const engine=sandbox.window.MovaUniversalEngine;
test('incomplete course cannot pass strict authoring gate',()=>{
 const p={title:'Test',language:'es',lessons:[{title:'Day 1',exercises:[{kind:'write',prompt:'Hola',answer:'Hola'}]}]};
 assert.doesNotThrow(()=>engine.validate(p));
 assert.throws(()=>engine.validateNewCourse(p),/objetivo/);
});
test('legacy block identity remains stable and unsupported blocks prevent readiness',()=>{
 const source=Object.fromEntries(Array.from({length:30},(_,i)=>[i+1,{words:[['Привет','Hola'],['Пока','Adiós']],dialogs:[],tasks:[['Write','write',0],['Special','legacy-day1']]}]));
 assert.equal(adaptRussianLessons(source)[29].exercises[0].legacyId,'30:0');
 const report=validateRussianMigration(source,engine);
 assert.equal(report.days,30);
 assert.equal(report.issues.length,30);
 assert.equal(report.readyForActivation,false);
});
