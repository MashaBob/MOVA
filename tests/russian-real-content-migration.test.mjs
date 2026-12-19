import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {adaptRussianLessons} from '../mova-russian-data-adapter.mjs';
import {inspectRussianMigration} from '../mova-legacy-format-bridge.mjs';
test('Audit real Russian course content without modifying source',()=>{
 const ctx=vm.createContext({window:{}});
 for(let day=1;day<=30;day++)vm.runInContext(readFileSync(new URL('../content/ru/day'+day+'.js',import.meta.url),'utf8'),ctx);
 const source=ctx.window.MovaRussianData;
 const before=JSON.stringify(source);
 const report=inspectRussianMigration(adaptRussianLessons(source));
 assert.equal(report.length,30);
 assert.equal(JSON.stringify(source),before);
 const kinds={};
 for(const day of report)for(const item of day.unsupported)kinds[item.kind]=(kinds[item.kind]||0)+1;
 console.log('Russian migration audit:',JSON.stringify({readyDays:report.filter(x=>x.ready).length,convertedQuestions:report.reduce((n,x)=>n+x.exercises.length,0),unsupported:kinds}));
});
